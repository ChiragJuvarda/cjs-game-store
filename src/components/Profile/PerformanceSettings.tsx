import React from 'react';
import { usePerformance } from '../../contexts/PerformanceContext';

const PerformanceSettings: React.FC = () => {
  const { settings, deviceInfo, memoryUsage, isOptimizedMode, toggleOptimizedMode } = usePerformance();

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 mb-6">
      <h3 className="gaming-font text-xl font-bold text-white mb-4">
        ⚡ Performance Settings
      </h3>

      {/* Device Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-700 rounded-lg p-4">
          <h4 className="font-semibold text-white mb-2">Device Info</h4>
          <div className="text-sm text-gray-300 space-y-1">
            <div>Memory: {deviceInfo.memory}GB</div>
            <div>CPU Cores: {deviceInfo.cores}</div>
            <div>Connection: {deviceInfo.connectionSpeed}</div>
            <div className={`font-semibold ${deviceInfo.isLowEndDevice ? 'text-yellow-400' : 'text-green-400'}`}>
              {deviceInfo.isLowEndDevice ? '🟡 Low-end device' : '🟢 High-performance device'}
            </div>
          </div>
        </div>

        {memoryUsage && (
          <div className="bg-gray-700 rounded-lg p-4">
            <h4 className="font-semibold text-white mb-2">Memory Usage</h4>
            <div className="text-sm text-gray-300 space-y-1">
              <div>Used: {formatBytes(memoryUsage.usedJSHeapSize)}</div>
              <div>Total: {formatBytes(memoryUsage.totalJSHeapSize)}</div>
              <div className={`font-semibold ${memoryUsage.usagePercentage > 80 ? 'text-red-400' : 'text-green-400'}`}>
                Usage: {memoryUsage.usagePercentage.toFixed(1)}%
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Performance Toggle */}
      <div className="mb-6">
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <div>
            <h4 className="font-semibold text-white">Optimized Mode</h4>
            <p className="text-sm text-gray-400">
              Reduces visual effects and animations for better performance
            </p>
          </div>
          <button
            onClick={toggleOptimizedMode}
            title={`${isOptimizedMode ? 'Disable' : 'Enable'} optimized mode`}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isOptimizedMode ? 'bg-blue-600' : 'bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isOptimizedMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Current Settings Display */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gray-700 rounded-lg p-4">
          <h4 className="font-semibold text-white mb-2">Visual Effects</h4>
          <div className="text-sm text-gray-300 space-y-1">
            <div className="flex justify-between">
              <span>Animations:</span>
              <span className={settings.enableAnimations ? 'text-green-400' : 'text-red-400'}>
                {settings.enableAnimations ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Glass Effects:</span>
              <span className={settings.enableGlassMorphism ? 'text-green-400' : 'text-red-400'}>
                {settings.enableGlassMorphism ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Particle Effects:</span>
              <span className={settings.enableParticleEffects ? 'text-green-400' : 'text-red-400'}>
                {settings.enableParticleEffects ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Complex Gradients:</span>
              <span className={settings.enableComplexGradients ? 'text-green-400' : 'text-red-400'}>
                {settings.enableComplexGradients ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gray-700 rounded-lg p-4">
          <h4 className="font-semibold text-white mb-2">Game Settings</h4>
          <div className="text-sm text-gray-300 space-y-1">
            <div className="flex justify-between">
              <span>Frame Rate:</span>
              <span className="text-blue-400">{settings.gameFrameRate} FPS</span>
            </div>
            <div className="flex justify-between">
              <span>Sound Effects:</span>
              <span className={settings.enableSoundEffects ? 'text-green-400' : 'text-red-400'}>
                {settings.enableSoundEffects ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Max Particles:</span>
              <span className="text-blue-400">{settings.maxParticles}</span>
            </div>
            <div className="flex justify-between">
              <span>Animation Duration:</span>
              <span className="text-blue-400">{settings.animationDuration}ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Tips */}
      {deviceInfo.isLowEndDevice && (
        <div className="mt-6 p-4 bg-yellow-900 bg-opacity-30 border border-yellow-700 rounded-lg">
          <h4 className="font-semibold text-yellow-400 mb-2">💡 Performance Tips</h4>
          <ul className="text-sm text-yellow-300 space-y-1">
            <li>• Enable Optimized Mode for better performance</li>
            <li>• Close other browser tabs while gaming</li>
            <li>• Use latest version of your browser</li>
            <li>• Ensure good internet connection for optimal experience</li>
          </ul>
        </div>
      )}
    </div>
  );
};

export default PerformanceSettings;