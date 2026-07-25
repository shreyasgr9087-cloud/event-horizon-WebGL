// src/scenes/Act2_Uncertainty/StarField.tsx
import { useRef, useMemo } from 'react';
import type { MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ACT2_PALETTE, ACT2_TUNING } from '../../utils/constants';

const VERTEX_SHADER = `
    attribute float aSeed;
    varying float vSeed;
    uniform float uSize;
    uniform float uPixelRatio;
    uniform float uMaxPixelSize;

    void main() {
        vSeed = aSeed;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(-mvPosition.z, 1.0);
        gl_PointSize = clamp(uSize * uPixelRatio * (60.0 / dist), 0.0, uMaxPixelSize);
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const FRAGMENT_SHADER = `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uFlicker;
    uniform float uProgress;
    uniform float uTwinkleDepth;
    uniform float uTime;
    varying float vSeed;

    // Simple pseudo-random hash for erratic flicker
    float hash(float n) { return fract(sin(n) * 1e4); }

    void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float dist = length(uv);
        if (dist > 0.5) discard;
        float core = smoothstep(0.5, 0.0, dist);

        // ── Dynamic Ambient Twinkle ──────────────────────────────
        // Speed scales massively as progress increases
        float speed = 1.2 + uProgress * 20.0;
        float twinkleCycle = sin(uTime * (speed + vSeed * 10.0) + vSeed * 40.0);
        float twinkle = 1.0 - uTwinkleDepth * (0.5 - 0.5 * twinkleCycle);

        // Add erratic noise to alpha based on progress (unstable fraying sky)
        float erratic = hash(vSeed + floor(uTime * 15.0));
        twinkle *= mix(1.0, erratic * 1.5, uProgress * 0.7);

        // ── Climax flicker (driven by glitchRef) ─────────────────────
        float climaxCycle = sin(uTime * (4.0 + vSeed * 14.0) + vSeed * 62.0);
        float flicker = mix(1.0, max(climaxCycle, 0.0), uFlicker);

        gl_FragColor = vec4(uColor, core * uOpacity * twinkle * flicker);
    }
`;

interface StarFieldProps {
    progressRef: MutableRefObject<number>; // 0 (act start) → 1 (fully isolated)
    flickerRef: MutableRefObject<number>;  // 0 (steady) → 1 (climax strobe)
}

export default function StarField({ progressRef, flickerRef }: StarFieldProps) {
    const materialRef = useRef<THREE.ShaderMaterial>(null);

    const { positions, seeds } = useMemo(() => {
        const count = ACT2_TUNING.starCount;
        const positions = new Float32Array(count * 3);
        const seeds = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            const radius = ACT2_TUNING.starFieldRadius * (0.55 + Math.pow(Math.random(), 0.5) * 0.45);
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
            positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = radius * Math.cos(phi);
            seeds[i] = Math.random();
        }

        return { positions, seeds };
    }, []);

    const uniforms = useMemo(
        () => ({
            uColor: { value: new THREE.Color(ACT2_PALETTE.starColor) },
            uOpacity: { value: 1 },
            uFlicker: { value: 0 },
            uProgress: { value: 0 },
            uTwinkleDepth: { value: ACT2_TUNING.starTwinkleDepth },
            uTime: { value: 0 },
            uSize: { value: 1.6 },
            uMaxPixelSize: { value: ACT2_TUNING.starMaxPixelSize },
            uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.5) : 1 },
        }),
        []
    );

    useFrame((state, delta) => {
        if (!materialRef.current) return;
        const u = materialRef.current.uniforms;
        u.uTime.value = state.clock.getElapsedTime();

        const targetOpacity = THREE.MathUtils.lerp(1, ACT2_TUNING.starMinOpacity, progressRef.current);
        u.uOpacity.value = THREE.MathUtils.lerp(u.uOpacity.value, targetOpacity, delta * 0.6);
        u.uProgress.value = progressRef.current;
        u.uFlicker.value = THREE.MathUtils.lerp(u.uFlicker.value, flickerRef.current, delta * 3);
    });

    return (
        <points frustumCulled={false}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
                <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
            </bufferGeometry>
            <shaderMaterial
                ref={materialRef}
                uniforms={uniforms}
                vertexShader={VERTEX_SHADER}
                fragmentShader={FRAGMENT_SHADER}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
}
