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

// Space Invaders game configuration
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 30;
const PLAYER_SPEED = 6;
const BULLET_WIDTH = 4;
const BULLET_HEIGHT = 10;
const BULLET_SPEED = 8;
const ALIEN_WIDTH = 30;
const ALIEN_HEIGHT = 24;
const ALIEN_ROWS = 5;
const ALIEN_COLS = 10;
const ALIEN_SPEED = 1;
const ALIEN_DROP_SPEED = 20;
const BARRIER_WIDTH = 60;
const BARRIER_HEIGHT = 40;

interface Bullet {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  isPlayerBullet: boolean;
}

interface Alien {
  x: number;
  y: number;
  width: number;
  height: number;
  alive: boolean;
  type: number; // 0, 1, 2 for different alien types
  points: number;
}

interface Barrier {
  x: number;
  y: number;
  width: number;
  height: number;
  blocks: boolean[][]; // 2D array for destructible blocks
}

interface PowerUp {
  x: number;
  y: number;
  type: 'rapidFire' | 'shield' | 'doublePoints' | 'multiShot';
  color: string;
  icon: string;
  active: boolean;
}

interface GameState {
  playerX: number;
  playerY: number;
  bullets: Bullet[];
  aliens: Alien[];
  barriers: Barrier[];
  powerUps: PowerUp[];
  score: number;
  lives: number;
  wave: number;
  isPlaying: boolean;
  isPaused: boolean;
  gameOver: boolean;
  alienDirection: number; // 1 for right, -1 for left
  alienMoveTimer: number;
  lastShotTime: number;
  rapidFire: boolean;
  rapidFireTimer: number;
  shield: boolean;
  shieldTimer: number;
  doublePoints: boolean;
  doublePointsTimer: number;
  multiShot: boolean;
  multiShotTimer: number;
}

const SpaceInvadersGame: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateHighScore } = useAuth();
  const { playClickSound, playSuccessSound, playErrorSound } = useSound();
  const { deviceInfo, isOptimizedMode } = usePerformance();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number | undefined>(undefined);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  
  const [showSettings, setShowSettings] = useState(false);

  // Initialize aliens formation
  const initializeAliens = useCallback((wave: number = 1): Alien[] => {
    const aliens: Alien[] = [];
    const startX = 100;
    const startY = 80;
    const spacingX = 50;
    const spacingY = 40;
    
    for (let row = 0; row < ALIEN_ROWS; row++) {
      for (let col = 0; col < ALIEN_COLS; col++) {
        const alienType = row < 1 ? 2 : row < 3 ? 1 : 0; // Top row = type 2, middle = type 1, bottom = type 0
        const points = (alienType + 1) * 10 * wave;
        
        aliens.push({
          x: startX + col * spacingX,
          y: startY + row * spacingY,
          width: ALIEN_WIDTH,
          height: ALIEN_HEIGHT,
          alive: true,
          type: alienType,
          points: points
        });
      }
    }
    
    return aliens;
  }, []);

  // Initialize barriers
  const initializeBarriers = useCallback((): Barrier[] => {
    const barriers: Barrier[] = [];
    const barrierCount = 4;
    const spacing = CANVAS_WIDTH / (barrierCount + 1);
    
    for (let i = 0; i < barrierCount; i++) {
      const blocks: boolean[][] = [];
      // Create a simple barrier shape
      for (let row = 0; row < 8; row++) {
        blocks[row] = [];
        for (let col = 0; col < 12; col++) {
          // Create a dome-like shape
          const centerCol = 6;
          const distance = Math.abs(col - centerCol);
          const shouldHaveBlock = row < 6 && (
            (row === 0 && distance <= 4) ||
            (row === 1 && distance <= 5) ||
            (row >= 2 && row <= 4 && distance <= 5) ||
            (row === 5 && distance <= 4 && distance >= 1)
          );
          blocks[row][col] = shouldHaveBlock;
        }
      }
      
      barriers.push({
        x: spacing * (i + 1) - BARRIER_WIDTH / 2,
        y: CANVAS_HEIGHT - 200,
        width: BARRIER_WIDTH,
        height: BARRIER_HEIGHT,
        blocks: blocks
      });
    }
    
    return barriers;
  }, []);

  const [gameState, setGameState] = useState<GameState>({
    playerX: CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2,
    playerY: CANVAS_HEIGHT - 60,
    bullets: [],
    aliens: initializeAliens(1),
    barriers: initializeBarriers(),
    powerUps: [],
    score: 0,
    lives: 3,
    wave: 1,
    isPlaying: false,
    isPaused: false,
    gameOver: false,
    alienDirection: 1,
    alienMoveTimer: 0,
    lastShotTime: 0,
    rapidFire: false,
    rapidFireTimer: 0,
    shield: false,
    shieldTimer: 0,
    doublePoints: false,
    doublePointsTimer: 0,
    multiShot: false,
    multiShotTimer: 0
  });

  // Shoot bullet
  const shootBullet = useCallback((x: number, y: number, isPlayerBullet: boolean, speed: number = BULLET_SPEED) => {
    return {
      x: x + (isPlayerBullet ? PLAYER_WIDTH / 2 : ALIEN_WIDTH / 2) - BULLET_WIDTH / 2,
      y: y + (isPlayerBullet ? 0 : ALIEN_HEIGHT),
      width: BULLET_WIDTH,
      height: BULLET_HEIGHT,
      speed: isPlayerBullet ? -speed : speed,
      isPlayerBullet: isPlayerBullet
    };
  }, []);

  // Check collision between two rectangles
  const checkCollision = useCallback((rect1: any, rect2: any) => {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
  }, []);

  // Damage barrier
  const damageBarrier = useCallback((barrier: Barrier, bullet: Bullet) => {
    const relativeX = Math.floor((bullet.x - barrier.x) / (barrier.width / 12));
    const relativeY = Math.floor((bullet.y - barrier.y) / (barrier.height / 8));
    
    // Damage a small area around the impact
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const blockY = relativeY + dy;
        const blockX = relativeX + dx;
        
        if (blockY >= 0 && blockY < 8 && blockX >= 0 && blockX < 12) {
          barrier.blocks[blockY][blockX] = false;
        }
      }
    }
  }, []);

  // Spawn power-up
  const spawnPowerUp = useCallback((x: number, y: number): PowerUp => {
    const powerUpTypes: PowerUp['type'][] = ['rapidFire', 'shield', 'doublePoints', 'multiShot'];
    const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
    const colors = {
      rapidFire: '#ef4444',
      shield: '#3b82f6',
      doublePoints: '#eab308',
      multiShot: '#22c55e'
    };
    const icons = {
      rapidFire: '⚡',
      shield: '🛡️',
      doublePoints: '💰',
      multiShot: '🔥'
    };
    
    return {
      x,
      y,
      type,
      color: colors[type],
      icon: icons[type],
      active: true
    };
  }, []);

  // Apply power-up
  const applyPowerUp = useCallback((powerUp: PowerUp, currentState: GameState) => {
    playSuccessSound();
    
    const duration = 10000; // 10 seconds
    
    switch (powerUp.type) {
      case 'rapidFire':
        return { rapidFire: true, rapidFireTimer: duration };
      case 'shield':
        return { shield: true, shieldTimer: duration };
      case 'doublePoints':
        return { doublePoints: true, doublePointsTimer: duration };
      case 'multiShot':
        return { multiShot: true, multiShotTimer: duration };
      default:
        return {};
    }
  }, [playSuccessSound]);

  // Main game update function
  const updateGame = useCallback((state: GameState) => {
    if (!state.isPlaying || state.isPaused || state.gameOver) return state;
    
    let newState = { ...state };
    const currentTime = Date.now();
    
    // Update power-up timers
    if (newState.rapidFire && newState.rapidFireTimer > 0) {
      newState.rapidFireTimer -= 16; // ~60fps
      if (newState.rapidFireTimer <= 0) {
        newState.rapidFire = false;
      }
    }
    
    if (newState.shield && newState.shieldTimer > 0) {
      newState.shieldTimer -= 16;
      if (newState.shieldTimer <= 0) {
        newState.shield = false;
      }
    }
    
    if (newState.doublePoints && newState.doublePointsTimer > 0) {
      newState.doublePointsTimer -= 16;
      if (newState.doublePointsTimer <= 0) {
        newState.doublePoints = false;
      }
    }
    
    if (newState.multiShot && newState.multiShotTimer > 0) {
      newState.multiShotTimer -= 16;
      if (newState.multiShotTimer <= 0) {
        newState.multiShot = false;
      }
    }
    
    // Update player movement
    if (keysRef.current['ArrowLeft'] || keysRef.current['a'] || keysRef.current['A']) {
      newState.playerX = Math.max(0, newState.playerX - PLAYER_SPEED);
    }
    if (keysRef.current['ArrowRight'] || keysRef.current['d'] || keysRef.current['D']) {
      newState.playerX = Math.min(CANVAS_WIDTH - PLAYER_WIDTH, newState.playerX + PLAYER_SPEED);
    }
    
    // Player shooting
    const shootDelay = newState.rapidFire ? 100 : 250;
    if ((keysRef.current[' '] || keysRef.current['ArrowUp']) && 
        currentTime - newState.lastShotTime > shootDelay) {
      
      if (newState.multiShot) {
        // Multi-shot: 3 bullets spread
        newState.bullets.push(
          shootBullet(newState.playerX - 10, newState.playerY, true),
          shootBullet(newState.playerX, newState.playerY, true),
          shootBullet(newState.playerX + 10, newState.playerY, true)
        );
      } else {
        newState.bullets.push(shootBullet(newState.playerX, newState.playerY, true));
      }
      
      newState.lastShotTime = currentTime;
      playClickSound();
    }
    
    // Update bullets
    newState.bullets = newState.bullets.map(bullet => ({
      ...bullet,
      y: bullet.y + bullet.speed
    })).filter(bullet => bullet.y > -bullet.height && bullet.y < CANVAS_HEIGHT + bullet.height);
    
    // Move aliens
    newState.alienMoveTimer++;
    if (newState.alienMoveTimer >= 60 - newState.wave * 5) { // Faster movement each wave
      newState.alienMoveTimer = 0;
      
      const aliveAliens = newState.aliens.filter(alien => alien.alive);
      let shouldDrop = false;
      
      // Check if aliens hit the edge
      if (newState.alienDirection === 1) {
        const rightmostAlien = Math.max(...aliveAliens.map(alien => alien.x + alien.width));
        if (rightmostAlien >= CANVAS_WIDTH - 10) {
          shouldDrop = true;
          newState.alienDirection = -1;
        }
      } else {
        const leftmostAlien = Math.min(...aliveAliens.map(alien => alien.x));
        if (leftmostAlien <= 10) {
          shouldDrop = true;
          newState.alienDirection = 1;
        }
      }
      
      // Move aliens
      newState.aliens = newState.aliens.map(alien => ({
        ...alien,
        x: alien.x + (shouldDrop ? 0 : newState.alienDirection * ALIEN_SPEED * 2),
        y: alien.y + (shouldDrop ? ALIEN_DROP_SPEED : 0)
      }));
    }
    
    // Alien shooting
    if (Math.random() < 0.002 + newState.wave * 0.001) {
      const aliveAliens = newState.aliens.filter(alien => alien.alive);
      if (aliveAliens.length > 0) {
        const shooter = aliveAliens[Math.floor(Math.random() * aliveAliens.length)];
        newState.bullets.push(shootBullet(shooter.x, shooter.y, false));
      }
    }
    
    // Update power-ups
    newState.powerUps = newState.powerUps.map(powerUp => ({
      ...powerUp,
      y: powerUp.y + 2
    })).filter(powerUp => {
      // Check collision with player
      if (checkCollision(powerUp, { x: newState.playerX, y: newState.playerY, width: PLAYER_WIDTH, height: PLAYER_HEIGHT })) {
        const powerUpEffect = applyPowerUp(powerUp, newState);
        Object.assign(newState, powerUpEffect);
        return false;
      }
      return powerUp.y < CANVAS_HEIGHT;
    });
    
    // Bullet collisions
    const bulletsToRemove: number[] = [];
    const aliensHit: number[] = [];
    
    newState.bullets.forEach((bullet, bulletIndex) => {
      // Bullet vs Aliens
      if (bullet.isPlayerBullet) {
        newState.aliens.forEach((alien, alienIndex) => {
          if (alien.alive && checkCollision(bullet, alien)) {
            alien.alive = false;
            aliensHit.push(alienIndex);
            bulletsToRemove.push(bulletIndex);
            
            const points = alien.points * (newState.doublePoints ? 2 : 1);
            newState.score += points;
            
            // Chance to spawn power-up
            if (Math.random() < 0.1) {
              newState.powerUps.push(spawnPowerUp(alien.x, alien.y));
            }
            
            playSuccessSound();
          }
        });
      }
      
      // Bullet vs Player (alien bullets)
      if (!bullet.isPlayerBullet && !newState.shield) {
        if (checkCollision(bullet, { x: newState.playerX, y: newState.playerY, width: PLAYER_WIDTH, height: PLAYER_HEIGHT })) {
          bulletsToRemove.push(bulletIndex);
          newState.lives--;
          playErrorSound();
          
          if (newState.lives <= 0) {
            newState.gameOver = true;
            newState.isPlaying = false;
            
            // Update high score
            if (user && newState.score > (user.highScores.spaceInvaders || 0)) {
              updateHighScore('spaceInvaders', newState.score);
            }
          }
        }
      }
      
      // Bullet vs Barriers
      newState.barriers.forEach(barrier => {
        const barrierRect = { x: barrier.x, y: barrier.y, width: barrier.width, height: barrier.height };
        if (checkCollision(bullet, barrierRect)) {
          // Check specific blocks
          const relativeX = Math.floor((bullet.x - barrier.x) / (barrier.width / 12));
          const relativeY = Math.floor((bullet.y - barrier.y) / (barrier.height / 8));
          
          if (relativeY >= 0 && relativeY < 8 && relativeX >= 0 && relativeX < 12) {
            if (barrier.blocks[relativeY][relativeX]) {
              damageBarrier(barrier, bullet);
              bulletsToRemove.push(bulletIndex);
            }
          }
        }
      });
    });
    
    // Remove hit bullets
    newState.bullets = newState.bullets.filter((_, index) => !bulletsToRemove.includes(index));
    
    // Check if all aliens destroyed
    const aliveAliens = newState.aliens.filter(alien => alien.alive);
    if (aliveAliens.length === 0) {
      newState.wave++;
      newState.aliens = initializeAliens(newState.wave);
      newState.barriers = initializeBarriers(); // Reset barriers
      playSuccessSound();
    }
    
    // Check if aliens reached player
    const lowestAlien = Math.max(...newState.aliens.filter(alien => alien.alive).map(alien => alien.y + alien.height));
    if (lowestAlien >= newState.playerY) {
      newState.lives = 0;
      newState.gameOver = true;
      newState.isPlaying = false;
      playErrorSound();
    }
    
    return newState;
  }, [shootBullet, checkCollision, damageBarrier, spawnPowerUp, applyPowerUp, initializeAliens, initializeBarriers, playClickSound, playSuccessSound, playErrorSound, user, updateHighScore]);

  // Game loop
  const gameLoop = useCallback(() => {
    setGameState(prevState => updateGame(prevState));
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [updateGame]);

  // Start game
  const startGame = useCallback(() => {
    setGameState({
      playerX: CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2,
      playerY: CANVAS_HEIGHT - 60,
      bullets: [],
      aliens: initializeAliens(1),
      barriers: initializeBarriers(),
      powerUps: [],
      score: 0,
      lives: 3,
      wave: 1,
      isPlaying: true,
      isPaused: false,
      gameOver: false,
      alienDirection: 1,
      alienMoveTimer: 0,
      lastShotTime: 0,
      rapidFire: false,
      rapidFireTimer: 0,
      shield: false,
      shieldTimer: 0,
      doublePoints: false,
      doublePointsTimer: 0,
      multiShot: false,
      multiShotTimer: 0
    });
    playClickSound();
  }, [initializeAliens, initializeBarriers, playClickSound]);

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
      playerX: CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2,
      playerY: CANVAS_HEIGHT - 60,
      bullets: [],
      aliens: initializeAliens(1),
      barriers: initializeBarriers(),
      powerUps: [],
      score: 0,
      lives: 3,
      wave: 1,
      isPlaying: false,
      isPaused: false,
      gameOver: false,
      alienDirection: 1,
      alienMoveTimer: 0,
      lastShotTime: 0,
      rapidFire: false,
      rapidFireTimer: 0,
      shield: false,
      shieldTimer: 0,
      doublePoints: false,
      doublePointsTimer: 0,
      multiShot: false,
      multiShotTimer: 0
    });
    
    playClickSound();
  }, [initializeAliens, initializeBarriers, playClickSound]);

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
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Draw stars background
    for (let i = 0; i < 50; i++) {
      const x = (i * 137.5) % CANVAS_WIDTH;
      const y = (i * 147.3) % CANVAS_HEIGHT;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 1, 1);
    }
    
    // Draw player
    ctx.fillStyle = gameState.shield ? '#3b82f6' : '#22c55e';
    ctx.fillRect(gameState.playerX, gameState.playerY, PLAYER_WIDTH, PLAYER_HEIGHT);
    
    // Draw player ship details
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gameState.playerX + 18, gameState.playerY - 5, 4, 8);
    
    // Draw aliens
    gameState.aliens.forEach(alien => {
      if (alien.alive) {
        const colors = ['#ef4444', '#f97316', '#eab308'];
        ctx.fillStyle = colors[alien.type];
        ctx.fillRect(alien.x, alien.y, alien.width, alien.height);
        
        // Draw alien details
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(alien.x + 8, alien.y + 6, 4, 4);
        ctx.fillRect(alien.x + 18, alien.y + 6, 4, 4);
      }
    });
    
    // Draw bullets
    gameState.bullets.forEach(bullet => {
      ctx.fillStyle = bullet.isPlayerBullet ? '#00ff00' : '#ff0000';
      ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
    });
    
    // Draw barriers
    gameState.barriers.forEach(barrier => {
      ctx.fillStyle = '#00ff00';
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 12; col++) {
          if (barrier.blocks[row][col]) {
            const blockWidth = barrier.width / 12;
            const blockHeight = barrier.height / 8;
            ctx.fillRect(
              barrier.x + col * blockWidth,
              barrier.y + row * blockHeight,
              blockWidth,
              blockHeight
            );
          }
        }
      }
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
    
    // Draw power-up status
    let statusY = 20;
    if (gameState.rapidFire) {
      ctx.fillStyle = '#ef4444';
      ctx.font = '14px Inter';
      ctx.textAlign = 'left';
      ctx.fillText(`⚡ Rapid Fire: ${Math.ceil(gameState.rapidFireTimer / 1000)}s`, 10, statusY);
      statusY += 20;
    }
    if (gameState.shield) {
      ctx.fillStyle = '#3b82f6';
      ctx.fillText(`🛡️ Shield: ${Math.ceil(gameState.shieldTimer / 1000)}s`, 10, statusY);
      statusY += 20;
    }
    if (gameState.doublePoints) {
      ctx.fillStyle = '#eab308';
      ctx.fillText(`💰 Double Points: ${Math.ceil(gameState.doublePointsTimer / 1000)}s`, 10, statusY);
      statusY += 20;
    }
    if (gameState.multiShot) {
      ctx.fillStyle = '#22c55e';
      ctx.fillText(`🔥 Multi Shot: ${Math.ceil(gameState.multiShotTimer / 1000)}s`, 10, statusY);
    }
    
    // Draw game over text
    if (gameState.gameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      ctx.fillStyle = '#ef4444';
      ctx.font = '36px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('Game Over!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '18px Inter';
      ctx.fillText(
        `Final Score: ${gameState.score.toLocaleString()}`,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2
      );
      ctx.fillText(
        `Wave Reached: ${gameState.wave}`,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 + 25
      );
      ctx.fillText(
        'Press Reset to play again',
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 + 50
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
  const handleTouchStart = useCallback((action: 'left' | 'right' | 'shoot') => {
    if (action === 'shoot') {
      keysRef.current[' '] = true;
    } else {
      keysRef.current[action === 'left' ? 'ArrowLeft' : 'ArrowRight'] = true;
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    keysRef.current['ArrowLeft'] = false;
    keysRef.current['ArrowRight'] = false;
    keysRef.current[' '] = false;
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
            <span className="text-gradient">Space Invaders</span>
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
                      {gameState.wave}
                    </div>
                    <div className="text-sm text-dark-400">Wave</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {Array.from({ length: gameState.lives }, (_, i) => (
                      <span key={i} className="text-green-500 text-lg">🚀</span>
                    ))}
                    <span className="text-sm text-dark-400">Lives</span>
                  </div>
                  {user && user.highScores.spaceInvaders && (
                    <div className="border-t border-dark-300 pt-4">
                      <div className="text-lg font-bold text-yellow-400">
                        {user.highScores.spaceInvaders.toLocaleString()}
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
                    <span>Move Ship (A/D)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span>Space/↑</span>
                    <span>Shoot</span>
                  </div>
                  <div>
                    <span>Pause (P/Esc)</span>
                  </div>
                </div>
              </div>

              {/* Power-ups Info */}
              <div className="modern-card p-6">
                <h3 className="gaming-font text-lg font-bold text-white mb-4">Power-ups</h3>
                <div className="space-y-2 text-sm text-dark-400">
                  <div className="flex items-center space-x-2">
                    <span className="text-red-400">⚡</span>
                    <span>Rapid Fire</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-blue-400">🛡️</span>
                    <span>Shield</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-yellow-400">💰</span>
                    <span>Double Points</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">🔥</span>
                    <span>Multi Shot</span>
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
                <div className="space-y-4">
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
                  <button
                    onTouchStart={() => handleTouchStart('shoot')}
                    onTouchEnd={handleTouchEnd}
                    className="icon-container h-16 w-full text-white flex items-center justify-center"
                    title="Shoot"
                  >
                    <span className="text-2xl">🚀</span>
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

export default SpaceInvadersGame;