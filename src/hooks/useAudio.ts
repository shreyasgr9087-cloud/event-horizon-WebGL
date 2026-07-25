import { useEffect } from 'react';
import { Howl, Howler } from 'howler';
import { useStore } from './useStore';

// We keep global references to the tracks so they are not recreated on re-renders
let bgmTrack: Howl | null = null;
let clickTrack: Howl | null = null;
let isListenerAdded = false;

export const useAudio = () => {
  const isAudioMuted = useStore((state) => state.isAudioMuted);

  useEffect(() => {
    // Initialize global tracks if they don't exist yet
    if (!bgmTrack) {
      bgmTrack = new Howl({
        src: ['/audio/ambient.mp3'], // Placeholder: expects file in public/audio/
        loop: true,
        autoplay: true, // Will attempt to play immediately upon website open
        volume: 0.3, 
        html5: true, // Best practice for large streaming background tracks
      });
    }

    if (!clickTrack) {
      clickTrack = new Howl({
        src: ['/audio/click.mp3'], // Placeholder: expects file in public/audio/
        volume: 0.6,
      });
    }
  }, []);

  // Global click listener for the click sound AND to force-unlock BGM if autoplay was blocked
  useEffect(() => {
    if (isListenerAdded) return;
    isListenerAdded = true;

    const handleGlobalInteraction = () => {
      // 1. Play click sound
      if (clickTrack && !useStore.getState().isAudioMuted) {
        clickTrack.play();
      }
      
      // 2. Force start BGM if the browser blocked the initial autoplay
      if (bgmTrack && !bgmTrack.playing() && useStore.getState().currentAct === 'LANDING') {
        bgmTrack.play();
      }
    };
    
    window.addEventListener('click', handleGlobalInteraction);
    return () => {
      window.removeEventListener('click', handleGlobalInteraction);
      isListenerAdded = false;
    };
  }, []);

  // Sync Howler's global mute state with our Zustand store
  useEffect(() => {
    Howler.mute(isAudioMuted);
  }, [isAudioMuted]);

  // Function to smoothly fade out the BGM over 2000ms
  const fadeBGMOut = () => {
    if (bgmTrack && bgmTrack.playing()) {
      bgmTrack.fade(0.3, 0, 2000);
      setTimeout(() => {
        bgmTrack?.stop();
      }, 2000);
    }
  };

  const toggleMute = () => {
    const toggle = useStore.getState().toggleAudio;
    toggle();
  };

  return { fadeBGMOut, toggleMute, isAudioMuted };
};
