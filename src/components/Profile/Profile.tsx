import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSound } from '../../context/SoundContext';

const Profile: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const { playClickSound, playSuccessSound } = useSound();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    username: user?.username || '',
    email: user?.email || ''
  });

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="gaming-font text-2xl text-gray-300 mb-4">Please log in to view your profile</h2>
        </div>
      </div>
    );
  }

  const handleSave = () => {
    playClickSound();
    updateProfile(editData);
    setIsEditing(false);
    playSuccessSound();
  };

  const handleCancel = () => {
    playClickSound();
    setEditData({
      username: user.username,
      email: user.email
    });
    setIsEditing(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Profile Header */}
        <div className="glass-effect rounded-xl p-8 mb-8">
          <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
            {/* Avatar */}
            <div className="relative">
              <div className="w-32 h-32 bg-gradient-to-br from-neon-blue to-neon-purple rounded-full flex items-center justify-center text-4xl font-bold text-white shadow-lg">
                {user.username[0].toUpperCase()}
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-neon-green rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center md:text-left">
              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Username</label>
                    <input
                      type="text"
                      value={editData.username}
                      onChange={(e) => setEditData(prev => ({ ...prev, username: e.target.value }))}
                      className="input-field w-full max-w-sm"
                      title="Enter your username"
                      placeholder="Enter username"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                    <input
                      type="email"
                      value={editData.email}
                      onChange={(e) => setEditData(prev => ({ ...prev, email: e.target.value }))}
                      className="input-field w-full max-w-sm"
                      title="Enter your email address"
                      placeholder="Enter email"
                    />
                  </div>
                  <div className="flex space-x-3">
                    <button onClick={handleSave} className="btn-primary py-2 px-4">
                      Save
                    </button>
                    <button onClick={handleCancel} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <h1 className="gaming-font text-3xl font-bold text-white mb-2">{user.username}</h1>
                  <p className="text-gray-300 mb-4">{user.email}</p>
                  <p className="text-sm text-gray-400 mb-6">Member since {formatDate(user.joinDate)}</p>
                  <button 
                    onClick={() => {
                      playClickSound();
                      setIsEditing(true);
                    }}
                    className="btn-primary py-2 px-6"
                  >
                    Edit Profile
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="glass-effect rounded-lg p-6 text-center">
            <div className="text-3xl font-bold text-neon-blue mb-2">{user.gamesPlayed}</div>
            <div className="text-gray-300">Games Played</div>
          </div>
          
          <div className="glass-effect rounded-lg p-6 text-center">
            <div className="text-3xl font-bold text-neon-green mb-2">{Object.keys(user.highScores).length}</div>
            <div className="text-gray-300">High Scores</div>
          </div>
          
          <div className="glass-effect rounded-lg p-6 text-center">
            <div className="text-3xl font-bold text-neon-purple mb-2">{user.achievements.length}</div>
            <div className="text-gray-300">Achievements</div>
          </div>
        </div>

        {/* High Scores */}
        <div className="glass-effect rounded-xl p-8 mb-8">
          <h2 className="gaming-font text-2xl font-bold text-white mb-6">High Scores</h2>
          {Object.keys(user.highScores).length > 0 ? (
            <div className="space-y-4">
              {Object.entries(user.highScores).map(([game, score]) => (
                <div key={game} className="flex justify-between items-center bg-gray-800 bg-opacity-50 rounded-lg p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-neon-blue to-neon-purple rounded-full flex items-center justify-center">
                      <span className="text-xs font-bold">🎮</span>
                    </div>
                    <span className="text-white font-medium capitalize">{game}</span>
                  </div>
                  <span className="text-neon-blue font-bold text-lg">{score.toLocaleString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">🎯</div>
              <p className="text-gray-400">No high scores yet. Start playing to set your records!</p>
            </div>
          )}
        </div>

        {/* Achievements */}
        <div className="glass-effect rounded-xl p-8">
          <h2 className="gaming-font text-2xl font-bold text-white mb-6">Achievements</h2>
          {user.achievements.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {user.achievements.map((achievement, index) => (
                <div key={index} className="flex items-center space-x-3 bg-gray-800 bg-opacity-50 rounded-lg p-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-neon-green to-neon-blue rounded-full flex items-center justify-center">
                    <span className="text-sm">🏆</span>
                  </div>
                  <span className="text-white">{achievement}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">🏆</div>
              <p className="text-gray-400">No achievements unlocked yet. Keep playing to earn badges!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;