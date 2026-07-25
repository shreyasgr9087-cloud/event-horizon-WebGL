// src/scenes/Act2_Uncertainty/MeteorField.tsx
import { useRef, useMemo } from 'react';
import type { MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ACT2_PALETTE, ACT2_TUNING } from '../../utils/constants';

const METEOR_VERTEX = `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

// vUv.x runs 0 (tail) -> 1 (head), matching local +X = direction of travel,
// set up per-frame in orientBillboardTrail below.
const METEOR_FRAGMENT = `
    uniform vec3 uHead;
    uniform vec3 uTail;
    uniform float uBrightness;
    varying vec2 vUv;
    void main() {
        float edgeFade = 1.0 - smoothstep(0.25, 0.5, abs(vUv.y - 0.5));
        float tailFade = pow(vUv.x, 1.8);
        vec3 color = mix(uTail, uHead, smoothstep(0.6, 1.0, vUv.x));
        gl_FragColor = vec4(color * uBrightness, tailFade * edgeFade);
    }
`;

interface MeteorState {
    active: boolean;
    progress: number;
    speed: number;
    length: number;
    start: THREE.Vector3;
    end: THREE.Vector3;
    spawnDelay: number;
}

function createMeteor(): MeteorState {
    return {
        active: false,
        progress: 0,
        speed: 1,
        length: ACT2_TUNING.meteorLength,
        start: new THREE.Vector3(),
        end: new THREE.Vector3(),
        spawnDelay: Math.random() * 2,
    };
}

function respawnMeteor(m: MeteorState) {
    const radius = ACT2_TUNING.meteorSpawnRadius;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
    m.start.set(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi)
    );
    m.end.set(
        -m.start.x + THREE.MathUtils.randFloatSpread(10),
        -m.start.y + THREE.MathUtils.randFloatSpread(10),
        -m.start.z * 0.4 + THREE.MathUtils.randFloatSpread(6)
    );
    m.progress = 0;
    m.active = true;
}

const scratchDir = new THREE.Vector3();
const scratchCamDir = new THREE.Vector3();
const scratchNormal = new THREE.Vector3();
const scratchUp = new THREE.Vector3();
const scratchMatrix = new THREE.Matrix4();

function orientBillboardTrail(mesh: THREE.Object3D, dirNormalized: THREE.Vector3, cameraPosition: THREE.Vector3) {
    scratchCamDir.subVectors(cameraPosition, mesh.position).normalize();
    scratchNormal.crossVectors(dirNormalized, scratchCamDir);
    if (scratchNormal.lengthSq() < 1e-6) scratchNormal.set(0, 0, 1);
    else scratchNormal.normalize();
    scratchUp.crossVectors(scratchNormal, dirNormalized).normalize();
    scratchMatrix.makeBasis(dirNormalized, scratchUp, scratchNormal);
    mesh.quaternion.setFromRotationMatrix(scratchMatrix);
}

interface MeteorFieldProps {
    intensityRef: MutableRefObject<number>; // 0 (calm) → 1 (pre-climax peak)
    climaxRef: MutableRefObject<boolean>;   // true during clicks 4-6
}

export default function MeteorField({ intensityRef, climaxRef }: MeteorFieldProps) {
    const { camera } = useThree();
    const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
    const meteors = useRef<MeteorState[]>([]);

    if (meteors.current.length === 0) {
        meteors.current = Array.from({ length: ACT2_TUNING.meteorPoolSize }, createMeteor);
    }

    const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
    const material = useMemo(
        () =>
            new THREE.ShaderMaterial({
                uniforms: {
                    uHead: { value: new THREE.Color(ACT2_PALETTE.meteorHead) },
                    uTail: { value: new THREE.Color(ACT2_PALETTE.meteorTail) },
                    uBrightness: { value: 1.0 },
                },
                vertexShader: METEOR_VERTEX,
                fragmentShader: METEOR_FRAGMENT,
                transparent: true,
                depthWrite: false,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending,
            }),
        []
    );

    useFrame((_, delta) => {
        const climax = climaxRef.current;
        const intensity = intensityRef.current;

        // Massive increase in spawn chance and speed as intensity rises
        const spawnChance = climax
            ? ACT2_TUNING.meteorClimaxSpawnChance * 3.0
            : THREE.MathUtils.lerp(ACT2_TUNING.meteorBaseSpawnChance * 2.0, ACT2_TUNING.meteorMaxSpawnChance * 3.0, intensity);
            
        const baseSpeed = climax
            ? ACT2_TUNING.meteorClimaxSpeed * 1.5
            : THREE.MathUtils.lerp(ACT2_TUNING.meteorBaseSpeed * 1.2, ACT2_TUNING.meteorMaxSpeed * 1.5, intensity);

        material.uniforms.uBrightness.value = 1.0 + intensity * 2.5 + (climax ? 3.0 : 0);

        for (let i = 0; i < meteors.current.length; i++) {
            const m = meteors.current[i];
            const mesh = meshRefs.current[i];
            if (!mesh) continue;

            if (!m.active) {
                m.spawnDelay -= delta * spawnChance;
                if (m.spawnDelay <= 0) {
                    m.speed = baseSpeed * THREE.MathUtils.randFloat(0.75, 1.35);
                    respawnMeteor(m);
                } else {
                    mesh.visible = false;
                    continue;
                }
            }

            m.progress += delta * m.speed;
            if (m.progress >= 1) {
                m.active = false;
                m.spawnDelay = THREE.MathUtils.randFloat(0.4, 1.0);
                mesh.visible = false;
                continue;
            }

            mesh.visible = true;
            // Ease-out: real streaks decelerate across their visible arc rather
            // than crossing the screen at constant speed.
            const eased = 1 - Math.pow(1 - m.progress, 2);

            scratchDir.subVectors(m.end, m.start).normalize();
            mesh.position.lerpVectors(m.start, m.end, eased);
            orientBillboardTrail(mesh, scratchDir, camera.position);

            const fadeIn = THREE.MathUtils.clamp(m.progress * 8, 0, 1);
            const fadeOut = THREE.MathUtils.clamp((1 - m.progress) * 5, 0, 1);
            const length = m.length * fadeIn * fadeOut;
            mesh.scale.set(length, ACT2_TUNING.meteorWidth * fadeIn, 1);

            // Shift so the bright head (u=1) sits at the current path point
            // instead of straddling it — the tail trails behind correctly.
            mesh.position.addScaledVector(scratchDir, -length * 0.5);
        }
    });

    return (
        <>
            {meteors.current.map((_, i) => (
                <mesh
                    key={i}
                    ref={(el) => {
                        meshRefs.current[i] = el;
                    }}
                    geometry={geometry}
                    material={material}
                    frustumCulled={false}
                />
            ))}
        </>
    );
}