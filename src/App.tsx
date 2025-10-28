import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SoundProvider } from './context/SoundContext';
import { PerformanceProvider } from './contexts/PerformanceContext';
import ModernNavbar from './components/UI/ModernNavbar';
import Home from './components/Home';
import Login from './components/Auth/Login';
import Signup from './components/Auth/Signup';
import Profile from './components/Profile/Profile';
import GameLibrary from './components/Games/GameLibrary';
import SnakeGame from './games/snake/SnakeGame';
import TetrisGame from './components/Games/Tetris/TetrisGame';
import PongGame from './components/Games/Pong/PongGame';
import BreakoutGame from './components/Games/Breakout/BreakoutGame';
import SpaceInvadersGame from './components/Games/SpaceInvaders/SpaceInvadersGame';
import './utils/demoData'; // Initialize demo data
import './index.css';

function App() {
  return (
    <AuthProvider>
      <SoundProvider>
        <PerformanceProvider>
          <Router>
            <div className="min-h-screen bg-modern">
              <ModernNavbar />
              <main className="pt-16">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/games" element={<GameLibrary />} />
                  <Route path="/games/snake" element={<SnakeGame />} />
                  <Route path="/games/tetris" element={<TetrisGame />} />
                  <Route path="/games/pong" element={<PongGame />} />
                  <Route path="/games/breakout" element={<BreakoutGame />} />
                  <Route path="/games/space-invaders" element={<SpaceInvadersGame />} />
                </Routes>
              </main>
            </div>
          </Router>
        </PerformanceProvider>
      </SoundProvider>
    </AuthProvider>
  );
}

export default App;