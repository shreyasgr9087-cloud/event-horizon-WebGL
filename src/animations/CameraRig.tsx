import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function CameraRig() {
  const vec = new THREE.Vector3();

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    
    // 1. Slow cinematic breathing (sine wave on Y and Z axes)
    const breathingY = Math.sin(time * 0.4) * 0.15;
    const breathingZ = Math.cos(time * 0.25) * 0.2;
    
    // 2. Micro-parallax based on mouse position
    // state.pointer is normalized between -1 and 1
    const targetX = state.pointer.x * 1.5; 
    const targetY = (state.pointer.y * 1.5) + breathingY;

    // Smoothly interpolate the camera position
    // Base Z is set to 15 to give us a good wide view of the particle field
    state.camera.position.lerp(
      vec.set(targetX, targetY, 15 + breathingZ), 
      0.03 // Adjust this for faster/slower inertia
    );

    // Force the camera to always look exactly at the center of the scene
    state.camera.lookAt(0, 0, 0);
  });

  // This is a logic-only component, it renders nothing to the DOM/Canvas
  return null;
}
