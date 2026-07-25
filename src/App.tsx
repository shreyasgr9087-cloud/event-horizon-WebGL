import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { useStore } from './hooks/useStore';

// UI Components (DOM Layer)
import CustomCursor from './components/Cursor/CustomCursor';
import MinimalOverlay from './components/UI/MinimalOverlay';
import AudioController from './components/Audio/AudioController';

// Scenes (WebGL Layer)
import LandingScene from './scenes/Landing/LandingScene';
import CuriosityScene from './scenes/Act1_Curiosity/CuriosityScene';
import UncertaintyScene from './scenes/Act2_Uncertainty/UncertaintyScene';
import AcceptanceScene from './scenes/Act3_Acceptance/AcceptanceScene';
import EndingScene from './scenes/Ending/EndingScene';

// Effects & Animations
import CameraRig from './animations/CameraRig';
import PostProcessing from './components/Lighting/PostProcessing';

const SceneManager = () => {
  const currentAct = useStore((state) => state.currentAct);

  // We mount the correct scene based on global state.
  // Smooth transitions (crossfading) will be handled by a global post-processing 
  // effect or transition component later, so hard-swapping here is fine for now.
  return (
    <>
      {currentAct === 'LANDING' && <LandingScene />}
      {currentAct === 'ACT_1_CURIOSITY' && <CuriosityScene />}
      {currentAct === 'ACT_2_UNCERTAINTY' && <UncertaintyScene />}
      {currentAct === 'ACT_3_ACCEPTANCE' && <AcceptanceScene />}
      {currentAct === 'ENDING' && <EndingScene />}
    </>
  );
};

export default function App() {
  return (
    <div className="w-full h-full bg-background relative overflow-hidden">
      {/* 
        WebGL Layer 
        dpr: Caps pixel ratio at 1.5 to prevent massive frame drops on 4k/Retina screens.
        powerPreference: Hints the browser to use the dedicated GPU.
        alpha: false improves performance by telling the browser the canvas is fully opaque.
      */}
      <Canvas
        camera={{ position: [0, 0, 15], fov: 45 }}
        dpr={[1, 1.5]}
        gl={{ powerPreference: 'high-performance', antialias: false, stencil: false, depth: false }}
      >
        <color attach="background" args={['#050505']} />
        
        {/* Suspense catches lazy-loaded textures or models */}
        <Suspense fallback={null}>
          <CameraRig />
          <SceneManager />
          <PostProcessing />
        </Suspense>
      </Canvas>

      {/* DOM / HTML Layer (Sits on top of the Canvas via absolute positioning) */}
      <MinimalOverlay />
      <CustomCursor />
      <AudioController />
    </div>
  );
}
