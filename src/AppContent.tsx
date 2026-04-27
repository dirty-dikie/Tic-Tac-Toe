import React, { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useGameSocket } from './lib/useGameSocket';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Copy, LogOut, RotateCcw } from 'lucide-react';

function Home({ onCreate, onJoin, joinCode }: { onCreate: (name: string) => void, onJoin: (code: string, name: string) => void, joinCode?: string }) {
  const [name, setName] = React.useState('');
  const [code, setCode] = React.useState(joinCode || '');

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-player-x/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-player-o/20 rounded-full blur-3xl pointer-events-none" />

      <Card className="w-full max-w-md border-2 border-border shadow-xl backdrop-blur-sm bg-card/80 z-10">
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-5xl font-black tracking-tighter mb-2 font-mono">
            <span className="text-player-x">O</span>
            <span className="text-foreground">X</span>
            <span className="text-player-o">O</span>
          </CardTitle>
          <p className="text-muted-foreground font-medium uppercase tracking-widest text-sm">Live Arcade</p>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Your Name</label>
            <Input 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="Enter your alias..." 
              className="text-lg font-bold h-12 bg-background/50 border-2"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t-2 border-border/50 border-dashed">
            <Button 
              onClick={() => onCreate(name)} 
              disabled={!name}
              className="h-14 text-lg font-black uppercase tracking-wider bg-player-x hover:bg-player-x/90 text-white"
            >
              Host Game
            </Button>
            
            <div className="space-y-2">
              <Input 
                value={code} 
                onChange={e => setCode(e.target.value.toUpperCase())} 
                placeholder="ROOM CODE" 
                maxLength={5}
                className="text-center text-lg font-bold uppercase tracking-widest h-14 bg-background/50 border-2"
              />
              <Button 
                onClick={() => onJoin(code, name)} 
                disabled={!name || code.length !== 5}
                variant="outline"
                className="w-full h-14 text-lg font-black uppercase tracking-wider border-2 hover:bg-player-o hover:text-white hover:border-player-o transition-colors"
              >
                Join
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Game({ gameState, makeMove, restartRound, leaveRoom, playerId, symbol }: any) {
  const { room } = gameState;
  const me = room.players.find((p: any) => p.id === playerId);
  const opp = room.players.find((p: any) => p.id !== playerId);

  const isMyTurn = room.turn === symbol && !room.winner;
  
  const copyLink = () => {
    const url = `${window.location.origin}/?room=${room.code}`;
    navigator.clipboard.writeText(url);
    toast.success('Invite link copied!');
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-10 pointer-events-none">
        <div className="flex gap-2 pointer-events-auto">
          <Button variant="outline" size="icon" onClick={leaveRoom} className="border-2 rounded-xl">
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
        
        <div className="text-center flex flex-col items-center pointer-events-auto">
          <div 
            onClick={copyLink}
            className="cursor-pointer group flex items-center gap-2 bg-card border-2 border-border px-4 py-2 rounded-2xl shadow-sm hover:shadow-md transition-all hover:border-primary"
          >
            <span className="font-mono text-xl font-black tracking-widest text-primary">{room.code}</span>
            <Copy className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-2">Room Code</span>
        </div>

        <div className="w-10" /> {/* Spacer */}
      </div>

      <div className="w-full max-w-md mt-16 z-10 flex flex-col gap-8">
        
        {/* Scoreboard */}
        <div className="flex justify-between items-center bg-card border-2 border-border p-4 rounded-3xl shadow-lg relative overflow-hidden">
          <div className="flex flex-col items-center z-10">
            <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-1">{me?.name || 'You'}</span>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-3xl font-black ${symbol === 'X' ? 'bg-player-x/20 text-player-x' : 'bg-player-o/20 text-player-o'}`}>
              {symbol}
            </div>
            <span className="text-2xl font-black mt-2">{room.scores[symbol]}</span>
          </div>

          <div className="flex flex-col items-center z-10">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Draws</span>
            <span className="text-xl font-black">{room.scores.draws}</span>
          </div>

          <div className="flex flex-col items-center z-10">
            <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-1">
              {opp ? opp.name : 'Waiting...'}
            </span>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-3xl font-black ${symbol === 'X' ? 'bg-player-o/20 text-player-o' : 'bg-player-x/20 text-player-x'}`}>
              {symbol === 'X' ? 'O' : 'X'}
            </div>
            <span className="text-2xl font-black mt-2">{room.scores[symbol === 'X' ? 'O' : 'X']}</span>
          </div>
          
          {/* Active Turn Indicator */}
          <div className="absolute inset-0 pointer-events-none border-b-4 border-transparent transition-colors duration-300" style={{ borderBottomColor: isMyTurn ? `var(--color-player-${symbol.toLowerCase()})` : 'transparent' }} />
        </div>

        {/* Board */}
        <div className="relative aspect-square w-full max-w-[400px] mx-auto bg-border/50 rounded-3xl p-2 md:p-4 shadow-xl">
          <div className="grid grid-cols-3 gap-2 md:gap-4 h-full w-full">
            {room.board.map((cell: any, i: number) => {
              const isWinningCell = room.winningLine?.includes(i);
              return (
                <motion.button
                  key={i}
                  whileHover={!cell && isMyTurn ? { scale: 0.95 } : {}}
                  whileTap={!cell && isMyTurn ? { scale: 0.9 } : {}}
                  onClick={() => isMyTurn && !cell && makeMove(i)}
                  disabled={!!cell || !isMyTurn || !!room.winner}
                  className={`
                    bg-card rounded-2xl md:rounded-3xl shadow-sm border-b-4 border-border 
                    flex items-center justify-center text-5xl md:text-7xl font-black font-mono
                    transition-all duration-200
                    ${!cell && isMyTurn ? 'cursor-pointer hover:bg-card/80 hover:border-b-2 hover:translate-y-[2px]' : 'cursor-default'}
                    ${cell === 'X' ? 'text-player-x shadow-player-x/20' : ''}
                    ${cell === 'O' ? 'text-player-o shadow-player-o/20' : ''}
                    ${isWinningCell ? 'bg-primary text-primary-foreground border-primary animate-pulse' : ''}
                    ${!isMyTurn && !cell ? 'opacity-50' : ''}
                  `}
                >
                  <AnimatePresence>
                    {cell && (
                      <motion.span
                        initial={{ scale: 0, rotate: -45 }}
                        animate={{ scale: 1, rotate: 0 }}
                        className={isWinningCell ? "text-primary-foreground drop-shadow-md" : ""}
                      >
                        {cell}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Status / Controls */}
        <div className="text-center h-24 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {!opp ? (
              <motion.div
                key="waiting"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col items-center gap-4"
              >
                <span className="text-xl font-bold animate-pulse text-muted-foreground">Waiting for opponent...</span>
                <Button onClick={copyLink} variant="outline" className="border-2 rounded-xl font-bold uppercase tracking-wider">
                  Copy Invite Link
                </Button>
              </motion.div>
            ) : room.winner ? (
              <motion.div
                key="winner"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-4 w-full"
              >
                <span className="text-3xl font-black uppercase tracking-widest text-primary drop-shadow-sm">
                  {room.winner === 'draw' ? 'Draw!' : room.winner === symbol ? 'You Won!' : 'You Lost'}
                </span>
                <Button 
                  onClick={restartRound} 
                  size="lg"
                  className="w-full max-w-[200px] h-14 text-lg font-black uppercase tracking-wider rounded-xl shadow-lg hover:shadow-xl transition-all"
                >
                  <RotateCcw className="w-5 h-5 mr-2" /> Play Again
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="turn"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <span className={`text-2xl font-black uppercase tracking-widest ${isMyTurn ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {isMyTurn ? 'Your Turn' : "Opponent's Turn"}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default function AppContent() {
  const [location] = useLocation();
  const socket = useGameSocket();
  
  // Extract room code from URL if present
  const searchParams = new URLSearchParams(window.location.search);
  const urlRoomCode = searchParams.get('room');

  if (!socket.connected && !socket.room) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background text-foreground">
        <div className="animate-pulse text-2xl font-black uppercase tracking-widest text-primary">Connecting...</div>
      </div>
    );
  }

  if (!socket.room) {
    return <Home onCreate={socket.createRoom} onJoin={socket.joinRoom} joinCode={urlRoomCode || ''} />;
  }

  return (
    <Game 
      gameState={socket} 
      makeMove={socket.makeMove} 
      restartRound={socket.restartRound}
      leaveRoom={socket.leaveRoom}
      playerId={socket.playerId}
      symbol={socket.symbol}
    />
  );
}
