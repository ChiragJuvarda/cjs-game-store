import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSound } from '../../context/SoundContext';

interface Game {
  id: string;
  name: string;
  description: string;
  image: string;
  path: string;
  difficulty: string;
  players: string;
  category: string;
  isAvailable: boolean;
}

const GameLibrary: React.FC = () => {
  const { user } = useAuth();
  const { playClickSound } = useSound();

  const games: Game[] = [
    {
      id: 'snake',
      name: 'Snake Game',
      description: 'Classic snake game with modern graphics and smooth gameplay. Navigate the snake to eat food and grow longer while avoiding walls and your own tail.',
      image: '🐍',
      path: '/games/snake',
      difficulty: 'Easy',
      players: '1 Player',
      category: 'Arcade',
      isAvailable: true
    },
    {
      id: 'tetris',
      name: 'Tetris',
      description: 'Stack falling blocks to clear lines in this timeless puzzle game.',
      image: '🧩',
      path: '/games/tetris',
      difficulty: 'Medium',
      players: '1 Player',
      category: 'Puzzle',
      isAvailable: true
    },
    {
      id: 'pong',
      name: 'Pong',
      description: 'Classic arcade game where players control paddles to hit a ball.',
      image: '🏓',
      path: '/games/pong',
      difficulty: 'Easy',
      players: '1-2 Players',
      category: 'Sports',
      isAvailable: true
    },
    {
      id: 'breakout',
      name: 'Breakout',
      description: 'Break all the bricks using a paddle and ball.',
      image: '🧱',
      path: '/games/breakout',
      difficulty: 'Medium',
      players: '1 Player',
      category: 'Arcade',
      isAvailable: true
    },
    {
      id: 'space-invaders',
      name: 'Space Invaders',
      description: 'Defend Earth from alien invasion in this classic shooter.',
      image: '👾',
      path: '/games/space-invaders',
      difficulty: 'Hard',
      players: '1 Player',
      category: 'Shooter',
      isAvailable: true
    }
  ];

  const categories = ['All', 'Arcade', 'Puzzle', 'Sports', 'Shooter'];
  const [selectedCategory, setSelectedCategory] = React.useState('All');

  const filteredGames = selectedCategory === 'All' 
    ? games 
    : games.filter(game => game.category === selectedCategory);

  const handleGameClick = () => {
    playClickSound();
  };

  const handleCategoryClick = (category: string) => {
    playClickSound();
    setSelectedCategory(category);
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="gaming-font text-4xl md:text-6xl font-bold mb-6">
            <span className="text-gradient">
              Game Library
            </span>
          </h1>
          <p className="text-xl text-dark-400 max-w-3xl mx-auto">
            Discover and play amazing games. From classic arcade games to modern puzzles, 
            there's something for every gamer here!
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-4 mb-12">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => handleCategoryClick(category)}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 ${
                selectedCategory === category
                  ? 'bg-gradient-to-r from-primary-500 to-accent-500 text-white shadow-card'
                  : 'bg-dark-100 text-dark-400 hover:bg-dark-200 hover:text-white'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* User Stats */}
        {user && (
          <div className="glass-effect rounded-xl p-6 mb-12">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-neon-blue mb-1">{user.gamesPlayed}</div>
                <div className="text-gray-300 text-sm">Games Played</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-neon-green mb-1">{Object.keys(user.highScores).length}</div>
                <div className="text-gray-300 text-sm">High Scores</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-neon-purple mb-1">{user.achievements.length}</div>
                <div className="text-gray-300 text-sm">Achievements</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-neon-pink mb-1">
                  {Math.max(...Object.values(user.highScores), 0)}
                </div>
                <div className="text-gray-300 text-sm">Best Score</div>
              </div>
            </div>
          </div>
        )}

        {/* Games Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredGames.map((game) => (
            <div key={game.id} className={`modern-card group relative ${!game.isAvailable ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:shadow-card-hover transition-all duration-300 hover:scale-105'}`}>
              <div className="p-6">
                {/* Game Image/Icon */}
                <div className="text-center mb-6">
                  <div className={`text-8xl mb-4 transition-transform duration-300 ${game.isAvailable ? 'group-hover:animate-bounce' : ''}`}>
                    {game.image}
                  </div>
                  <div className="flex justify-center space-x-2 mb-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      game.difficulty === 'Easy' ? 'bg-success-800 text-success-200' :
                      game.difficulty === 'Medium' ? 'bg-yellow-800 text-yellow-200' :
                      'bg-red-800 text-red-200'
                    }`}>
                      {game.difficulty}
                    </span>
                    <span className="bg-dark-200 text-dark-400 px-3 py-1 rounded-full text-xs font-medium">
                      {game.players}
                    </span>
                    <span className="bg-primary-800 text-primary-200 px-3 py-1 rounded-full text-xs font-medium">
                      {game.category}
                    </span>
                  </div>
                </div>

                {/* Game Info */}
                <div className="text-center mb-6">
                  <h3 className="gaming-font text-xl font-bold text-white mb-3">
                    {game.name}
                  </h3>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {game.description}
                  </p>
                </div>

                {/* High Score Display */}
                {user && user.highScores[game.id] && (
                  <div className="modern-card p-3 mb-4 text-center bg-dark-100/50">
                    <div className="text-xs text-dark-400 mb-1">Your Best Score</div>
                    <div className="text-lg font-bold text-primary-400">
                      {user.highScores[game.id].toLocaleString()}
                    </div>
                  </div>
                )}

                {/* Action Button */}
                {game.isAvailable ? (
                  <Link
                    to={game.path}
                    onClick={handleGameClick}
                    className="block w-full btn-primary text-center py-3 font-semibold hover:scale-105 transition-transform duration-200"
                  >
                    🎮 Play Now
                  </Link>
                ) : (
                  <button
                    disabled
                    className="w-full py-3 text-dark-500 bg-dark-200 rounded-lg cursor-not-allowed font-semibold opacity-50"
                  >
                    🔒 Coming Soon
                  </button>
                )}
              </div>

              {/* Hover Effect Overlay */}
              {game.isAvailable && (
                <div className="absolute inset-0 bg-gradient-to-t from-primary-500/10 via-accent-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 rounded-xl pointer-events-none"></div>
              )}
            </div>
          ))}
        </div>

        {/* No games message */}
        {filteredGames.length === 0 && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🎮</div>
            <h3 className="gaming-font text-2xl text-gray-300 mb-2">No games found</h3>
            <p className="text-gray-400">Try selecting a different category</p>
          </div>
        )}

        {/* Coming Soon Section */}
        <div className="mt-16 text-center">
          <h2 className="gaming-font text-3xl font-bold text-white mb-6">More Games Coming Soon!</h2>
          <p className="text-gray-300 mb-8 max-w-2xl mx-auto">
            We're constantly working on new and exciting games. Stay tuned for updates and 
            be the first to play our latest releases!
          </p>
          <div className="glass-effect rounded-lg p-6 max-w-md mx-auto">
            <div className="text-4xl mb-3">🚀</div>
            <h3 className="font-bold text-white mb-2">Development in Progress</h3>
            <p className="text-sm text-gray-400">
              Games will be added one by one after thorough testing to ensure the best experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameLibrary;