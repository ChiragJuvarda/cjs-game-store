import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSound } from '../context/SoundContext';
import { usePerformance } from '../contexts/PerformanceContext';

const Home: React.FC = () => {
  const { user } = useAuth();
  const { playClickSound } = useSound();
  const { settings, isOptimizedMode } = usePerformance();

  const handleGameClick = () => {
    if (settings.enableSoundEffects) {
      playClickSound();
    }
  };

  // Performance-aware CSS classes
  const heroClasses = isOptimizedMode 
    ? "min-h-screen bg-gray-900" 
    : "min-h-screen bg-gradient-to-br from-game-dark via-gray-900 to-game-dark overflow-hidden";
    
  const titleClasses = isOptimizedMode 
    ? "gaming-font text-4xl md:text-6xl font-bold mb-6 text-white" 
    : "gaming-font text-5xl md:text-7xl lg:text-8xl font-bold mb-6";

  return (
    <div className={heroClasses}>
      {/* Hero Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        {/* Animated background elements - only render if animations are enabled */}
        {settings.enableParticleEffects && (
          <div className="absolute inset-0 overflow-hidden">
            <div className="floating-orb-1"></div>
            <div className="floating-orb-2"></div>
            <div className="floating-orb-3"></div>
          </div>
        )}

        <div className="relative max-w-7xl mx-auto text-center">
          <h1 className={titleClasses}>
            {isOptimizedMode ? (
              <span className="text-blue-400">CJ's Game Store</span>
            ) : (
              <span className="gradient-text text-glow-lg animate-neon-pulse">
                CJ's Game Store
              </span>
            )}
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-4xl mx-auto leading-relaxed">
            Welcome to the ultimate gaming destination! Experience classic games with modern twists,
            compete with friends, and climb the leaderboards in style.
          </p>
          
          {user ? (
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
              <Link
                to="/games"
                onClick={handleGameClick}
                className={isOptimizedMode 
                  ? "low-end-btn text-lg px-10 py-4" 
                  : "btn-primary text-lg px-10 py-4 shadow-neon-lg hover:shadow-neon transform hover:scale-110 transition-all duration-300"
                }
              >
                <span className="flex items-center">
                  🎮 Play Games
                </span>
              </Link>
              <Link
                to="/profile"
                onClick={handleGameClick}
                className={isOptimizedMode 
                  ? "px-10 py-4 text-lg font-semibold text-white border-2 border-blue-500 hover:bg-blue-500 hover:bg-opacity-20 rounded-lg transition-colors duration-200" 
                  : "px-10 py-4 text-lg font-semibold text-white border-2 border-neon-blue hover:bg-neon-blue hover:bg-opacity-20 rounded-lg transition-all duration-300 hover:shadow-neon-sm hover:scale-105"
                }
              >
                <span className="flex items-center">
                  👤 View Profile
                </span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
              <Link
                to="/signup"
                onClick={handleGameClick}
                className={isOptimizedMode 
                  ? "low-end-btn text-lg px-10 py-4" 
                  : "btn-primary text-lg px-10 py-4 shadow-neon-lg hover:shadow-neon transform hover:scale-110 transition-all duration-300"
                }
              >
                <span className="flex items-center">
                  🚀 Get Started
                </span>
              </Link>
              <Link
                to="/login"
                onClick={handleGameClick}
                className={isOptimizedMode 
                  ? "px-10 py-4 text-lg font-semibold text-white border-2 border-purple-500 hover:bg-purple-500 hover:bg-opacity-20 rounded-lg transition-colors duration-200" 
                  : "px-10 py-4 text-lg font-semibold text-white border-2 border-neon-purple hover:bg-neon-purple hover:bg-opacity-20 rounded-lg transition-all duration-300 hover:shadow-neon-sm hover:scale-105"
                }
              >
                <span className="flex items-center">
                  🔐 Login
                </span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-7xl mx-auto">
          <h2 className="gaming-font text-3xl md:text-5xl font-bold text-center mb-16">
            <span className="neon-text text-glow animate-neon-pulse">Why Choose CJ's Game Store?</span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center group transform hover:scale-105 transition-all duration-300">
              <div className="w-20 h-20 bg-gradient-to-br from-neon-blue to-neon-purple rounded-full flex items-center justify-center mx-auto mb-6 group-hover:animate-pulse shadow-neon-lg">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="gaming-font text-2xl font-bold text-white mb-4 group-hover:text-neon-blue transition-colors duration-300">High Performance</h3>
              <p className="text-gray-300 leading-relaxed">Optimized for smooth gameplay on all devices, including low-end hardware with 60+ FPS.</p>
            </div>
            
            <div className="text-center group transform hover:scale-105 transition-all duration-300">
              <div className="w-20 h-20 bg-gradient-to-br from-neon-green to-neon-blue rounded-full flex items-center justify-center mx-auto mb-6 group-hover:animate-pulse shadow-neon-lg">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                </svg>
              </div>
              <h3 className="gaming-font text-2xl font-bold text-white mb-4 group-hover:text-neon-green transition-colors duration-300">User Profiles</h3>
              <p className="text-gray-300 leading-relaxed">Track your progress, high scores, and achievements across all games with detailed statistics.</p>
            </div>
            
            <div className="text-center group transform hover:scale-105 transition-all duration-300">
              <div className="w-20 h-20 bg-gradient-to-br from-neon-pink to-neon-purple rounded-full flex items-center justify-center mx-auto mb-6 group-hover:animate-pulse shadow-neon-lg">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 717 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="gaming-font text-2xl font-bold text-white mb-4 group-hover:text-neon-pink transition-colors duration-300">Immersive Experience</h3>
              <p className="text-gray-300 leading-relaxed">Stunning visual effects, animations, and spatial audio design for maximum engagement.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      {user && (
        <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-900 bg-opacity-50 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto">
            <h2 className="gaming-font text-3xl md:text-5xl font-bold text-center mb-16">
              <span className="neon-text text-glow animate-neon-pulse">Your Gaming Stats</span>
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="glass-effect rounded-xl p-8 text-center card-glow transform hover:scale-105 transition-all duration-300">
                <div className="text-5xl font-bold text-neon-blue mb-4 animate-pulse">
                  {user.gamesPlayed}
                </div>
                <div className="text-gray-300 text-lg font-medium">Games Played</div>
              </div>
              
              <div className="glass-effect rounded-xl p-8 text-center card-glow transform hover:scale-105 transition-all duration-300">
                <div className="text-5xl font-bold text-neon-green mb-4 animate-pulse">
                  {Object.keys(user.highScores).length}
                </div>
                <div className="text-gray-300 text-lg font-medium">High Scores</div>
              </div>
              
              <div className="glass-effect rounded-xl p-8 text-center card-glow transform hover:scale-105 transition-all duration-300">
                <div className="text-5xl font-bold text-neon-purple mb-4 animate-pulse">
                  {user.achievements.length}
                </div>
                <div className="text-gray-300 text-lg font-medium">Achievements</div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;