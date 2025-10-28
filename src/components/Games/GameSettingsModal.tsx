import React, { useState } from 'react';
import { 
  FaCog, 
  FaVolumeUp, 
  FaVolumeMute, 
  FaTachometerAlt, 
  FaPalette, 
  FaGamepad,
  FaSave,
  FaUndo,
  FaMobile,
  FaDesktop
} from 'react-icons/fa';
import { useSound } from '../../context/SoundContext';
import { usePerformance } from '../../contexts/PerformanceContext';

interface GameSettings {
  difficulty: 'easy' | 'normal' | 'hard';
  speed: number;
  theme: 'classic' | 'neon' | 'retro' | 'modern';
  controls: 'arrows' | 'wasd' | 'both';
  showGrid: boolean;
  enableParticles: boolean;
  autoSave: boolean;
}

interface GameSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: GameSettings) => void;
  currentSettings: GameSettings;
}

const GameSettingsModal: React.FC<GameSettingsProps> = ({
  isOpen,
  onClose,
  onSave,
  currentSettings
}) => {
  const { isMuted, volume, toggleMute, setVolume, playClickSound } = useSound();
  const { settings: perfSettings, deviceInfo, isOptimizedMode, toggleOptimizedMode } = usePerformance();
  const [gameSettings, setGameSettings] = useState<GameSettings>(currentSettings);

  const handleClick = () => {
    if (!isMuted) {
      playClickSound();
    }
  };

  const handleSave = () => {
    handleClick();
    onSave(gameSettings);
    onClose();
  };

  const handleReset = () => {
    handleClick();
    setGameSettings({
      difficulty: 'normal',
      speed: 100,
      theme: 'modern',
      controls: 'both',
      showGrid: true,
      enableParticles: true,
      autoSave: true,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="settings-panel w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-dark-300">
          <div className="flex items-center space-x-3">
            <div className="icon-container">
              <FaCog />
            </div>
            <h2 className="gaming-font text-2xl font-bold text-white">Game Settings</h2>
          </div>
          <button
            onClick={() => {
              handleClick();
              onClose();
            }}
            className="text-dark-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* System Performance */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <FaTachometerAlt className="text-primary-400" />
              <span>System Performance</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="modern-card p-4">
                <h4 className="font-semibold text-white mb-2 flex items-center space-x-2">
                  {deviceInfo.isLowEndDevice ? <FaMobile className="text-yellow-400" /> : <FaDesktop className="text-green-400" />}
                  <span>Device Info</span>
                </h4>
                <div className="text-sm text-dark-400 space-y-1">
                  <div>Memory: {deviceInfo.memory}GB</div>
                  <div>CPU Cores: {deviceInfo.cores}</div>
                  <div>Connection: {deviceInfo.connectionSpeed}</div>
                  <div className={`font-semibold ${deviceInfo.isLowEndDevice ? 'text-yellow-400' : 'text-green-400'}`}>
                    {deviceInfo.isLowEndDevice ? 'Low-end device' : 'High-performance device'}
                  </div>
                </div>
              </div>

              <div className="modern-card p-4">
                <h4 className="font-semibold text-white mb-2">Optimization Settings</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-dark-400">Optimized Mode</span>
                    <button
                      onClick={() => {
                        toggleOptimizedMode();
                        handleClick();
                      }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        isOptimizedMode ? 'bg-primary-500' : 'bg-dark-300'
                      }`}
                      title={`${isOptimizedMode ? 'Disable' : 'Enable'} optimized mode`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          isOptimizedMode ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="text-xs text-dark-500">
                    {isOptimizedMode ? 'Performance mode active' : 'Full effects enabled'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Audio Settings */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <FaVolumeUp className="text-primary-400" />
              <span>Audio Settings</span>
            </h3>
            
            <div className="modern-card p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white font-medium">Sound Effects</span>
                <button
                  onClick={() => {
                    toggleMute();
                    handleClick();
                  }}
                  className={`icon-container ${isMuted ? 'from-red-500 to-red-600' : 'from-success-500 to-success-600'}`}
                >
                  {isMuted ? <FaVolumeMute /> : <FaVolumeUp />}
                </button>
              </div>
              
              <div className="space-y-2">
                <label className="text-dark-400 text-sm">Volume: {Math.round(volume * 100)}%</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full h-2 bg-dark-300 rounded-lg appearance-none cursor-pointer slider"
                  disabled={isMuted}
                  title="Adjust volume level"
                  aria-label="Volume control"
                />
              </div>
            </div>
          </div>

          {/* Game Settings */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <FaGamepad className="text-primary-400" />
              <span>Game Settings</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Difficulty */}
              <div className="modern-card p-4">
                <label className="block text-white font-medium mb-2">Difficulty</label>
                <select
                  value={gameSettings.difficulty}
                  onChange={(e) => setGameSettings(prev => ({ ...prev, difficulty: e.target.value as any }))}
                  className="w-full input-field"
                  title="Select game difficulty"
                >
                  <option value="easy">Easy</option>
                  <option value="normal">Normal</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              {/* Speed */}
              <div className="modern-card p-4">
                <label className="block text-white font-medium mb-2">Speed: {gameSettings.speed}ms</label>
                <input
                  type="range"
                  min="50"
                  max="200"
                  step="10"
                  value={gameSettings.speed}
                  onChange={(e) => setGameSettings(prev => ({ ...prev, speed: Number(e.target.value) }))}
                  className="w-full h-2 bg-dark-300 rounded-lg appearance-none cursor-pointer slider"
                  title="Adjust game speed"
                  aria-label="Game speed control"
                />
                <div className="flex justify-between text-xs text-dark-400 mt-1">
                  <span>Fast</span>
                  <span>Slow</span>
                </div>
              </div>

              {/* Theme */}
              <div className="modern-card p-4">
                <label className="block text-white font-medium mb-2 flex items-center space-x-2">
                  <FaPalette className="text-accent-400" />
                  <span>Theme</span>
                </label>
                <select
                  value={gameSettings.theme}
                  onChange={(e) => setGameSettings(prev => ({ ...prev, theme: e.target.value as any }))}
                  className="w-full input-field"
                  title="Select visual theme for the game"
                >
                  <option value="modern">Modern</option>
                  <option value="classic">Classic</option>
                  <option value="neon">Neon</option>
                  <option value="retro">Retro</option>
                </select>
              </div>

              {/* Controls */}
              <div className="modern-card p-4">
                <label className="block text-white font-medium mb-2">Controls</label>
                <select
                  value={gameSettings.controls}
                  onChange={(e) => setGameSettings(prev => ({ ...prev, controls: e.target.value as any }))}
                  className="w-full input-field"
                  title="Select control scheme for the game"
                >
                  <option value="arrows">Arrow Keys</option>
                  <option value="wasd">WASD</option>
                  <option value="both">Both</option>
                </select>
              </div>
            </div>

            {/* Toggle Options */}
            <div className="modern-card p-4 space-y-4">
              <h4 className="font-semibold text-white">Visual Options</h4>
              
              {[
                { key: 'showGrid', label: 'Show Grid Lines', desc: 'Display grid lines for better visibility' },
                { key: 'enableParticles', label: 'Particle Effects', desc: 'Enable particle effects and animations' },
                { key: 'autoSave', label: 'Auto Save', desc: 'Automatically save game progress' },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between">
                  <div>
                    <div className="text-white font-medium">{label}</div>
                    <div className="text-dark-400 text-sm">{desc}</div>
                  </div>
                  <button
                    onClick={() => {
                      setGameSettings(prev => ({ ...prev, [key]: !prev[key as keyof GameSettings] }));
                      handleClick();
                    }}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      gameSettings[key as keyof GameSettings] ? 'bg-primary-500' : 'bg-dark-300'
                    }`}
                    title={`${gameSettings[key as keyof GameSettings] ? 'Disable' : 'Enable'} ${label}`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        gameSettings[key as keyof GameSettings] ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-dark-300">
            <button
              onClick={handleSave}
              className="btn-primary flex items-center justify-center space-x-2 flex-1"
            >
              <FaSave />
              <span>Save Settings</span>
            </button>
            
            <button
              onClick={handleReset}
              className="btn-outline flex items-center justify-center space-x-2 flex-1"
            >
              <FaUndo />
              <span>Reset to Default</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameSettingsModal;