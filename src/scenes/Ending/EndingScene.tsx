// src/scenes/Ending/EndingScene.tsx
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ENDING_TUNING } from '../../utils/constants';

const ACT3_AFTERGLOW = '#2a1608';

export default function EndingScene() {
    const bgColorRef = useRef<THREE.Color>(null);
    const target = useRef(new THREE.Color(ENDING_TUNING.bgTargetColor));

    useFrame((_, delta) => {
        bgColorRef.current?.lerp(target.current, delta * ENDING_TUNING.bgFadeSpeed * 4);
    });

    // Overrides the Canvas's default background only while this scene is
    // mounted. Starts from Act 3's warm afterglow and lerps to black — no
    // geometry, no particles, nothing else. The stillness is the point.
    return <color attach="background" ref={bgColorRef} args={[ACT3_AFTERGLOW]} />;
}