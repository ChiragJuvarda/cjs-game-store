import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSound } from '../../context/SoundContext';
import { usePerformance } from '../../contexts/PerformanceContext';
import { 
  FaHome, 
  FaGamepad, 
  FaUser, 
  FaSignInAlt, 
  FaUserPlus, 
  FaSignOutAlt,
  FaCog,
  FaVolumeUp,
  FaVolumeMute,
  FaBars,
  FaTimes
} from 'react-icons/fa';
// Modern Logo Component with Glow Effects
const Logo: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`relative group ${className}`}>
    {/* Glow Effect Background */}
    <div className="absolute -inset-1 bg-gradient-to-r from-primary-500 via-accent-500 to-primary-500 rounded-full blur-md opacity-60 group-hover:opacity-100 transition-all duration-300 animate-pulse"></div>
    
    {/* Logo Container */}
    <div className="relative w-12 h-12 bg-dark-100 rounded-full p-1 shadow-xl border border-primary-500/30 group-hover:border-primary-400/60 transition-all duration-300">
      <img 
        src={require('../../assets/images/logo.png')} 
        alt="CJ's Game Store Logo" 
        className="w-full h-full object-contain rounded-full filter brightness-110 contrast-110 group-hover:brightness-125 group-hover:contrast-125 transition-all duration-300"
      />
    </div>
    
    {/* Additional Sparkle Effect */}
    <div className="absolute top-0 right-0 w-3 h-3 bg-accent-400 rounded-full opacity-0 group-hover:opacity-100 animate-ping transition-all duration-300"></div>
  </div>
);

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { isMuted, toggleMute, playClickSound } = useSound();
  const { isOptimizedMode, toggleOptimizedMode } = usePerformance();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleClick = () => {
    if (!isMuted) {
      playClickSound();
    }
  };

  const handleLogout = () => {
    handleClick();
    logout();
  };

  const isActive = (path: string) => location.pathname === path;

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
    handleClick();
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-dark-100/95 backdrop-blur-lg border-b border-dark-300/30 shadow-card">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo Section */}
          <Link 
            to="/" 
            onClick={handleClick}
            className="flex items-center space-x-3 group hover:scale-105 transition-all duration-300"
          >
            <div className="logo-container relative">
              <Logo className="h-12 w-12 logo-glow animate-logo-float" />
            </div>
            <div className="hidden sm:block">
              <h1 className="gaming-font text-xl font-bold text-gradient group-hover:text-white transition-all duration-300">
                CJ's Game Store
              </h1>
              <p className="text-xs text-dark-400 group-hover:text-primary-400 transition-all duration-300">
                Ultimate Gaming Experience
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            <Link
              to="/"
              onClick={handleClick}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-all duration-200 hover:scale-105 ${
                isActive('/') 
                  ? 'bg-primary-500 text-white shadow-glow' 
                  : 'text-dark-500 hover:text-primary-400 hover:bg-dark-200'
              }`}
            >
              <FaHome className="text-sm" />
              <span>Home</span>
            </Link>

            <Link
              to="/games"
              onClick={handleClick}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-all duration-200 hover:scale-105 ${
                isActive('/games') 
                  ? 'bg-primary-500 text-white shadow-glow' 
                  : 'text-dark-500 hover:text-primary-400 hover:bg-dark-200'
              }`}
            >
              <FaGamepad className="text-sm" />
              <span>Games</span>
            </Link>

            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={handleClick}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-all duration-200 hover:scale-105 ${
                    isActive('/profile') 
                      ? 'bg-primary-500 text-white shadow-glow' 
                      : 'text-dark-500 hover:text-primary-400 hover:bg-dark-200'
                  }`}
                >
                  <FaUser className="text-sm" />
                  <span>{user.username}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 px-3 py-2 rounded-lg font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200 hover:scale-105"
                >
                  <FaSignOutAlt className="text-sm" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={handleClick}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-all duration-200 hover:scale-105 ${
                    isActive('/login') 
                      ? 'bg-primary-500 text-white shadow-glow' 
                      : 'text-dark-500 hover:text-primary-400 hover:bg-dark-200'
                  }`}
                >
                  <FaSignInAlt className="text-sm" />
                  <span>Login</span>
                </Link>
                <Link
                  to="/signup"
                  onClick={handleClick}
                  className="btn-primary flex items-center space-x-2 text-sm"
                >
                  <FaUserPlus className="text-sm" />
                  <span>Sign Up</span>
                </Link>
              </>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-3">
            {/* Sound Toggle */}
            <button
              onClick={() => {
                toggleMute();
                handleClick();
              }}
              title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
              className="icon-container"
            >
              {isMuted ? <FaVolumeMute /> : <FaVolumeUp />}
            </button>

            {/* Performance Toggle */}
            <button
              onClick={() => {
                toggleOptimizedMode();
                handleClick();
              }}
              title={isOptimizedMode ? 'Disable optimized mode' : 'Enable optimized mode'}
              className={`icon-container ${isOptimizedMode ? 'from-success-500 to-success-600' : 'from-dark-300 to-dark-400'}`}
            >
              <FaCog className={isOptimizedMode ? 'animate-spin' : ''} />
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={toggleMobileMenu}
              className="md:hidden icon-container"
              title="Toggle menu"
            >
              {isMobileMenuOpen ? <FaTimes /> : <FaBars />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-dark-300/30 animate-slide-up">
            <div className="flex flex-col space-y-3">
              <Link
                to="/"
                onClick={() => {
                  handleClick();
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                  isActive('/') 
                    ? 'bg-primary-500 text-white shadow-glow' 
                    : 'text-dark-500 hover:text-primary-400 hover:bg-dark-200'
                }`}
              >
                <FaHome />
                <span>Home</span>
              </Link>

              <Link
                to="/games"
                onClick={() => {
                  handleClick();
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                  isActive('/games') 
                    ? 'bg-primary-500 text-white shadow-glow' 
                    : 'text-dark-500 hover:text-primary-400 hover:bg-dark-200'
                }`}
              >
                <FaGamepad />
                <span>Games</span>
              </Link>

              {user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => {
                      handleClick();
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                      isActive('/profile') 
                        ? 'bg-primary-500 text-white shadow-glow' 
                        : 'text-dark-500 hover:text-primary-400 hover:bg-dark-200'
                    }`}
                  >
                    <FaUser />
                    <span>{user.username}</span>
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="flex items-center space-x-3 px-4 py-3 rounded-lg font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200 text-left"
                  >
                    <FaSignOutAlt />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => {
                      handleClick();
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                      isActive('/login') 
                        ? 'bg-primary-500 text-white shadow-glow' 
                        : 'text-dark-500 hover:text-primary-400 hover:bg-dark-200'
                    }`}
                  >
                    <FaSignInAlt />
                    <span>Login</span>
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => {
                      handleClick();
                      setIsMobileMenuOpen(false);
                    }}
                    className="btn-primary flex items-center space-x-3 mx-4"
                  >
                    <FaUserPlus />
                    <span>Sign Up</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;