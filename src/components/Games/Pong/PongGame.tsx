import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useSound } from '../../../context/SoundContext';
import { usePerformance } from '../../../contexts/PerformanceContext';
import GameSettingsModal from '../GameSettingsModal';
import { 
  FaPlay, 
  FaPause, 
  FaRedo, 
  FaHome, 
  FaCog
} from 'react-icons/fa';

// Pong game configuration
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;
const PADDLE_WIDTH = 12;
const PADDLE_HEIGHT = 80;
const BALL_SIZE = 12;
const PADDLE_SPEED = 6;
const INITIAL_BALL_SPEED = 4;
const MAX_BALL_SPEED = 12;
const AI_DIFFICULTY = 0.85; // AI paddle speed multiplier

interface GameState {
  playerY: number;
  aiY: number;
  ballX: number;
  ballY: number;
  ballVelX: number;
  ballVelY: number;
  playerScore: number;
  aiScore: number;
  isPlaying: boolean;
  isPaused: boolean;
  gameOver: boolean;
  winner: 'player' | 'ai' | null;
  ballSpeed: number;
}

const PongGame: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateHighScore } = useAuth();
  const { playClickSound, playSuccessSound, playErrorSound } = useSound();
  const { deviceInfo, isOptimizedMode } = usePerformance();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number | undefined>(undefined);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  
  const [showSettings, setShowSettings] = useState(false);
  const [gameState, setGameState] = useState<GameState>({
    playerY: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
    aiY: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
    ballX: CANVAS_WIDTH / 2,
    ballY: CANVAS_HEIGHT / 2,
    ballVelX: INITIAL_BALL_SPEED,
    ballVelY: INITIAL_BALL_SPEED,
    playerScore: 0,
    aiScore: 0,
    isPlaying: false,
    isPaused: false,
    gameOver: false,
    winner: null,
    ballSpeed: INITIAL_BALL_SPEED
  });

  // Reset ball to center with random direction
  const resetBall = useCallback((direction: 'left' | 'right' | 'random' = 'random') => {
    let ballVelX = INITIAL_BALL_SPEED;
    
    if (direction === 'left') {
      ballVelX = -INITIAL_BALL_SPEED;
    } else if (direction === 'right') {
      ballVelX = INITIAL_BALL_SPEED;
    } else {
      ballVelX = Math.random() > 0.5 ? INITIAL_BALL_SPEED : -INITIAL_BALL_SPEED;
    }
    
    const ballVelY = (Math.random() - 0.5) * INITIAL_BALL_SPEED;
    
    return {
      ballX: CANVAS_WIDTH / 2,
      ballY: CANVAS_HEIGHT / 2,
      ballVelX,
      ballVelY,
      ballSpeed: INITIAL_BALL_SPEED
    };
  }, []);

  // Ball collision with paddles
  const checkPaddleCollision = useCallback((state: GameState) => {
    const { ballX, ballY, ballVelX, playerY, aiY } = state;
    
    // Player paddle collision (left side)
    if (ballVelX < 0 && 
        ballX <= PADDLE_WIDTH + BALL_SIZE/2 && 
        ballY >= playerY && 
        ballY <= playerY + PADDLE_HEIGHT) {
      
      const relativeIntersectY = (playerY + PADDLE_HEIGHT/2) - ballY;
      const normalizedRelativeIntersectionY = relativeIntersectY / (PADDLE_HEIGHT/2);
      const bounceAngle = normalizedRelativeIntersectionY * Math.PI/4;
      
      const speed = Math.min(state.ballSpeed * 1.05, MAX_BALL_SPEED);
      const newBallVelX = speed * Math.cos(bounceAngle);
      const newBallVelY = speed * -Math.sin(bounceAngle);
      
      playClickSound();
      return {
        ballVelX: Math.abs(newBallVelX),
        ballVelY: newBallVelY,
        ballSpeed: speed
      };
    }
    
    // AI paddle collision (right side)
    if (ballVelX > 0 && 
        ballX >= CANVAS_WIDTH - PADDLE_WIDTH - BALL_SIZE/2 && 
        ballY >= aiY && 
        ballY <= aiY + PADDLE_HEIGHT) {
      
      const relativeIntersectY = (aiY + PADDLE_HEIGHT/2) - ballY;
      const normalizedRelativeIntersectionY = relativeIntersectY / (PADDLE_HEIGHT/2);
      const bounceAngle = normalizedRelativeIntersectionY * Math.PI/4;
      
      const speed = Math.min(state.ballSpeed * 1.05, MAX_BALL_SPEED);
      const newBallVelX = speed * Math.cos(bounceAngle);
      const newBallVelY = speed * -Math.sin(bounceAngle);
      
      playClickSound();
      return {
        ballVelX: -Math.abs(newBallVelX),
        ballVelY: newBallVelY,
        ballSpeed: speed
      };
    }
    
    return null;
  }, [playClickSound]);

  // Update AI paddle position
  const updateAI = useCallback((state: GameState) => {
    const ballCenterY = state.ballY;
    const aiCenterY = state.aiY + PADDLE_HEIGHT / 2;
    const diff = ballCenterY - aiCenterY;
    
    let aiSpeed = PADDLE_SPEED * AI_DIFFICULTY;
    
    // Add some imperfection to AI
    if (Math.abs(diff) < 10) {
      aiSpeed *= 0.5;
    }
    
    let newAiY = state.aiY;
    if (diff > 0) {
      newAiY += aiSpeed;
    } else if (diff < 0) {
      newAiY -= aiSpeed;
    }
    
    // Keep AI paddle within bounds
    newAiY = Math.max(0, Math.min(CANVAS_HEIGHT - PADDLE_HEIGHT, newAiY));
    
    return newAiY;
  }, []);

  // Main game update function
  const updateGame = useCallback((state: GameState) => {
    if (!state.isPlaying || state.isPaused || state.gameOver) return state;
    
    let newState = { ...state };
    
    // Update player paddle based on keyboard input
    if (keysRef.current['ArrowUp'] || keysRef.current['w'] || keysRef.current['W']) {
      newState.playerY = Math.max(0, newState.playerY - PADDLE_SPEED);
    }
    if (keysRef.current['ArrowDown'] || keysRef.current['s'] || keysRef.current['S']) {
      newState.playerY = Math.min(CANVAS_HEIGHT - PADDLE_HEIGHT, newState.playerY + PADDLE_SPEED);
    }
    
    // Update AI paddle
    newState.aiY = updateAI(newState);
    
    // Update ball position
    newState.ballX += newState.ballVelX;
    newState.ballY += newState.ballVelY;
    
    // Ball collision with top and bottom walls
    if (newState.ballY <= BALL_SIZE/2 || newState.ballY >= CANVAS_HEIGHT - BALL_SIZE/2) {
      newState.ballVelY = -newState.ballVelY;
      playClickSound();
    }
    
    // Check paddle collisions
    const paddleCollision = checkPaddleCollision(newState);
    if (paddleCollision) {
      newState.ballVelX = paddleCollision.ballVelX;
      newState.ballVelY = paddleCollision.ballVelY;
      newState.ballSpeed = paddleCollision.ballSpeed;
    }
    
    // Check for scoring
    if (newState.ballX < 0) {
      // AI scores
      newState.aiScore++;
      playErrorSound();
      const ballReset = resetBall('right');
      Object.assign(newState, ballReset);
      
      if (newState.aiScore >= 7) {
        newState.gameOver = true;
        newState.winner = 'ai';
        newState.isPlaying = false;
      }
    } else if (newState.ballX > CANVAS_WIDTH) {
      // Player scores
      newState.playerScore++;
      playSuccessSound();
      const ballReset = resetBall('left');
      Object.assign(newState, ballReset);
      
      if (newState.playerScore >= 7) {
        newState.gameOver = true;
        newState.winner = 'player';
        newState.isPlaying = false;
        
        // Update high score (use player score as the score)
        if (user && newState.playerScore > (user.highScores.pong || 0)) {
          updateHighScore('pong', newState.playerScore);
        }
      }
    }
    
    return newState;
  }, [updateAI, checkPaddleCollision, resetBall, playClickSound, playSuccessSound, playErrorSound, user, updateHighScore]);

  // Game loop
  const gameLoop = useCallback(() => {
    setGameState(prevState => updateGame(prevState));
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [updateGame]);

  // Start game
  const startGame = useCallback(() => {
    const ballReset = resetBall();
    setGameState(prev => ({
      ...prev,
      ...ballReset,
      playerY: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
      aiY: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
      playerScore: 0,
      aiScore: 0,
      isPlaying: true,
      isPaused: false,
      gameOver: false,
      winner: null
    }));
    playClickSound();
  }, [resetBall, playClickSound]);

  // Pause/Resume game
  const togglePause = useCallback(() => {
    if (gameState.isPlaying) {
      setGameState(prev => ({
        ...prev,
        isPaused: !prev.isPaused
      }));
      playClickSound();
    }
  }, [gameState.isPlaying, playClickSound]);

  // Reset game
  const resetGame = useCallback(() => {
    if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current);
    }
    
    const ballReset = resetBall();
    setGameState({
      ...ballReset,
      playerY: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
      aiY: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
      playerScore: 0,
      aiScore: 0,
      isPlaying: false,
      isPaused: false,
      gameOver: false,
      winner: null
    });
    
    playClickSound();
  }, [resetBall, playClickSound]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key] = true;
      
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault();
        togglePause();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [togglePause]);

  // Game loop effect
  useEffect(() => {
    if (gameState.isPlaying && !gameState.isPaused && !gameState.gameOver) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    } else if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current);
    }
    
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameLoop, gameState.isPlaying, gameState.isPaused, gameState.gameOver]);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Draw center line
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH / 2, 0);
    ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Draw paddles
    ctx.fillStyle = '#0ea5e9';
    // Player paddle (left)
    ctx.fillRect(0, gameState.playerY, PADDLE_WIDTH, PADDLE_HEIGHT);
    // AI paddle (right)
    ctx.fillRect(CANVAS_WIDTH - PADDLE_WIDTH, gameState.aiY, PADDLE_WIDTH, PADDLE_HEIGHT);
    
    // Draw ball
    ctx.fillStyle = '#d946ef';
    ctx.beginPath();
    ctx.arc(gameState.ballX, gameState.ballY, BALL_SIZE / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw scores
    ctx.fillStyle = '#ffffff';
    ctx.font = '48px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(gameState.playerScore.toString(), CANVAS_WIDTH / 4, 60);
    ctx.fillText(gameState.aiScore.toString(), (3 * CANVAS_WIDTH) / 4, 60);
    
    // Draw game over text
    if (gameState.gameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      ctx.fillStyle = gameState.winner === 'player' ? '#22c55e' : '#ef4444';
      ctx.font = '36px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(
        gameState.winner === 'player' ? 'You Win!' : 'AI Wins!',
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 - 20
      );
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '18px Inter';
      ctx.fillText(
        'Press Reset to play again',
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 + 20
      );
    }
    
    // Draw pause text
    if (gameState.isPaused && !gameState.gameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '36px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    }
  });

  // Touch controls for mobile
  const handleTouchStart = useCallback((direction: 'up' | 'down') => {
    keysRef.current[direction === 'up' ? 'ArrowUp' : 'ArrowDown'] = true;
  }, []);

  const handleTouchEnd = useCallback(() => {
    keysRef.current['ArrowUp'] = false;
    keysRef.current['ArrowDown'] = false;
  }, []);

  return (
    <div className="min-h-screen bg-game-dark py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate('/')}
            className="btn-outline flex items-center space-x-2"
          >
            <FaHome />
            <span>Home</span>
          </button>
          
          <h1 className="gaming-font text-4xl font-bold text-center">
            <span className="text-gradient">Pong</span>
          </h1>
          
          <button
            onClick={() => setShowSettings(true)}
            className="btn-outline flex items-center space-x-2"
          >
            <FaCog />
            <span>Settings</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Game Info Panel */}
          <div className="lg:col-span-1">
            <div className="space-y-6">
              {/* Score Panel */}
              <div className="modern-card p-6">
                <h3 className="gaming-font text-xl font-bold text-white mb-4">Score</h3>
                <div className="space-y-4">
                  <div>
                    <div className="text-3xl font-bold text-primary-400">
                      {gameState.playerScore}
                    </div>
                    <div className="text-sm text-dark-400">You</div>
                  </div>
                  <div className="text-center text-dark-400">vs</div>
                  <div>
                    <div className="text-3xl font-bold text-accent-400">
                      {gameState.aiScore}
                    </div>
                    <div className="text-sm text-dark-400">AI</div>
                  </div>
                  {user && user.highScores.pong && (
                    <div className="border-t border-dark-300 pt-4">
                      <div className="text-lg font-bold text-yellow-400">
                        {user.highScores.pong}
                      </div>
                      <div className="text-sm text-dark-400">Best Score</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Controls */}
              <div className="modern-card p-6">
                <h3 className="gaming-font text-lg font-bold text-white mb-4">Controls</h3>
                <div className="space-y-2 text-sm text-dark-400">
                  <div className="flex items-center space-x-2">
                    <span>↑</span>
                    <span>Move Up (W)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span>↓</span>
                    <span>Move Down (S)</span>
                  </div>
                  <div>
                    <span>Pause (P/Esc)</span>
                  </div>
                </div>
              </div>

              {/* Game Info */}
              <div className="modern-card p-6">
                <h3 className="gaming-font text-lg font-bold text-white mb-4">Game Info</h3>
                <div className="space-y-2 text-sm text-dark-400">
                  <div>First to 7 wins!</div>
                  <div>Ball speed increases with each hit</div>
                  <div>Use angle shots for strategy</div>
                </div>
              </div>
            </div>
          </div>

          {/* Game Canvas */}
          <div className="lg:col-span-2 flex justify-center items-start">
            <div className="text-center">
              <canvas
                ref={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                className="border-4 border-primary-500 rounded-lg bg-dark-100 shadow-card max-w-full h-auto"
              />
              
              {/* Game Controls */}
              <div className="mt-6 flex justify-center space-x-4">
                {!gameState.isPlaying ? (
                  <button
                    onClick={startGame}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <FaPlay />
                    <span>Start Game</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={togglePause}
                      className="btn-secondary flex items-center space-x-2"
                    >
                      {gameState.isPaused ? <FaPlay /> : <FaPause />}
                      <span>{gameState.isPaused ? 'Resume' : 'Pause'}</span>
                    </button>
                    <button
                      onClick={resetGame}
                      className="btn-outline flex items-center space-x-2"
                    >
                      <FaRedo />
                      <span>Reset</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Touch Controls */}
          {deviceInfo.isLowEndDevice && (
            <div className="lg:col-span-1">
              <div className="modern-card p-6">
                <h3 className="gaming-font text-lg font-bold text-white mb-4">Touch Controls</h3>
                <div className="flex flex-col space-y-4">
                  <button
                    onTouchStart={() => handleTouchStart('up')}
                    onTouchEnd={handleTouchEnd}
                    className="icon-container h-16 w-full text-white flex items-center justify-center"
                    title="Move Up"
                  >
                    <span className="text-2xl">↑</span>
                  </button>
                  <button
                    onTouchStart={() => handleTouchStart('down')}
                    onTouchEnd={handleTouchEnd}
                    className="icon-container h-16 w-full text-white flex items-center justify-center"
                    title="Move Down"
                  >
                    <span className="text-2xl">↓</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <GameSettingsModal 
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          onSave={() => {}}
          currentSettings={{
            difficulty: 'easy',
            speed: 5,
            theme: 'modern',
            controls: 'arrows',
            showGrid: false,
            enableParticles: true,
            autoSave: true
          }}
        />
      )}
    </div>
  );
};

export default PongGame;