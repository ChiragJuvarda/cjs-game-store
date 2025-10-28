import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getOptimizationSettings, getDeviceCapabilities, monitorMemoryUsage } from '../utils/performance';

interface PerformanceSettings {
  enableAnimations: boolean;
  enableComplexAnimations: boolean;
  enableParticleEffects: boolean;
  maxParticles: number;
  animationDuration: number;
  enableSoundEffects: boolean;
  gameFrameRate: number;
  enableGlassMorphism: boolean;
  enableComplexGradients: boolean;
  enableBoxShadows: boolean;
}

interface DeviceInfo {
  memory: number;
  cores: number;
  isLowEndDevice: boolean;
  isSlowConnection: boolean;
  connectionSpeed: string;
}

interface PerformanceContextType {
  settings: PerformanceSettings;
  deviceInfo: DeviceInfo;
  memoryUsage: any;
  isOptimizedMode: boolean;
  toggleOptimizedMode: () => void;
}

const PerformanceContext = createContext<PerformanceContextType | undefined>(undefined);

interface PerformanceProviderProps {
  children: ReactNode;
}

export const PerformanceProvider: React.FC<PerformanceProviderProps> = ({ children }) => {
  const [settings, setSettings] = useState<PerformanceSettings>(getOptimizationSettings());
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>(getDeviceCapabilities());
  const [memoryUsage, setMemoryUsage] = useState<any>(null);
  const [isOptimizedMode, setIsOptimizedMode] = useState(false);

  useEffect(() => {
    // Monitor memory usage every 30 seconds
    const memoryMonitor = setInterval(() => {
      const usage = monitorMemoryUsage();
      setMemoryUsage(usage);
      
      // Auto-enable optimized mode if memory usage is high
      if (usage && usage.usagePercentage > 80) {
        setIsOptimizedMode(true);
      }
    }, 30000);

    // Check network connection changes
    const handleConnectionChange = () => {
      const newDeviceInfo = getDeviceCapabilities();
      setDeviceInfo(newDeviceInfo);
      setSettings(getOptimizationSettings());
    };

    if ('connection' in navigator) {
      (navigator as any).connection.addEventListener('change', handleConnectionChange);
    }

    // Initial memory check
    const initialUsage = monitorMemoryUsage();
    setMemoryUsage(initialUsage);

    return () => {
      clearInterval(memoryMonitor);
      if ('connection' in navigator) {
        (navigator as any).connection.removeEventListener('change', handleConnectionChange);
      }
    };
  }, []);

  useEffect(() => {
    if (isOptimizedMode) {
      // Override settings for optimized mode
      setSettings(prev => ({
        ...prev,
        enableAnimations: false,
        enableComplexAnimations: false,
        enableParticleEffects: false,
        maxParticles: 5,
        animationDuration: 150,
        enableGlassMorphism: false,
        enableComplexGradients: false,
        enableBoxShadows: false,
        gameFrameRate: 30
      }));
    } else {
      // Reset to device-based settings
      setSettings(getOptimizationSettings());
    }
  }, [isOptimizedMode]);

  const toggleOptimizedMode = () => {
    setIsOptimizedMode(prev => !prev);
  };

  const value: PerformanceContextType = {
    settings,
    deviceInfo,
    memoryUsage,
    isOptimizedMode,
    toggleOptimizedMode
  };

  return (
    <PerformanceContext.Provider value={value}>
      {children}
    </PerformanceContext.Provider>
  );
};

export const usePerformance = (): PerformanceContextType => {
  const context = useContext(PerformanceContext);
  if (!context) {
    throw new Error('usePerformance must be used within a PerformanceProvider');
  }
  return context;
};