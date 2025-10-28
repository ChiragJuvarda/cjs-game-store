import React, { createContext, useContext, useState, useRef, ReactNode } from 'react';

interface SoundContextType {
  isMuted: boolean;
  volume: number;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  playClickSound: () => void;
  playSuccessSound: () => void;
  playErrorSound: () => void;
  playGameSound: (soundType: 'eat' | 'gameOver' | 'move') => void;
}

const SoundContext = createContext<SoundContextType | undefined>(undefined);

export const useSound = () => {
  const context = useContext(SoundContext);
  if (context === undefined) {
    throw new Error('useSound must be used within a SoundProvider');
  }
  return context;
};

interface SoundProviderProps {
  children: ReactNode;
}

export const SoundProvider: React.FC<SoundProviderProps> = ({ children }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.7);
  
  // Audio context for creating sounds programmatically
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize audio context
  const getAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  };

  // Create a tone with given frequency and duration
  const createTone = (frequency: number, duration: number, type: OscillatorType = 'sine') => {
    if (isMuted) return;
    
    try {
      const audioContext = getAudioContext();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      oscillator.type = type;
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(volume * 0.1, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
      console.warn('Audio not supported:', error);
    }
  };

  // Create a more complex sound with multiple frequencies
  const createComplexSound = (frequencies: number[], duration: number, type: OscillatorType = 'sine') => {
    frequencies.forEach((freq, index) => {
      setTimeout(() => createTone(freq, duration / frequencies.length, type), index * (duration * 1000) / frequencies.length);
    });
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const setVolume = (newVolume: number) => {
    setVolumeState(Math.max(0, Math.min(1, newVolume)));
  };

  const playClickSound = () => {
    createTone(800, 0.1, 'square');
  };

  const playSuccessSound = () => {
    createComplexSound([523, 659, 784], 0.5);
  };

  const playErrorSound = () => {
    createComplexSound([300, 250, 200], 0.4, 'sawtooth');
  };

  const playGameSound = (soundType: 'eat' | 'gameOver' | 'move') => {
    switch (soundType) {
      case 'eat':
        createTone(660, 0.2, 'square');
        break;
      case 'gameOver':
        createComplexSound([200, 150, 100, 75], 1, 'triangle');
        break;
      case 'move':
        createTone(220, 0.05, 'square');
        break;
    }
  };

  const value: SoundContextType = {
    isMuted,
    volume,
    toggleMute,
    setVolume,
    playClickSound,
    playSuccessSound,
    playErrorSound,
    playGameSound
  };

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
};