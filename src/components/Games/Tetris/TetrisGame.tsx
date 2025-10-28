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
  FaCog,
  FaArrowLeft,
  FaArrowRight,
  FaArrowDown,
  FaSync
} from 'react-icons/fa';

// Tetris game configuration
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const CELL_SIZE = 28;

// Tetris pieces (Tetrominoes)
const TETRIS_PIECES = {
  I: {
    shape: [[1, 1, 1, 1]],
    color: '#00f0f0'
  },
  O: {
    shape: [
      [1, 1],
      [1, 1]
    ],
    color: '#f0f000'
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1]
    ],
    color: '#a000f0'
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0]
    ],
    color: '#00f000'
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1]
    ],
    color: '#f00000'
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1]
    ],
    color: '#0000f0'
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1]
    ],
    color: '#f0a000'
  }
};

interface TetrisPiece {
  type: keyof typeof TETRIS_PIECES;
  x: number;
  y: number;
  rotation: number;
}

interface GameState {
  board: number[][];
  currentPiece: TetrisPiece | null;
  nextPiece: keyof typeof TETRIS_PIECES;
  score: number;
  level: number;
  lines: number;
  isPlaying: boolean;
  isPaused: boolean;
  gameOver: boolean;
  dropTime: number;
}

const TetrisGame: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateHighScore } = useAuth();
  const { playClickSound, playSuccessSound, playErrorSound } = useSound();
  const { deviceInfo, isOptimizedMode } = usePerformance();
  const gameLoopRef = useRef<number | null>(null);
  const lastDropTimeRef = useRef<number>(0);
  
  const [showSettings, setShowSettings] = useState(false);
  const [gameState, setGameState] = useState<GameState>({
    board: Array(BOARD_HEIGHT).fill(null).map(() => Array(BOARD_WIDTH).fill(0)),
    currentPiece: null,
    nextPiece: getRandomPieceType(),
    score: 0,
    level: 1,
    lines: 0,
    isPlaying: false,
    isPaused: false,
    gameOver: false,
    dropTime: 1000
  });

  // Get random piece type
  function getRandomPieceType(): keyof typeof TETRIS_PIECES {
    const pieces = Object.keys(TETRIS_PIECES) as Array<keyof typeof TETRIS_PIECES>;
    return pieces[Math.floor(Math.random() * pieces.length)];
  }

  // Create new piece
  const createNewPiece = useCallback((type: keyof typeof TETRIS_PIECES): TetrisPiece => {
    return {
      type,
      x: Math.floor(BOARD_WIDTH / 2) - 1,
      y: 0,
      rotation: 0
    };
  }, []);

  // Get rotated shape
  const getRotatedShape = useCallback((piece: TetrisPiece) => {
    const shape = TETRIS_PIECES[piece.type].shape;
    let rotatedShape = shape;
    
    for (let i = 0; i < piece.rotation % 4; i++) {
      rotatedShape = rotatedShape[0].map((_, index) =>
        rotatedShape.map(row => row[index]).reverse()
      );
    }
    
    return rotatedShape;
  }, []);

  // Check collision
  const checkCollision = useCallback((piece: TetrisPiece, newBoard?: number[][]) => {
    const board = newBoard || gameState.board;
    const shape = getRotatedShape(piece);
    
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (shape[y][x]) {
          const newX = piece.x + x;
          const newY = piece.y + y;
          
          if (
            newX < 0 ||
            newX >= BOARD_WIDTH ||
            newY >= BOARD_HEIGHT ||
            (newY >= 0 && board[newY][newX])
          ) {
            return true;
          }
        }
      }
    }
    
    return false;
  }, [gameState.board, getRotatedShape]);

  // Place piece on board
  const placePieceOnBoard = useCallback((piece: TetrisPiece) => {
    const newBoard = gameState.board.map(row => [...row]);
    const shape = getRotatedShape(piece);
    
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (shape[y][x]) {
          const boardY = piece.y + y;
          const boardX = piece.x + x;
          if (boardY >= 0) {
            newBoard[boardY][boardX] = 1;
          }
        }
      }
    }
    
    return newBoard;
  }, [gameState.board, getRotatedShape]);

  // Clear completed lines
  const clearLines = useCallback((board: number[][]) => {
    const newBoard = [];
    let linesCleared = 0;
    
    for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
      if (board[y].every(cell => cell === 1)) {
        linesCleared++;
      } else {
        newBoard.unshift(board[y]);
      }
    }
    
    // Add empty lines at the top
    while (newBoard.length < BOARD_HEIGHT) {
      newBoard.unshift(Array(BOARD_WIDTH).fill(0));
    }
    
    return { board: newBoard, linesCleared };
  }, []);

  // Calculate score
  const calculateScore = useCallback((linesCleared: number, level: number) => {
    const linePoints = [0, 40, 100, 300, 1200];
    return linePoints[linesCleared] * (level + 1);
  }, []);

  // Move piece
  const movePiece = useCallback((deltaX: number, deltaY: number) => {
    if (!gameState.currentPiece || !gameState.isPlaying || gameState.isPaused) return;
    
    const newPiece = {
      ...gameState.currentPiece,
      x: gameState.currentPiece.x + deltaX,
      y: gameState.currentPiece.y + deltaY
    };
    
    if (!checkCollision(newPiece)) {
      setGameState(prev => ({
        ...prev,
        currentPiece: newPiece
      }));
      playClickSound();
    }
  }, [gameState.currentPiece, gameState.isPlaying, gameState.isPaused, checkCollision, playClickSound]);

  // Rotate piece
  const rotatePiece = useCallback(() => {
    if (!gameState.currentPiece || !gameState.isPlaying || gameState.isPaused) return;
    
    const newPiece = {
      ...gameState.currentPiece,
      rotation: gameState.currentPiece.rotation + 1
    };
    
    if (!checkCollision(newPiece)) {
      setGameState(prev => ({
        ...prev,
        currentPiece: newPiece
      }));
      playClickSound();
    }
  }, [gameState.currentPiece, gameState.isPlaying, gameState.isPaused, checkCollision, playClickSound]);

  // Drop piece (hard drop)
  const dropPiece = useCallback(() => {
    if (!gameState.currentPiece || !gameState.isPlaying || gameState.isPaused) return;
    
    let newY = gameState.currentPiece.y;
    while (!checkCollision({ ...gameState.currentPiece, y: newY + 1 })) {
      newY++;
    }
    
    setGameState(prev => ({
      ...prev,
      currentPiece: { ...prev.currentPiece!, y: newY }
    }));
    playClickSound();
  }, [gameState.currentPiece, gameState.isPlaying, gameState.isPaused, checkCollision, playClickSound]);

  // Game loop
  const gameLoop = useCallback((timestamp: number) => {
    if (!gameState.isPlaying || gameState.isPaused || gameState.gameOver) {
      return;
    }

    if (timestamp - lastDropTimeRef.current > gameState.dropTime) {
      if (gameState.currentPiece) {
        const newPiece = {
          ...gameState.currentPiece,
          y: gameState.currentPiece.y + 1
        };
        
        if (checkCollision(newPiece)) {
          // Place piece and spawn new one
          const newBoard = placePieceOnBoard(gameState.currentPiece);
          const { board: clearedBoard, linesCleared } = clearLines(newBoard);
          
          if (linesCleared > 0) {
            playSuccessSound();
          }
          
          const newLines = gameState.lines + linesCleared;
          const newLevel = Math.floor(newLines / 10) + 1;
          const newScore = gameState.score + calculateScore(linesCleared, gameState.level);
          const newDropTime = Math.max(50, 1000 - (newLevel - 1) * 50);
          
          const nextPiece = createNewPiece(gameState.nextPiece);
          
          if (checkCollision(nextPiece, clearedBoard)) {
            // Game over
            setGameState(prev => ({
              ...prev,
              gameOver: true,
              isPlaying: false
            }));
            playErrorSound();
            
            if (user && newScore > (user.highScores.tetris || 0)) {
              updateHighScore('tetris', newScore);
            }
          } else {
            setGameState(prev => ({
              ...prev,
              board: clearedBoard,
              currentPiece: nextPiece,
              nextPiece: getRandomPieceType(),
              score: newScore,
              level: newLevel,
              lines: newLines,
              dropTime: newDropTime
            }));
          }
        } else {
          setGameState(prev => ({
            ...prev,
            currentPiece: newPiece
          }));
        }
      } else {
        // Spawn first piece
        const newPiece = createNewPiece(gameState.nextPiece);
        setGameState(prev => ({
          ...prev,
          currentPiece: newPiece,
          nextPiece: getRandomPieceType()
        }));
      }
      
      lastDropTimeRef.current = timestamp;
    }
    
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [
    gameState.isPlaying,
    gameState.isPaused,
    gameState.gameOver,
    gameState.currentPiece,
    gameState.dropTime,
    gameState.lines,
    gameState.level,
    gameState.score,
    gameState.nextPiece,
    checkCollision,
    placePieceOnBoard,
    clearLines,
    calculateScore,
    createNewPiece,
    playSuccessSound,
    playErrorSound,
    user,
    updateHighScore
  ]);

  // Start game
  const startGame = useCallback(() => {
    const initialBoard = Array(BOARD_HEIGHT).fill(null).map(() => Array(BOARD_WIDTH).fill(0));
    const firstPieceType = getRandomPieceType();
    
    setGameState({
      board: initialBoard,
      currentPiece: createNewPiece(firstPieceType),
      nextPiece: getRandomPieceType(),
      score: 0,
      level: 1,
      lines: 0,
      isPlaying: true,
      isPaused: false,
      gameOver: false,
      dropTime: 1000
    });
    
    playClickSound();
  }, [createNewPiece, playClickSound]);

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
    
    setGameState({
      board: Array(BOARD_HEIGHT).fill(null).map(() => Array(BOARD_WIDTH).fill(0)),
      currentPiece: null,
      nextPiece: getRandomPieceType(),
      score: 0,
      level: 1,
      lines: 0,
      isPlaying: false,
      isPaused: false,
      gameOver: false,
      dropTime: 1000
    });
    
    playClickSound();
  }, [playClickSound]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!gameState.isPlaying || gameState.isPaused) return;
      
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          movePiece(-1, 0);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          movePiece(1, 0);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          movePiece(0, 1);
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
        case ' ':
          e.preventDefault();
          rotatePiece();
          break;
        case 'Enter':
          e.preventDefault();
          dropPiece();
          break;
        case 'p':
        case 'P':
        case 'Escape':
          e.preventDefault();
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [movePiece, rotatePiece, dropPiece, togglePause, gameState.isPlaying, gameState.isPaused]);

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

  // Render game board
  const renderBoard = () => {
    const displayBoard = gameState.board.map(row => [...row]);
    
    // Add current piece to display board
    if (gameState.currentPiece) {
      const shape = getRotatedShape(gameState.currentPiece);
      for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
          if (shape[y][x]) {
            const boardY = gameState.currentPiece.y + y;
            const boardX = gameState.currentPiece.x + x;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
              displayBoard[boardY][boardX] = 2; // 2 for current piece
            }
          }
        }
      }
    }
    
    return (
      <div 
        className="tetris-board border-4 border-primary-500 rounded-lg relative"
        style={{
          width: BOARD_WIDTH * CELL_SIZE,
          height: BOARD_HEIGHT * CELL_SIZE,
          backgroundColor: '#1a1a2e'
        }}
      >
        {displayBoard.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`absolute border border-dark-300/20 transition-all duration-75 ${
                cell === 1 ? 'bg-primary-500 shadow-glow' : 
                cell === 2 ? `bg-accent-400 shadow-glow animate-pulse` : 
                'bg-dark-100/10'
              }`}
              style={{
                left: colIndex * CELL_SIZE,
                top: rowIndex * CELL_SIZE,
                width: CELL_SIZE,
                height: CELL_SIZE
              }}
            />
          ))
        )}
        
        {/* Game over overlay */}
        {gameState.gameOver && (
          <div className="absolute inset-0 bg-dark-100/90 backdrop-blur-sm flex items-center justify-center rounded-lg">
            <div className="text-center">
              <div className="text-6xl mb-4">💀</div>
              <h3 className="gaming-font text-2xl font-bold text-white mb-2">Game Over!</h3>
              <p className="text-dark-400 mb-4">Final Score: {gameState.score.toLocaleString()}</p>
              <button
                onClick={resetGame}
                className="btn-primary flex items-center space-x-2"
              >
                <FaRedo />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        )}
        
        {/* Pause overlay */}
        {gameState.isPaused && !gameState.gameOver && (
          <div className="absolute inset-0 bg-dark-100/50 backdrop-blur-sm flex items-center justify-center rounded-lg">
            <div className="text-center">
              <div className="text-6xl mb-4">⏸️</div>
              <h3 className="gaming-font text-2xl font-bold text-white">Paused</h3>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Render next piece
  const renderNextPiece = () => {
    const shape = TETRIS_PIECES[gameState.nextPiece].shape;
    const color = TETRIS_PIECES[gameState.nextPiece].color;
    
    return (
      <div className="flex justify-center">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${shape[0].length}, 1fr)` }}>
          {shape.map((row, rowIndex) =>
            row.map((cell, colIndex) => (
              <div
                key={`${rowIndex}-${colIndex}`}
                className={`w-6 h-6 border border-dark-300/20 rounded ${
                  cell ? 'shadow-glow' : 'bg-dark-100/10'
                }`}
                style={{
                  backgroundColor: cell ? color : 'transparent'
                }}
              />
            ))
          )}
        </div>
      </div>
    );
  };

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
            <span className="text-gradient">Tetris</span>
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
                <div className="space-y-3">
                  <div>
                    <div className="text-2xl font-bold text-primary-400">
                      {gameState.score.toLocaleString()}
                    </div>
                    <div className="text-sm text-dark-400">Current Score</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-accent-400">{gameState.level}</div>
                    <div className="text-sm text-dark-400">Level</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-success-400">{gameState.lines}</div>
                    <div className="text-sm text-dark-400">Lines Cleared</div>
                  </div>
                  {user && user.highScores.tetris && (
                    <div>
                      <div className="text-lg font-bold text-yellow-400">
                        {user.highScores.tetris.toLocaleString()}
                      </div>
                      <div className="text-sm text-dark-400">Best Score</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Next Piece */}
              <div className="modern-card p-6">
                <h3 className="gaming-font text-lg font-bold text-white mb-4">Next Piece</h3>
                {renderNextPiece()}
              </div>

              {/* Controls */}
              <div className="modern-card p-6">
                <h3 className="gaming-font text-lg font-bold text-white mb-4">Controls</h3>
                <div className="space-y-2 text-sm text-dark-400">
                  <div className="flex items-center space-x-2">
                    <FaArrowLeft />
                    <span>Move Left (A)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FaArrowRight />
                    <span>Move Right (D)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FaArrowDown />
                    <span>Soft Drop (S)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FaSync />
                    <span>Rotate (W/Space)</span>
                  </div>
                  <div>
                    <span>Hard Drop (Enter)</span>
                  </div>
                  <div>
                    <span>Pause (P/Esc)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Game Board */}
          <div className="lg:col-span-2 flex justify-center items-start">
            <div className="text-center">
              {renderBoard()}
              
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

          {/* Mobile Touch Controls (for touch devices) */}
          {deviceInfo.isLowEndDevice && (
            <div className="lg:col-span-1">
              <div className="modern-card p-6">
                <h3 className="gaming-font text-lg font-bold text-white mb-4">Touch Controls</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div></div>
                  <button
                    onTouchStart={() => rotatePiece()}
                    className="icon-container-success h-12 w-12 text-white"
                    title="Rotate piece"
                  >
                    <FaSync />
                  </button>
                  <div></div>
                  
                  <button
                    onTouchStart={() => movePiece(-1, 0)}
                    className="icon-container h-12 w-12 text-white"
                    title="Move left"
                  >
                    <FaArrowLeft />
                  </button>
                  <button
                    onTouchStart={() => movePiece(0, 1)}
                    className="icon-container h-12 w-12 text-white"
                    title="Move down"
                  >
                    <FaArrowDown />
                  </button>
                  <button
                    onTouchStart={() => movePiece(1, 0)}
                    className="icon-container h-12 w-12 text-white"
                    title="Move right"
                  >
                    <FaArrowRight />
                  </button>
                  
                  <div></div>
                  <button
                    onTouchStart={() => dropPiece()}
                    className="icon-container-accent h-12 w-12 text-white text-xs"
                  >
                    DROP
                  </button>
                  <div></div>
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
            difficulty: 'normal',
            speed: 5,
            theme: 'modern',
            controls: 'arrows',
            showGrid: true,
            enableParticles: true,
            autoSave: true
          }}
        />
      )}
    </div>
  );
};

export default TetrisGame;