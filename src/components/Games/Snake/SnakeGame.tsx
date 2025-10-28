import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useSound } from '../../../context/SoundContext';
import { Link } from 'react-router-dom';

interface Position {
  x: number;
  y: number;
}

interface GameState {
  snake: Position[];
  food: Position;
  direction: string;
  isGameOver: boolean;
  isPaused: boolean;
  score: number;
  gameStarted: boolean;
}

const CANVAS_SIZE = 400;
const CELL_SIZE = 20;
const GRID_SIZE = CANVAS_SIZE / CELL_SIZE;
const INITIAL_SNAKE: Position[] = [{ x: 10, y: 10 }];
const INITIAL_FOOD: Position = { x: 15, y: 15 };

const SnakeGame: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const { playGameSound } = useSound();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  const [gameState, setGameState] = useState<GameState>({
    snake: INITIAL_SNAKE,
    food: INITIAL_FOOD,
    direction: '',
    isGameOver: false,
    isPaused: false,
    score: 0,
    gameStarted: false
  });

  const generateFood = useCallback((snake: Position[]): Position => {
    let newFood: Position;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    return newFood;
  }, []);

  const moveSnake = useCallback(() => {
    setGameState(prevState => {
      if (!prevState.gameStarted || prevState.isPaused || prevState.isGameOver || !prevState.direction) {
        return prevState;
      }

      const newSnake = [...prevState.snake];
      const head = { ...newSnake[0] };

      // Move head based on direction
      switch (prevState.direction) {
        case 'UP':
          head.y -= 1;
          break;
        case 'DOWN':
          head.y += 1;
          break;
        case 'LEFT':
          head.x -= 1;
          break;
        case 'RIGHT':
          head.x += 1;
          break;
        default:
          return prevState;
      }

      // Check wall collision
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        playGameSound('gameOver');
        return { ...prevState, isGameOver: true };
      }

      // Check self collision
      if (newSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        playGameSound('gameOver');
        return { ...prevState, isGameOver: true };
      }

      newSnake.unshift(head);

      // Check food collision
      if (head.x === prevState.food.x && head.y === prevState.food.y) {
        playGameSound('eat');
        const newFood = generateFood(newSnake);
        const newScore = prevState.score + 10;
        
        // Update high score if needed
        if (user && (!user.highScores.snake || newScore > user.highScores.snake)) {
          updateProfile({
            ...user,
            highScores: { ...user.highScores, snake: newScore },
            gamesPlayed: user.gamesPlayed + (prevState.score === 0 ? 1 : 0)
          });
        }

        return {
          ...prevState,
          snake: newSnake,
          food: newFood,
          score: newScore
        };
      } else {
        // Remove tail if no food eaten
        newSnake.pop();
        playGameSound('move');
      }

      return {
        ...prevState,
        snake: newSnake
      };
    });
  }, [generateFood, playGameSound, user, updateProfile]);

  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (!gameState.gameStarted) return;

    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        e.preventDefault();
        setGameState(prev => prev.direction !== 'DOWN' ? { ...prev, direction: 'UP' } : prev);
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        e.preventDefault();
        setGameState(prev => prev.direction !== 'UP' ? { ...prev, direction: 'DOWN' } : prev);
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        e.preventDefault();
        setGameState(prev => prev.direction !== 'RIGHT' ? { ...prev, direction: 'LEFT' } : prev);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        e.preventDefault();
        setGameState(prev => prev.direction !== 'LEFT' ? { ...prev, direction: 'RIGHT' } : prev);
        break;
      case ' ':
        e.preventDefault();
        setGameState(prev => ({ ...prev, isPaused: !prev.isPaused }));
        break;
    }
  }, [gameState.gameStarted]);

  const startGame = () => {
    setGameState({
      snake: INITIAL_SNAKE,
      food: INITIAL_FOOD,
      direction: '',
      isGameOver: false,
      isPaused: false,
      score: 0,
      gameStarted: true
    });
  };

  const resetGame = () => {
    setGameState({
      snake: INITIAL_SNAKE,
      food: INITIAL_FOOD,
      direction: '',
      isGameOver: false,
      isPaused: false,
      score: 0,
      gameStarted: false
    });
  };

  // Game loop
  useEffect(() => {
    if (gameState.gameStarted && !gameState.isPaused && !gameState.isGameOver) {
      gameLoopRef.current = setInterval(moveSnake, 150);
    } else if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
    }

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [gameState.gameStarted, gameState.isPaused, gameState.isGameOver, moveSnake]);

  // Keyboard event listeners
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleKeyPress]);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw grid
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
      ctx.stroke();
    }

    // Draw snake
    gameState.snake.forEach((segment, index) => {
      if (index === 0) {
        // Head
        const gradient = ctx.createLinearGradient(
          segment.x * CELL_SIZE,
          segment.y * CELL_SIZE,
          (segment.x + 1) * CELL_SIZE,
          (segment.y + 1) * CELL_SIZE
        );
        gradient.addColorStop(0, '#00f0ff');
        gradient.addColorStop(1, '#0080ff');
        ctx.fillStyle = gradient;
      } else {
        // Body
        const gradient = ctx.createLinearGradient(
          segment.x * CELL_SIZE,
          segment.y * CELL_SIZE,
          (segment.x + 1) * CELL_SIZE,
          (segment.y + 1) * CELL_SIZE
        );
        gradient.addColorStop(0, '#39ff14');
        gradient.addColorStop(1, '#20cc00');
        ctx.fillStyle = gradient;
      }

      ctx.fillRect(
        segment.x * CELL_SIZE + 1,
        segment.y * CELL_SIZE + 1,
        CELL_SIZE - 2,
        CELL_SIZE - 2
      );

      // Add glow effect
      ctx.shadowColor = index === 0 ? '#00f0ff' : '#39ff14';
      ctx.shadowBlur = 10;
      ctx.fillRect(
        segment.x * CELL_SIZE + 1,
        segment.y * CELL_SIZE + 1,
        CELL_SIZE - 2,
        CELL_SIZE - 2
      );
      ctx.shadowBlur = 0;
    });

    // Draw food
    const foodGradient = ctx.createRadialGradient(
      gameState.food.x * CELL_SIZE + CELL_SIZE / 2,
      gameState.food.y * CELL_SIZE + CELL_SIZE / 2,
      0,
      gameState.food.x * CELL_SIZE + CELL_SIZE / 2,
      gameState.food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE / 2
    );
    foodGradient.addColorStop(0, '#ff10f0');
    foodGradient.addColorStop(1, '#cc0080');
    ctx.fillStyle = foodGradient;
    ctx.fillRect(
      gameState.food.x * CELL_SIZE + 2,
      gameState.food.y * CELL_SIZE + 2,
      CELL_SIZE - 4,
      CELL_SIZE - 4
    );

    // Add food glow
    ctx.shadowColor = '#ff10f0';
    ctx.shadowBlur = 15;
    ctx.fillRect(
      gameState.food.x * CELL_SIZE + 2,
      gameState.food.y * CELL_SIZE + 2,
      CELL_SIZE - 4,
      CELL_SIZE - 4
    );
    ctx.shadowBlur = 0;
  }, [gameState]);

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/games" className="inline-flex items-center text-neon-blue hover:text-neon-purple transition-colors mb-4">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            Back to Games
          </Link>
          <h1 className="gaming-font text-4xl md:text-6xl font-bold mb-4">
            <span className="bg-gradient-to-r from-neon-green to-neon-blue bg-clip-text text-transparent">
              Snake Game
            </span>
          </h1>
          <p className="text-gray-300 text-lg">Navigate the snake to eat food and grow longer!</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Game Canvas */}
          <div className="lg:col-span-2">
            <div className="glass-effect rounded-xl p-6">
              <div className="relative mx-auto max-w-lg">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_SIZE}
                  height={CANVAS_SIZE}
                  className="border-2 border-gray-600 rounded-lg bg-game-dark"
                />
                
                {/* Game Overlays */}
                {!gameState.gameStarted && !gameState.isGameOver && (
                  <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center rounded-lg">
                    <div className="text-center">
                      <div className="text-6xl mb-4">🐍</div>
                      <h2 className="gaming-font text-2xl text-white mb-4">Ready to Play?</h2>
                      <button onClick={startGame} className="btn-primary py-3 px-6">
                        Start Game
                      </button>
                    </div>
                  </div>
                )}

                {gameState.isPaused && gameState.gameStarted && !gameState.isGameOver && (
                  <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center rounded-lg">
                    <div className="text-center">
                      <div className="text-6xl mb-4">⏸️</div>
                      <h2 className="gaming-font text-2xl text-white mb-4">Game Paused</h2>
                      <p className="text-gray-300">Press SPACE to continue</p>
                    </div>
                  </div>
                )}

                {gameState.isGameOver && (
                  <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center rounded-lg">
                    <div className="text-center">
                      <div className="text-6xl mb-4">💀</div>
                      <h2 className="gaming-font text-2xl text-white mb-2">Game Over!</h2>
                      <p className="text-neon-blue text-xl mb-4">Score: {gameState.score}</p>
                      {user && user.highScores.snake && (
                        <p className="text-gray-300 mb-4">Best: {user.highScores.snake}</p>
                      )}
                      <button onClick={resetGame} className="btn-primary py-3 px-6">
                        Play Again
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Game Info Sidebar */}
          <div className="space-y-6">
            {/* Score */}
            <div className="glass-effect rounded-xl p-6 text-center">
              <h3 className="gaming-font text-xl font-bold text-white mb-2">Score</h3>
              <div className="text-4xl font-bold text-neon-blue">{gameState.score}</div>
              {user && user.highScores.snake && (
                <div className="mt-2">
                  <div className="text-sm text-gray-400">Best Score</div>
                  <div className="text-xl font-bold text-neon-green">{user.highScores.snake}</div>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="glass-effect rounded-xl p-6">
              <h3 className="gaming-font text-xl font-bold text-white mb-4">Controls</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Move</span>
                  <div className="flex space-x-1">
                    <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">↑↓←→</kbd>
                    <span className="text-gray-500">or</span>
                    <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">WASD</kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Pause</span>
                  <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Space</kbd>
                </div>
              </div>
            </div>

            {/* Tips */}
            <div className="glass-effect rounded-xl p-6">
              <h3 className="gaming-font text-xl font-bold text-white mb-4">Tips</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li className="flex items-start">
                  <span className="text-neon-blue mr-2">•</span>
                  Eat the glowing food to grow longer
                </li>
                <li className="flex items-start">
                  <span className="text-neon-green mr-2">•</span>
                  Avoid hitting walls and your own tail
                </li>
                <li className="flex items-start">
                  <span className="text-neon-purple mr-2">•</span>
                  Each food gives you 10 points
                </li>
                <li className="flex items-start">
                  <span className="text-neon-pink mr-2">•</span>
                  Plan your moves ahead of time
                </li>
              </ul>
            </div>

            {/* Game Stats */}
            {gameState.gameStarted && (
              <div className="glass-effect rounded-xl p-6">
                <h3 className="gaming-font text-xl font-bold text-white mb-4">Stats</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Length</span>
                    <span className="text-neon-blue">{gameState.snake.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Food Eaten</span>
                    <span className="text-neon-green">{gameState.snake.length - 1}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SnakeGame;