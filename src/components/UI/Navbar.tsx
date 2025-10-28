import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSound } from '../../context/SoundContext';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { isMuted, toggleMute, playClickSound } = useSound();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLinkClick = (path: string) => {
    playClickSound();
    setIsMenuOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    playClickSound();
    logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900 bg-opacity-95 backdrop-blur-md border-b border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link 
              to="/" 
              onClick={() => handleLinkClick('/')}
              className="flex items-center space-x-2 group"
            >
              <div className="w-10 h-10 bg-gradient-to-br from-neon-blue to-neon-purple rounded-lg flex items-center justify-center group-hover:animate-pulse">
                <span className="text-white font-bold text-xl gaming-font">CJ</span>
              </div>
              <span className="gaming-font text-xl font-bold bg-gradient-to-r from-neon-blue to-neon-purple bg-clip-text text-transparent">
                Game Store
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              <Link
                to="/"
                onClick={() => handleLinkClick('/')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  isActive('/') 
                    ? 'bg-neon-blue bg-opacity-20 text-neon-blue border border-neon-blue' 
                    : 'text-gray-300 hover:text-neon-blue hover:bg-gray-800'
                }`}
              >
                Home
              </Link>
              <Link
                to="/games"
                onClick={() => handleLinkClick('/games')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  isActive('/games') 
                    ? 'bg-neon-blue bg-opacity-20 text-neon-blue border border-neon-blue' 
                    : 'text-gray-300 hover:text-neon-blue hover:bg-gray-800'
                }`}
              >
                Games
              </Link>
              {user && (
                <Link
                  to="/profile"
                  onClick={() => handleLinkClick('/profile')}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                    isActive('/profile') 
                      ? 'bg-neon-blue bg-opacity-20 text-neon-blue border border-neon-blue' 
                      : 'text-gray-300 hover:text-neon-blue hover:bg-gray-800'
                  }`}
                >
                  Profile
                </Link>
              )}
            </div>
          </div>

          {/* Right side - Sound toggle, Auth buttons */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Sound toggle */}
            <button
              onClick={() => {
                playClickSound();
                toggleMute();
              }}
              className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors duration-200"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.813L4.686 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.686l3.697-3.813a1 1 0 011-.111zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-neon-blue" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.813L4.686 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.686l3.697-3.813a1 1 0 011-.111zM12 8a1 1 0 011.414 0L15 9.586l1.293-1.293a1 1 0 111.414 1.414L16.414 11l1.293 1.293a1 1 0 01-1.414 1.414L15 12.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 11l-1.293-1.293A1 1 0 0112 8z" clipRule="evenodd" />
                </svg>
              )}
            </button>

            {user ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-neon-green to-neon-blue rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-white">{user.username[0].toUpperCase()}</span>
                  </div>
                  <span className="text-sm text-gray-300">{user.username}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-lg transition-all duration-200"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  onClick={() => handleLinkClick('/login')}
                  className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-lg transition-all duration-200"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => handleLinkClick('/signup')}
                  className="btn-primary text-sm"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => {
                playClickSound();
                setIsMenuOpen(!isMenuOpen);
              }}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              title="Toggle navigation menu"
            >
              <svg className="h-6 w-6" stroke="currentColor" fill="none" viewBox="0 0 24 24">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden animate-slide-up">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-gray-900 border-t border-gray-700">
            <Link
              to="/"
              onClick={() => handleLinkClick('/')}
              className={`block px-3 py-2 rounded-md text-base font-medium ${
                isActive('/') 
                  ? 'bg-neon-blue bg-opacity-20 text-neon-blue' 
                  : 'text-gray-300 hover:text-white hover:bg-gray-700'
              }`}
            >
              Home
            </Link>
            <Link
              to="/games"
              onClick={() => handleLinkClick('/games')}
              className={`block px-3 py-2 rounded-md text-base font-medium ${
                isActive('/games') 
                  ? 'bg-neon-blue bg-opacity-20 text-neon-blue' 
                  : 'text-gray-300 hover:text-white hover:bg-gray-700'
              }`}
            >
              Games
            </Link>
            {user && (
              <Link
                to="/profile"
                onClick={() => handleLinkClick('/profile')}
                className={`block px-3 py-2 rounded-md text-base font-medium ${
                  isActive('/profile') 
                    ? 'bg-neon-blue bg-opacity-20 text-neon-blue' 
                    : 'text-gray-300 hover:text-white hover:bg-gray-700'
                }`}
              >
                Profile
              </Link>
            )}
            
            <div className="border-t border-gray-700 pt-4 pb-3">
              <div className="flex items-center px-3">
                <button
                  onClick={() => {
                    playClickSound();
                    toggleMute();
                  }}
                  className="mr-3 p-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors duration-200"
                >
                  {isMuted ? (
                    <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.813L4.686 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.686l3.697-3.813a1 1 0 011-.111zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-neon-blue" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.813L4.686 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.686l3.697-3.813a1 1 0 011-.111zM12 8a1 1 0 011.414 0L15 9.586l1.293-1.293a1 1 0 111.414 1.414L16.414 11l1.293 1.293a1 1 0 01-1.414 1.414L15 12.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 11l-1.293-1.293A1 1 0 0112 8z" clipRule="evenodd" />
                    </svg>
                  )}
                </button>
                
                {user ? (
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-8 h-8 bg-gradient-to-br from-neon-green to-neon-blue rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold text-white">{user.username[0].toUpperCase()}</span>
                      </div>
                      <span className="text-sm text-gray-300">{user.username}</span>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-gray-700"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 space-y-2">
                    <Link
                      to="/login"
                      onClick={() => handleLinkClick('/login')}
                      className="block w-full text-center px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-gray-700"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => handleLinkClick('/signup')}
                      className="block w-full text-center btn-primary"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;