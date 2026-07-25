// src/components/Lighting/SceneLighting.tsx
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SceneLightingProps {
    lightColor: string;
    fillColor: string;
    count: number;
    radius: number;
    height: number;
    speed: number;
    intensity: number;
    fillIntensity: number;
}

export default function SceneLighting({
    lightColor,
    fillColor,
    count,
    radius,
    height,
    speed,
    intensity,
    fillIntensity,
}: SceneLightingProps) {
    const lightRefs = useRef<THREE.PointLight[]>([]);

    // Stable per-light phase offsets so they don't move in lockstep
    const phases = useMemo(
        () => Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2),
        [count]
    );

    useFrame((state) => {
        const t = state.clock.getElapsedTime();
        lightRefs.current.forEach((light, i) => {
            if (!light) return;
            const angle = t * speed + phases[i];
            light.position.set(
                Math.cos(angle) * radius,
                Math.sin(t * speed * 0.7 + phases[i]) * height,
                Math.sin(angle) * radius
            );
        });
    });

    return (
        <>
            <hemisphereLight args={[fillColor, '#000000', fillIntensity]} />
            {phases.map((_, i) => (
                <pointLight
                    key={i}
                    ref={(el) => {
                        if (el) lightRefs.current[i] = el;
                    }}
                    color={lightColor}
                    intensity={intensity}
                    distance={14}
                    decay={2}
                />
            ))}
        </>
    );
}