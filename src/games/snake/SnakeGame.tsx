import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSound } from '../../context/SoundContext';
import { useAuth } from '../../context/AuthContext';
import { usePerformance } from '../../contexts/PerformanceContext';

// Game constants
const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_FOOD = { x: 15, y: 15 };
const INITIAL_DIRECTION = { x: 0, y: -1 };

interface Position {
  x: number;
  y: number;
}

interface GameState {
  snake: Position[];
  food: Position;
  direction: Position;
  gameOver: boolean;
  score: number;
  highScore: number;
}

const SnakeGame: React.FC = () => {
  const navigate = useNavigate();
  const { playGameSound } = useSound();
  const { user, updateProfile } = useAuth();
  const { settings, deviceInfo } = usePerformance();
  const gameLoopRef = useRef<number | null>(null);
  const lastUpdateRef = useRef<number>(0);

  // Performance-aware game speed
  const getGameSpeed = () => {
    if (deviceInfo.isLowEndDevice) return 150; // Slower for low-end devices
    if (settings.gameFrameRate === 30) return 120;
    return 100; // Default speed
  };

  const [gameState, setGameState] = useState<GameState>({
    snake: INITIAL_SNAKE,
    food: INITIAL_FOOD,
    direction: INITIAL_DIRECTION,
    gameOver: false,
    score: 0,
    highScore: user?.highScores?.snake || 0,
  });

  const [gameStarted, setGameStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Generate random food position
  const generateFood = useCallback((snake: Position[]): Position => {
    let food: Position;
    do {
      food = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (snake.some(segment => segment.x === food.x && segment.y === food.y));
    return food;
  }, []);

  // Move snake
  const moveSnake = useCallback(() => {
    setGameState(prevState => {
      if (prevState.gameOver || !gameStarted || isPaused) return prevState;

      const newSnake = [...prevState.snake];
      const head = { ...newSnake[0] };
      head.x += prevState.direction.x;
      head.y += prevState.direction.y;

      // Check wall collision
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        if (settings.enableSoundEffects) {
          playGameSound('gameOver');
        }
        return { ...prevState, gameOver: true };
      }

      // Check self collision
      if (newSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        if (settings.enableSoundEffects) {
          playGameSound('gameOver');
        }
        return { ...prevState, gameOver: true };
      }

      newSnake.unshift(head);

      // Check food collision
      if (head.x === prevState.food.x && head.y === prevState.food.y) {
        const newScore = prevState.score + 10;
        const newHighScore = Math.max(newScore, prevState.highScore);
        
        if (settings.enableSoundEffects) {
          playGameSound('eat');
        }

        // Update user stats if logged in
        if (user && newScore > prevState.highScore) {
          updateProfile({
            gamesPlayed: user.gamesPlayed + 1,
            highScores: { ...user.highScores, snake: newHighScore }
          });
        }

        return {
          ...prevState,
          snake: newSnake,
          food: generateFood(newSnake),
          score: newScore,
          highScore: newHighScore,
        };
      } else {
        newSnake.pop();
      }

      return {
        ...prevState,
        snake: newSnake,
      };
    });
  }, [gameStarted, isPaused, generateFood, user, updateProfile, settings.enableSoundEffects, playGameSound]);

  // Game loop with performance optimization
  const gameLoop = useCallback((timestamp: number) => {
    if (timestamp - lastUpdateRef.current >= getGameSpeed()) {
      moveSnake();
      lastUpdateRef.current = timestamp;
    }
    
    if (!gameState.gameOver && gameStarted && !isPaused) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    }
  }, [moveSnake, gameState.gameOver, gameStarted, isPaused, getGameSpeed]);

  // Handle keyboard input
  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (!gameStarted) return;

    const keyMap: { [key: string]: Position } = {
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      KeyW: { x: 0, y: -1 },
      KeyS: { x: 0, y: 1 },
      KeyA: { x: -1, y: 0 },
      KeyD: { x: 1, y: 0 },
    };

    const newDirection = keyMap[e.code];
    if (newDirection) {
      e.preventDefault();
      setGameState(prevState => {
        // Prevent reverse direction
        if (
          newDirection.x === -prevState.direction.x &&
          newDirection.y === -prevState.direction.y
        ) {
          return prevState;
        }
        return { ...prevState, direction: newDirection };
      });
    }

    // Pause/unpause with spacebar
    if (e.code === 'Space') {
      e.preventDefault();
      setIsPaused(prev => !prev);
    }
  }, [gameStarted]);

  // Start game
  const startGame = () => {
    setGameState({
      snake: INITIAL_SNAKE,
      food: INITIAL_FOOD,
      direction: INITIAL_DIRECTION,
      gameOver: false,
      score: 0,
      highScore: user?.highScores?.snake || 0,
    });
    setGameStarted(true);
    setIsPaused(false);
  };

  // Restart game
  const restartGame = () => {
    if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current);
    }
    startGame();
  };

  // Effects
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleKeyPress]);

  useEffect(() => {
    if (gameStarted && !gameState.gameOver && !isPaused) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameLoop, gameStarted, gameState.gameOver, isPaused]);

  // Performance-aware grid rendering
  const renderGrid = () => {
    const cells = [];
    const cellSize = deviceInfo.isLowEndDevice ? '16px' : '20px';
    
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isSnake = gameState.snake.some(segment => segment.x === x && segment.y === y);
        const isFood = gameState.food.x === x && gameState.food.y === y;
        const isHead = gameState.snake[0]?.x === x && gameState.snake[0]?.y === y;

        let cellClass = 'border border-gray-700';
        
        if (isHead) {
          cellClass = settings.enableComplexGradients 
            ? 'bg-gradient-to-r from-neon-green to-neon-blue border border-neon-green shadow-neon-sm'
            : 'bg-green-500 border border-green-400';
        } else if (isSnake) {
          cellClass = settings.enableComplexGradients 
            ? 'bg-gradient-to-r from-neon-blue to-neon-purple border border-neon-blue'
            : 'bg-blue-500 border border-blue-400';
        } else if (isFood) {
          cellClass = settings.enableComplexGradients 
            ? 'bg-gradient-to-r from-neon-pink to-neon-purple border border-neon-pink shadow-neon-sm animate-pulse'
            : 'bg-red-500 border border-red-400';
        }

        cells.push(
          <div
            key={`${x}-${y}`}
            className={`${cellClass} ${deviceInfo.isLowEndDevice ? 'w-4 h-4' : 'w-5 h-5'}`}
          />
        );
      }
    }
    return cells;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => navigate('/games')}
            className={settings.enableComplexGradients 
              ? "btn-primary px-6 py-2" 
              : "bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded transition-colors"
            }
          >
            ← Back to Games
          </button>
          <h1 className="gaming-font text-3xl md:text-4xl font-bold text-white text-center">
            {settings.enableComplexGradients ? (
              <span className="gradient-text">🐍 Snake Game</span>
            ) : (
              <span className="text-green-400">🐍 Snake Game</span>
            )}
          </h1>
          <div className="w-32"></div>
        </div>

        {/* Game Stats */}
        <div className="flex justify-center space-x-8 mb-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-white">{gameState.score}</div>
            <div className="text-gray-400 text-sm">Score</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-neon-blue">{gameState.highScore}</div>
            <div className="text-gray-400 text-sm">High Score</div>
          </div>
        </div>

        {/* Game Container */}
        <div className="flex flex-col items-center">
          <div 
            className={`snake-grid p-4 rounded-lg ${
              settings.enableGlassMorphism 
                ? 'glass-effect' 
                : 'bg-gray-800 border border-gray-600'
            } ${deviceInfo.isLowEndDevice ? 'max-w-sm' : 'max-w-md'}`}
          >
            {renderGrid()}
          </div>

          {/* Game Controls */}
          <div className="mt-6 text-center">
            {!gameStarted ? (
              <button
                onClick={startGame}
                className={settings.enableComplexGradients 
                  ? "btn-primary text-xl px-8 py-4" 
                  : "bg-green-600 hover:bg-green-700 text-white text-xl px-8 py-4 rounded transition-colors"
                }
              >
                🎮 Start Game
              </button>
            ) : gameState.gameOver ? (
              <div>
                <div className="text-2xl font-bold text-red-400 mb-4">Game Over!</div>
                <button
                  onClick={restartGame}
                  className={settings.enableComplexGradients 
                    ? "btn-primary text-xl px-8 py-4" 
                    : "bg-green-600 hover:bg-green-700 text-white text-xl px-8 py-4 rounded transition-colors"
                  }
                >
                  🔄 Play Again
                </button>
              </div>
            ) : isPaused ? (
              <div className="text-2xl font-bold text-yellow-400">⏸️ Paused</div>
            ) : null}
          </div>

          {/* Controls Instructions */}
          <div className="mt-6 text-center text-gray-400 text-sm">
            <div className="mb-2">Use arrow keys or WASD to move</div>
            <div>Press SPACE to pause/unpause</div>
            {deviceInfo.isLowEndDevice && (
              <div className="mt-2 text-yellow-400 text-xs">
                ⚡ Low-end device detected - optimized performance mode active
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SnakeGame;