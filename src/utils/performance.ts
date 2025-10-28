// Performance optimization utilities for low-end devices

// Device capability detection
export const getDeviceCapabilities = () => {
  const memory = (navigator as any).deviceMemory || 4; // Default to 4GB if not available
  const cores = navigator.hardwareConcurrency || 4; // Default to 4 cores
  const connection = (navigator as any).connection;
  
  const isLowEndDevice = memory <= 2 || cores <= 2;
  const isSlowConnection = connection && 
    (connection.effectiveType === 'slow-2g' || 
     connection.effectiveType === '2g' || 
     connection.effectiveType === '3g');

  return {
    memory,
    cores,
    isLowEndDevice,
    isSlowConnection,
    connectionSpeed: connection?.effectiveType || 'unknown'
  };
};

// Reduced motion detection
export const prefersReducedMotion = () => {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

// Performance optimization settings
export const getOptimizationSettings = () => {
  const capabilities = getDeviceCapabilities();
  const reducedMotion = prefersReducedMotion();
  
  return {
    // Animation settings
    enableAnimations: !capabilities.isLowEndDevice && !reducedMotion,
    enableComplexAnimations: capabilities.memory > 4 && !reducedMotion,
    enableParticleEffects: capabilities.memory > 2 && !reducedMotion,
    
    // Rendering settings
    maxParticles: capabilities.isLowEndDevice ? 10 : 50,
    animationDuration: capabilities.isLowEndDevice ? 200 : 300,
    
    // Game settings
    enableSoundEffects: !capabilities.isSlowConnection,
    gameFrameRate: capabilities.isLowEndDevice ? 30 : 60,
    
    // UI settings
    enableGlassMorphism: capabilities.memory > 2,
    enableComplexGradients: capabilities.memory > 2,
    enableBoxShadows: !capabilities.isLowEndDevice
  };
};

// Memory usage monitoring
export const monitorMemoryUsage = () => {
  if ('memory' in performance) {
    const memInfo = (performance as any).memory;
    return {
      usedJSHeapSize: memInfo.usedJSHeapSize,
      totalJSHeapSize: memInfo.totalJSHeapSize,
      usagePercentage: (memInfo.usedJSHeapSize / memInfo.totalJSHeapSize) * 100
    };
  }
  return null;
};

// Cleanup utilities
export const cleanupResources = () => {
  // Force garbage collection if available
  if ('gc' in window) {
    (window as any).gc();
  }
  
  // Clear unused images
  const images = document.querySelectorAll('img');
  images.forEach(img => {
    if (!img.complete || img.naturalWidth === 0) {
      img.remove();
    }
  });
};

// Performance-aware timeout
export const performanceTimeout = (callback: () => void, delay: number) => {
  const settings = getOptimizationSettings();
  const adjustedDelay = settings.enableAnimations ? delay : delay / 2;
  return setTimeout(callback, adjustedDelay);
};

// Debounce for performance
export const debounce = <T extends (...args: any[]) => void>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

// Throttle for performance
export const throttle = <T extends (...args: any[]) => void>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};