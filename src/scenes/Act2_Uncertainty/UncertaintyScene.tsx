// src/scenes/Act2_Uncertainty/UncertaintyScene.tsx
import { useRef, useCallback, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import StarField from './StarField';
import MeteorField from './MeteorField';
import { useStore } from '../../hooks/useStore';
import { ACT2_PALETTE, ACT2_TUNING, ACT2_BEACON_POSITIONS } from '../../utils/constants';

const HALO_VERTEX = `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const HALO_FRAGMENT = `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying vec2 vUv;
    void main() {
        float dist = distance(vUv, vec2(0.5));
        float alpha = smoothstep(0.5, 0.0, dist);
        gl_FragColor = vec4(uColor, alpha * uOpacity);
    }
`;

interface BeaconStarProps {
    position: readonly [number, number, number];
    onActivate: () => void;
}

function BeaconStar({ position, onActivate }: BeaconStarProps) {
    const coreRef = useRef<THREE.Mesh>(null);
    const haloRef = useRef<THREE.Mesh>(null);
    const consumedRef = useRef(false);
    const hoveredRef = useRef(false);
    const pulseSeed = useMemo(() => Math.random() * Math.PI * 2, []);

    const handlePointerOver = useCallback((e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        hoveredRef.current = true;
        document.body.style.cursor = 'pointer';
    }, []);

    const handlePointerOut = useCallback(() => {
        hoveredRef.current = false;
        document.body.style.cursor = 'auto';
    }, []);

    const handleClick = useCallback(
        (e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            if (consumedRef.current) return;
            consumedRef.current = true;
            document.body.style.cursor = 'auto'; // Reset cursor when consumed
            onActivate();
        },
        [onActivate]
    );

    useFrame((state) => {
        if (!coreRef.current || !haloRef.current) return;
        const t = state.clock.getElapsedTime();
        // Slower, more deliberate pulse than the ambient starfield twinkle.
        const sineWave = Math.sin(t * ACT2_TUNING.beaconPulseSpeed + pulseSeed);
        const pulse = THREE.MathUtils.lerp(0.4, 1.0, (sineWave + 1) / 2);
        
        const coreMat = coreRef.current.material as THREE.MeshBasicMaterial;
        const haloMat = haloRef.current.material as THREE.ShaderMaterial;

        // Extinguish to 0 on consume, brightness boosts on hover
        const coreTarget = consumedRef.current ? 0.0 : (hoveredRef.current ? 1.0 : pulse);
        coreMat.opacity = THREE.MathUtils.lerp(coreMat.opacity, coreTarget, 0.1);

        const haloTarget = consumedRef.current ? 0.0 : (hoveredRef.current ? ACT2_TUNING.beaconHaloOpacity * 2.0 : ACT2_TUNING.beaconHaloOpacity * pulse);
        if (haloMat.uniforms && haloMat.uniforms.uOpacity) {
            haloMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(haloMat.uniforms.uOpacity.value, haloTarget, 0.1);
        }

        // Scale shrinks away on consume, expands crisp on hover
        const scaleTarget = consumedRef.current ? 0.001 : (hoveredRef.current ? 1.5 : 1 + pulse * 0.15);
        coreRef.current.scale.setScalar(THREE.MathUtils.lerp(coreRef.current.scale.x, scaleTarget, 0.15));
        haloRef.current.scale.setScalar(THREE.MathUtils.lerp(haloRef.current.scale.x, scaleTarget, 0.15));

        // Halo always faces the camera
        haloRef.current.quaternion.copy(state.camera.quaternion);
    });

    return (
        <group position={position}>
            {/* Generous invisible hit target */}
            <mesh onPointerOver={handlePointerOver} onPointerOut={handlePointerOut} onClick={handleClick}>
                <sphereGeometry args={[ACT2_TUNING.beaconHitRadius, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {/* Warm gold core — stands out against cold blue starfield */}
            <mesh ref={coreRef}>
                <sphereGeometry args={[ACT2_TUNING.beaconCoreSize, 12, 12]} />
                <meshBasicMaterial color={ACT2_PALETTE.beaconCore} transparent opacity={0.6} toneMapped={false} />
            </mesh>
            {/* Soft outer halo — draws the eye, not a spotlight */}
            <mesh ref={haloRef}>
                <planeGeometry args={[ACT2_TUNING.beaconHaloSize, ACT2_TUNING.beaconHaloSize]} />
                <shaderMaterial
                    uniforms={{
                        uColor: { value: new THREE.Color(ACT2_PALETTE.beaconHalo) },
                        uOpacity: { value: ACT2_TUNING.beaconHaloOpacity }
                    }}
                    vertexShader={HALO_VERTEX}
                    fragmentShader={HALO_FRAGMENT}
                    transparent
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
        </group>
    );
}

export default function UncertaintyScene() {
    const interactionScore = useStore((state) => state.interactionScore);
    const actStartScore = useStore((state) => state.actStartScore);
    const incrementInteraction = useStore((state) => state.incrementInteraction);

    const localScore = interactionScore - actStartScore;
    const localScoreRef = useRef(localScore);
    localScoreRef.current = localScore;

    // Single source of truth for the act's intensity curve — computed once
    // per frame here, read (never written) by every child system below.
    const progressRef = useRef(0);
    const intensityRef = useRef(0);
    const climaxRef = useRef(false);
    const glitchRef = useRef(0);

    useFrame((state, delta) => {
        const local = localScoreRef.current;

        progressRef.current = THREE.MathUtils.clamp(local / ACT2_TUNING.interactionThreshold, 0, 1);

        // Palpable gears for clicks 0, 1, 2, 3 instead of a slow linear lerp.
        // Click 0 = baseline (0), Click 1 = 40%, Click 2 = 75%, Click 3 = 100%.
        const intensityGears = [0, 0.4, 0.75, 1.0];
        const gearIndex = Math.min(local, 3);
        
        // We gently lerp the ref toward the distinct gear target so the
        // transition feels like a swift shift rather than a single-frame snap.
        intensityRef.current = THREE.MathUtils.lerp(intensityRef.current, intensityGears[gearIndex], delta * 4);

        const isClimax = local >= ACT2_TUNING.climaxStartClick;
        climaxRef.current = isClimax;

        const glitchTarget = isClimax
            ? THREE.MathUtils.clamp((local - ACT2_TUNING.climaxStartClick + 1) / 3, 0, 1)
            : 0;
        glitchRef.current = THREE.MathUtils.lerp(glitchRef.current, glitchTarget, delta * 2);

        // Layered on top of CameraRig's lerp+lookAt, which already ran this
        // frame (mounted earlier in App.tsx) — a small additive nudge here
        // reads as a shake without fighting or duplicating that rig's logic.
        if (glitchRef.current > 0.01) {
            state.camera.position.x += (Math.random() - 0.5) * ACT2_TUNING.glitchShakeStrength * glitchRef.current;
            state.camera.position.y += (Math.random() - 0.5) * ACT2_TUNING.glitchShakeStrength * glitchRef.current;
        }
    });

    const handleBeaconActivate = useCallback(() => {
        if (localScoreRef.current < ACT2_TUNING.interactionThreshold) {
            incrementInteraction();
        }
    }, [incrementInteraction]);

    return (
        <>
            <StarField progressRef={progressRef} flickerRef={glitchRef} />
            <MeteorField intensityRef={intensityRef} climaxRef={climaxRef} />

            {ACT2_BEACON_POSITIONS.map((pos, i) => (
                <BeaconStar key={i} position={pos} onActivate={handleBeaconActivate} />
            ))}
        </>
    );
}