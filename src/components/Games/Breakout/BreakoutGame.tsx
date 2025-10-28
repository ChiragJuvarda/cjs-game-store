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

// Breakout game configuration
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 12;
const BALL_SIZE = 12;
const PADDLE_SPEED = 8;
const INITIAL_BALL_SPEED = 5;
const BRICK_ROWS = 8;
const BRICK_COLS = 10;
const BRICK_WIDTH = 76;
const BRICK_HEIGHT = 20;
const BRICK_PADDING = 4;
const BRICK_OFFSET_TOP = 80;
const BRICK_OFFSET_LEFT = 35;

interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  color: string;
  points: number;
  hits: number;
  maxHits: number;
}

interface PowerUp {
  x: number;
  y: number;
  type: 'expandPaddle' | 'multiball' | 'extraLife' | 'slowBall';
  color: string;
  icon: string;
  active: boolean;
}

interface GameState {
  paddleX: number;
  ballX: number;
  ballY: number;
  ballVelX: number;
  ballVelY: number;
  balls: Array<{x: number, y: number, velX: number, velY: number}>;
  bricks: Brick[];
  powerUps: PowerUp[];
  score: number;
  lives: number;
  level: number;
  isPlaying: boolean;
  isPaused: boolean;
  gameOver: boolean;
  gameWon: boolean;
  paddleWidth: number;
  ballSpeed: number;
}

const BreakoutGame: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateHighScore } = useAuth();
  const { playClickSound, playSuccessSound, playErrorSound } = useSound();
  const { deviceInfo, isOptimizedMode } = usePerformance();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number | undefined>(undefined);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  
  const [showSettings, setShowSettings] = useState(false);

  // Initialize bricks
  const initializeBricks = useCallback((level: number = 1): Brick[] => {
    const bricks: Brick[] = [];
    const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4'];
    
    for (let row = 0; row < BRICK_ROWS; row++) {
      for (let col = 0; col < BRICK_COLS; col++) {
        const colorIndex = row % colors.length;
        const maxHits = Math.min(row + 1, level + 1);
        
        bricks.push({
          x: col * (BRICK_WIDTH + BRICK_PADDING) + BRICK_OFFSET_LEFT,
          y: row * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP,
          width: BRICK_WIDTH,
          height: BRICK_HEIGHT,
          visible: true,
          color: colors[colorIndex],
          points: (row + 1) * 10 * level,
          hits: 0,
          maxHits: maxHits
        });
      }
    }
    
    return bricks;
  }, []);

  const [gameState, setGameState] = useState<GameState>({
    paddleX: CANVAS_WIDTH / 2 - PADDLE_WIDTH / 2,
    ballX: CANVAS_WIDTH / 2,
    ballY: CANVAS_HEIGHT - 50,
    ballVelX: INITIAL_BALL_SPEED,
    ballVelY: -INITIAL_BALL_SPEED,
    balls: [],
    bricks: initializeBricks(1),
    powerUps: [],
    score: 0,
    lives: 3,
    level: 1,
    isPlaying: false,
    isPaused: false,
    gameOver: false,
    gameWon: false,
    paddleWidth: PADDLE_WIDTH,
    ballSpeed: INITIAL_BALL_SPEED
  });

  // Reset ball position
  const resetBall = useCallback(() => {
    return {
      ballX: CANVAS_WIDTH / 2,
      ballY: CANVAS_HEIGHT - 50,
      ballVelX: (Math.random() > 0.5 ? 1 : -1) * INITIAL_BALL_SPEED,
      ballVelY: -INITIAL_BALL_SPEED,
      balls: []
    };
  }, []);

  // Ball collision with paddle
  const checkPaddleCollision = useCallback((ballX: number, ballY: number, ballVelX: number, ballVelY: number, paddleX: number, paddleWidth: number) => {
    if (ballVelY > 0 && 
        ballY + BALL_SIZE/2 >= CANVAS_HEIGHT - PADDLE_HEIGHT - 10 &&
        ballY + BALL_SIZE/2 <= CANVAS_HEIGHT - 10 &&
        ballX >= paddleX && 
        ballX <= paddleX + paddleWidth) {
      
      // Calculate relative hit position (-1 to 1)
      const relativeIntersectX = (ballX - paddleX) / paddleWidth;
      const normalizedRelativeIntersection = relativeIntersectX - 0.5;
      
      // Calculate bounce angle (max 60 degrees)
      const bounceAngle = normalizedRelativeIntersection * Math.PI/3;
      
      const speed = Math.sqrt(ballVelX * ballVelX + ballVelY * ballVelY);
      const newBallVelX = speed * Math.sin(bounceAngle);
      const newBallVelY = -Math.abs(speed * Math.cos(bounceAngle));
      
      playClickSound();
      return { ballVelX: newBallVelX, ballVelY: newBallVelY };
    }
    
    return null;
  }, [playClickSound]);

  // Ball collision with bricks
  const checkBrickCollision = useCallback((ballX: number, ballY: number, ballVelX: number, ballVelY: number, bricks: Brick[]) => {
    for (let i = 0; i < bricks.length; i++) {
      const brick = bricks[i];
      if (!brick.visible) continue;
      
      if (ballX >= brick.x && ballX <= brick.x + brick.width &&
          ballY >= brick.y && ballY <= brick.y + brick.height) {
        
        brick.hits++;
        
        if (brick.hits >= brick.maxHits) {
          brick.visible = false;
          
          // Chance to spawn power-up
          if (Math.random() < 0.15) {
            const powerUpTypes: PowerUp['type'][] = ['expandPaddle', 'multiball', 'extraLife', 'slowBall'];
            const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
            const colors = {
              expandPaddle: '#22c55e',
              multiball: '#3b82f6', 
              extraLife: '#ef4444',
              slowBall: '#eab308'
            };
            const icons = {
              expandPaddle: '⬌',
              multiball: '●●●',
              extraLife: '♥',
              slowBall: '🐌'
            };
            
            return {
              score: brick.points,
              ballVelY: -ballVelY,
              powerUp: {
                x: brick.x + brick.width / 2,
                y: brick.y + brick.height,
                type,
                color: colors[type],
                icon: icons[type],
                active: true
              }
            };
          }
        }
        
        playSuccessSound();
        return {
          score: brick.hits >= brick.maxHits ? brick.points : brick.points / 4,
          ballVelY: -ballVelY
        };
      }
    }
    
    return null;
  }, [playSuccessSound]);

  // Apply power-up effects
  const applyPowerUp = useCallback((powerUp: PowerUp, currentState: GameState) => {
    playSuccessSound();
    
    switch (powerUp.type) {
      case 'expandPaddle':
        return { paddleWidth: Math.min(currentState.paddleWidth * 1.5, 200) };
      case 'multiball':
        const newBalls = [];
        for (let i = 0; i < 2; i++) {
          newBalls.push({
            x: currentState.ballX + (i - 0.5) * 20,
            y: currentState.ballY,
            velX: currentState.ballVelX * (i === 0 ? 0.8 : 1.2),
            velY: currentState.ballVelY
          });
        }
        return { balls: [...currentState.balls, ...newBalls] };
      case 'extraLife':
        return { lives: currentState.lives + 1 };
      case 'slowBall':
        return { 
          ballSpeed: Math.max(currentState.ballSpeed * 0.7, 2),
          ballVelX: currentState.ballVelX * 0.7,
          ballVelY: currentState.ballVelY * 0.7
        };
      default:
        return {};
    }
  }, [playSuccessSound]);

  // Main game update function
  const updateGame = useCallback((state: GameState) => {
    if (!state.isPlaying || state.isPaused || state.gameOver) return state;
    
    let newState = { ...state };
    
    // Update paddle based on keyboard input
    if (keysRef.current['ArrowLeft'] || keysRef.current['a'] || keysRef.current['A']) {
      newState.paddleX = Math.max(0, newState.paddleX - PADDLE_SPEED);
    }
    if (keysRef.current['ArrowRight'] || keysRef.current['d'] || keysRef.current['D']) {
      newState.paddleX = Math.min(CANVAS_WIDTH - newState.paddleWidth, newState.paddleX + PADDLE_SPEED);
    }
    
    // Update main ball
    newState.ballX += newState.ballVelX;
    newState.ballY += newState.ballVelY;
    
    // Update additional balls
    newState.balls = newState.balls.map(ball => ({
      ...ball,
      x: ball.x + ball.velX,
      y: ball.y + ball.velY
    }));
    
    // Ball collision with walls
    if (newState.ballX <= BALL_SIZE/2 || newState.ballX >= CANVAS_WIDTH - BALL_SIZE/2) {
      newState.ballVelX = -newState.ballVelX;
      playClickSound();
    }
    if (newState.ballY <= BALL_SIZE/2) {
      newState.ballVelY = -newState.ballVelY;
      playClickSound();
    }
    
    // Additional balls wall collision
    newState.balls = newState.balls.map(ball => {
      let newBall = { ...ball };
      if (ball.x <= BALL_SIZE/2 || ball.x >= CANVAS_WIDTH - BALL_SIZE/2) {
        newBall.velX = -ball.velX;
      }
      if (ball.y <= BALL_SIZE/2) {
        newBall.velY = -ball.velY;
      }
      return newBall;
    });
    
    // Check paddle collision for main ball
    const paddleCollision = checkPaddleCollision(
      newState.ballX, 
      newState.ballY, 
      newState.ballVelX, 
      newState.ballVelY, 
      newState.paddleX, 
      newState.paddleWidth
    );
    if (paddleCollision) {
      newState.ballVelX = paddleCollision.ballVelX;
      newState.ballVelY = paddleCollision.ballVelY;
    }
    
    // Check paddle collision for additional balls
    newState.balls = newState.balls.map(ball => {
      const collision = checkPaddleCollision(ball.x, ball.y, ball.velX, ball.velY, newState.paddleX, newState.paddleWidth);
      if (collision) {
        return { ...ball, velX: collision.ballVelX, velY: collision.ballVelY };
      }
      return ball;
    });
    
    // Check brick collision for main ball
    const brickCollision = checkBrickCollision(newState.ballX, newState.ballY, newState.ballVelX, newState.ballVelY, newState.bricks);
    if (brickCollision) {
      newState.score += brickCollision.score;
      newState.ballVelY = brickCollision.ballVelY;
      
      if (brickCollision.powerUp) {
        newState.powerUps = [...newState.powerUps, brickCollision.powerUp];
      }
    }
    
    // Check brick collision for additional balls
    newState.balls = newState.balls.map(ball => {
      const collision = checkBrickCollision(ball.x, ball.y, ball.velX, ball.velY, newState.bricks);
      if (collision) {
        newState.score += collision.score;
        return { ...ball, velY: collision.ballVelY };
      }
      return ball;
    });
    
    // Update power-ups
    newState.powerUps = newState.powerUps.map(powerUp => ({
      ...powerUp,
      y: powerUp.y + 3
    })).filter(powerUp => {
      // Check collision with paddle
      if (powerUp.y + 10 >= CANVAS_HEIGHT - PADDLE_HEIGHT - 10 &&
          powerUp.x >= newState.paddleX && 
          powerUp.x <= newState.paddleX + newState.paddleWidth) {
        
        const powerUpEffect = applyPowerUp(powerUp, newState);
        Object.assign(newState, powerUpEffect);
        return false; // Remove power-up
      }
      
      return powerUp.y < CANVAS_HEIGHT; // Keep if not fallen off screen
    });
    
    // Check if ball fell off screen (main ball)
    if (newState.ballY > CANVAS_HEIGHT) {
      // Check if there are additional balls still in play
      const activeBalls = newState.balls.filter(ball => ball.y <= CANVAS_HEIGHT);
      
      if (activeBalls.length > 0) {
        // Move one of the active balls to main ball
        const newMainBall = activeBalls[0];
        newState.ballX = newMainBall.x;
        newState.ballY = newMainBall.y;
        newState.ballVelX = newMainBall.velX;
        newState.ballVelY = newMainBall.velY;
        newState.balls = activeBalls.slice(1);
      } else {
        // Lost a life
        newState.lives--;
        playErrorSound();
        
        if (newState.lives <= 0) {
          newState.gameOver = true;
          newState.isPlaying = false;
        } else {
          const ballReset = resetBall();
          Object.assign(newState, ballReset);
          newState.paddleWidth = PADDLE_WIDTH; // Reset paddle size
        }
      }
    }
    
    // Remove balls that fell off screen
    newState.balls = newState.balls.filter(ball => ball.y <= CANVAS_HEIGHT);
    
    // Check if all bricks are destroyed
    const visibleBricks = newState.bricks.filter(brick => brick.visible);
    if (visibleBricks.length === 0) {
      newState.level++;
      newState.bricks = initializeBricks(newState.level);
      newState.ballSpeed = Math.min(newState.ballSpeed * 1.1, 8);
      
      const ballReset = resetBall();
      Object.assign(newState, ballReset);
      newState.ballVelX *= newState.ballSpeed / INITIAL_BALL_SPEED;
      newState.ballVelY *= newState.ballSpeed / INITIAL_BALL_SPEED;
      
      playSuccessSound();
      
      if (newState.level > 5) {
        newState.gameWon = true;
        newState.gameOver = true;
        newState.isPlaying = false;
        
        // Update high score
        if (user && newState.score > (user.highScores.breakout || 0)) {
          updateHighScore('breakout', newState.score);
        }
      }
    }
    
    return newState;
  }, [checkPaddleCollision, checkBrickCollision, applyPowerUp, resetBall, initializeBricks, playClickSound, playSuccessSound, playErrorSound, user, updateHighScore]);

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
      paddleX: CANVAS_WIDTH / 2 - PADDLE_WIDTH / 2,
      bricks: initializeBricks(1),
      powerUps: [],
      score: 0,
      lives: 3,
      level: 1,
      isPlaying: true,
      isPaused: false,
      gameOver: false,
      gameWon: false,
      paddleWidth: PADDLE_WIDTH,
      ballSpeed: INITIAL_BALL_SPEED
    }));
    playClickSound();
  }, [resetBall, initializeBricks, playClickSound]);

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
      paddleX: CANVAS_WIDTH / 2 - PADDLE_WIDTH / 2,
      bricks: initializeBricks(1),
      powerUps: [],
      score: 0,
      lives: 3,
      level: 1,
      isPlaying: false,
      isPaused: false,
      gameOver: false,
      gameWon: false,
      paddleWidth: PADDLE_WIDTH,
      ballSpeed: INITIAL_BALL_SPEED
    });
    
    playClickSound();
  }, [resetBall, initializeBricks, playClickSound]);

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
    
    // Draw bricks
    gameState.bricks.forEach(brick => {
      if (brick.visible) {
        const alpha = 1 - (brick.hits / brick.maxHits) * 0.6;
        ctx.fillStyle = brick.color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
        
        // Draw brick border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.globalAlpha = alpha * 0.5;
        ctx.strokeRect(brick.x, brick.y, brick.width, brick.height);
        ctx.globalAlpha = 1;
      }
    });
    
    // Draw paddle
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(gameState.paddleX, CANVAS_HEIGHT - PADDLE_HEIGHT - 10, gameState.paddleWidth, PADDLE_HEIGHT);
    
    // Draw main ball
    ctx.fillStyle = '#d946ef';
    ctx.beginPath();
    ctx.arc(gameState.ballX, gameState.ballY, BALL_SIZE / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw additional balls
    gameState.balls.forEach(ball => {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_SIZE / 2, 0, Math.PI * 2);
      ctx.fill();
    });
    
    // Draw power-ups
    gameState.powerUps.forEach(powerUp => {
      ctx.fillStyle = powerUp.color;
      ctx.fillRect(powerUp.x - 15, powerUp.y - 8, 30, 16);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(powerUp.icon, powerUp.x, powerUp.y + 4);
    });
    
    // Draw game over text
    if (gameState.gameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      ctx.fillStyle = gameState.gameWon ? '#22c55e' : '#ef4444';
      ctx.font = '36px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(
        gameState.gameWon ? 'You Win!' : 'Game Over!',
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 - 40
      );
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '18px Inter';
      ctx.fillText(
        `Final Score: ${gameState.score.toLocaleString()}`,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2
      );
      ctx.fillText(
        'Press Reset to play again',
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 + 30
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
  const handleTouchStart = useCallback((direction: 'left' | 'right') => {
    keysRef.current[direction === 'left' ? 'ArrowLeft' : 'ArrowRight'] = true;
  }, []);

  const handleTouchEnd = useCallback(() => {
    keysRef.current['ArrowLeft'] = false;
    keysRef.current['ArrowRight'] = false;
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
            <span className="text-gradient">Breakout</span>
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
                      {gameState.score.toLocaleString()}
                    </div>
                    <div className="text-sm text-dark-400">Current Score</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-accent-400">
                      {gameState.level}
                    </div>
                    <div className="text-sm text-dark-400">Level</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {Array.from({ length: gameState.lives }, (_, i) => (
                      <span key={i} className="text-red-500 text-lg">♥</span>
                    ))}
                    <span className="text-sm text-dark-400">Lives</span>
                  </div>
                  {user && user.highScores.breakout && (
                    <div className="border-t border-dark-300 pt-4">
                      <div className="text-lg font-bold text-yellow-400">
                        {user.highScores.breakout.toLocaleString()}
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
                    <span>←→</span>
                    <span>Move Paddle (A/D)</span>
                  </div>
                  <div>
                    <span>Pause (P/Esc)</span>
                  </div>
                </div>
              </div>

              {/* Game Info */}
              <div className="modern-card p-6">
                <h3 className="gaming-font text-lg font-bold text-white mb-4">Power-ups</h3>
                <div className="space-y-2 text-sm text-dark-400">
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">⬌</span>
                    <span>Expand Paddle</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-blue-400">●●●</span>
                    <span>Multi-ball</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-red-400">♥</span>
                    <span>Extra Life</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-yellow-400">🐌</span>
                    <span>Slow Ball</span>
                  </div>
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
                <div className="flex space-x-4">
                  <button
                    onTouchStart={() => handleTouchStart('left')}
                    onTouchEnd={handleTouchEnd}
                    className="icon-container h-16 flex-1 text-white flex items-center justify-center"
                    title="Move Left"
                  >
                    <span className="text-2xl">←</span>
                  </button>
                  <button
                    onTouchStart={() => handleTouchStart('right')}
                    onTouchEnd={handleTouchEnd}
                    className="icon-container h-16 flex-1 text-white flex items-center justify-center"
                    title="Move Right"
                  >
                    <span className="text-2xl">→</span>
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

export default BreakoutGame;