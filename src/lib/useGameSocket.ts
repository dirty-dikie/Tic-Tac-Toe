import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';

export type PlayerSymbol = 'X' | 'O';
export type Player = { id: string; name: string; symbol: PlayerSymbol; connected: boolean };
export type RoomState = {
  code: string;
  board: (PlayerSymbol | null)[];
  turn: PlayerSymbol;
  winner: PlayerSymbol | 'draw' | null;
  winningLine: number[] | null;
  scores: { X: number; O: number; draws: number };
  players: Player[];
};

type SocketState = {
  room: RoomState | null;
  playerId: string | null;
  symbol: PlayerSymbol | null;
  connected: boolean;
  error: string | null;
};

type PersistedState = {
  playerId: string;
  roomCode: string;
  symbol: PlayerSymbol;
  name: string;
};

export function useGameSocket() {
  const [state, setState] = useState<SocketState>({
    room: null,
    playerId: null,
    symbol: null,
    connected: false,
    error: null,
  });

  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);
  const pingInterval = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;
    
    ws.current = new WebSocket(url);

    ws.current.onopen = () => {
      setState(s => ({ ...s, connected: true }));
      // Attempt auto-rejoin
      const saved = localStorage.getItem('oxo-state');
      if (saved) {
        try {
          const parsed = JSON.parsed(saved) as PersistedState;
          if (parsed.roomCode && parsed.name && parsed.playerId) {
            send({ type: 'join', code: parsed.roomCode, name: parsed.name, playerId: parsed.playerId });
          }
        } catch (e) {}
      }

      pingInterval.current = setInterval(() => {
        send({ type: 'ping' });
      }, 30000);
    };

    ws.current.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        handleMessage(msg);
      } catch (e) {
        console.error('Failed to parse message', e);
      }
    };

    ws.current.onclose = () => {
      setState(s => ({ ...s, connected: false }));
      if (pingInterval.current) clearInterval(pingInterval.current);
      
      // Auto reconnect
      reconnectTimeout.current = setTimeout(() => {
        connect();
      }, 3000);
    };

    ws.current.onerror = (err) => {
      console.error('WebSocket error', err);
    };
  }, []);

  const handleMessage = useCallback((msg: any) => {
    switch (msg.type) {
      case 'hello':
        break;
      case 'joined':
        setState(s => {
          const newState = { ...s, playerId: msg.playerId, symbol: msg.symbol, room: msg.room };
          localStorage.setItem('oxo-state', JSON.stringify({
            playerId: msg.playerId,
            symbol: msg.symbol,
            roomCode: msg.room.code,
            name: msg.room.players.find((p: any) => p.id === msg.playerId)?.name || ''
          }));
          return newState;
        });
        break;
      case 'state':
        setState(s => ({ ...s, room: msg.room }));
        break;
      case 'error':
        toast.error(msg.message);
        break;
    }
  }, []);

  const send = useCallback((msg: any) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (ws.current) ws.current.close();
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
      if (pingInterval.current) clearInterval(pingInterval.current);
    };
  }, [connect]);

  const actions = {
    createRoom: (name: string) => send({ type: 'create', name }),
    joinRoom: (code: string, name: string) => send({ type: 'join', code, name }),
    makeMove: (index: number) => send({ type: 'move', index }),
    restartRound: () => send({ type: 'restart' }),
    leaveRoom: () => {
      localStorage.removeItem('oxo-state');
      setState(s => ({ ...s, room: null, playerId: null, symbol: null }));
    }
  };

  return { ...state, ...actions };
}
