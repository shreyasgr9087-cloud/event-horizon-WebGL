// src/scenes/Act1_Curiosity/CuriosityScene.tsx
import { useRef, useCallback, useMemo, useLayoutEffect } from 'react';
import type { MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';
import SceneLighting from '../../components/Lighting/SceneLighting';
import GalaxyBackground from './GalaxyBackground';
import BlackHole, { BLACK_HOLE_POS } from './BlackHole';
import { useStore } from '../../hooks/useStore';
import { ACT1_PALETTE, ACT1_TUNING, ACT1_LIGHTS } from '../../utils/constants';

// The swallow cinematic's own timing — tightly coupled to this one effect,
// so kept local rather than in constants.ts (same precedent as GLASS_PROPS above).
const SWALLOW_STRETCH_DURATION = 1.2;
const SWALLOW_COLLAPSE_DURATION = 1.0;
const SWALLOW_TOTAL_DURATION = SWALLOW_STRETCH_DURATION + SWALLOW_COLLAPSE_DURATION;

function smoothProgress(elapsed: number, start: number, end: number): number {
    const t = THREE.MathUtils.clamp((elapsed - start) / (end - start), 0, 1);
    return t * t * (3 - 2 * t);
}

interface ReactiveRefs {
    hoverValue: MutableRefObject<number>;
    pulseValue: MutableRefObject<number>;
}

type Axis = 'x' | 'y' | 'z';

function CoreGlow({ hoverValue, pulseValue }: ReactiveRefs) {
    const materialRef = useRef<THREE.MeshStandardMaterial>(null);

    useFrame(() => {
        if (!materialRef.current) return;
        const boost = 1 + hoverValue.current * 1.2 + pulseValue.current * 2.2;
        materialRef.current.emissiveIntensity = boost;
    });

    return (
        <mesh>
            <icosahedronGeometry args={[ACT1_TUNING.coreRadius, 2]} />
            <meshStandardMaterial
                ref={materialRef}
                color="#1a0e04"
                emissive={ACT1_TUNING.coreColor}
                emissiveIntensity={1}
                toneMapped={false}
                roughness={0.4}
            />
        </mesh>
    );
}

function GyroRing({
    radius,
    tube,
    tilt,
    spinAxis,
    spinSpeed,
    pulseValue,
}: {
    radius: number;
    tube: number;
    tilt: [number, number, number];
    spinAxis: Axis;
    spinSpeed: number;
    pulseValue: MutableRefObject<number>;
}) {
    const meshRef = useRef<THREE.Mesh>(null);
    const material = useMemo(() => new THREE.MeshStandardMaterial({
        color: '#020202',
        metalness: 1.0,
        roughness: 0.1,
        envMapIntensity: 3.0,
        emissive: '#ffffff',
        emissiveIntensity: 0.0
    }), []);

    useLayoutEffect(() => {
        meshRef.current?.rotation.set(tilt[0], tilt[1], tilt[2]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useFrame((_, delta) => {
        if (!meshRef.current) return;
        const speedKick = 1 + pulseValue.current * 1.6;
        meshRef.current.rotation[spinAxis] += delta * spinSpeed * speedKick;
        material.emissiveIntensity = pulseValue.current * 3.0; // Glows brightly during clicks and climax
    });

    return (
        <mesh ref={meshRef}>
            <torusGeometry args={[radius, tube, ACT1_TUNING.ringTubeRadialSegments, ACT1_TUNING.ringTubeSegments]} />
            <primitive object={material} attach="material" />
        </mesh>
    );
}

function LatticeShell({ pulseValue }: { pulseValue: MutableRefObject<number> }) {
    const meshRef = useRef<THREE.Group>(null);

    const edges = useMemo(() => {
        const geo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(ACT1_TUNING.latticeRadius, 1));
        const pos = geo.attributes.position;
        const edgesList = [];
        for (let i = 0; i < pos.count; i += 2) {
            const start = new THREE.Vector3().fromBufferAttribute(pos, i);
            const end = new THREE.Vector3().fromBufferAttribute(pos, i + 1);
            edgesList.push({ start, end, distance: start.distanceTo(end) });
        }
        return edgesList;
    }, []);

    const material = useMemo(() => new THREE.MeshStandardMaterial({
        color: '#020202',
        metalness: 1.0,
        roughness: 0.1,
        envMapIntensity: 3.0,
        emissive: '#ffffff',
        emissiveIntensity: 0.0
    }), []);

    useFrame((_, delta) => {
        if (!meshRef.current) return;
        const speedKick = 1 + pulseValue.current * 1.2;
        meshRef.current.rotation.y += delta * ACT1_TUNING.latticeSpinSpeed * speedKick;
        meshRef.current.rotation.x += delta * ACT1_TUNING.latticeSpinSpeed * 0.4 * speedKick;
        material.emissiveIntensity = pulseValue.current * 3.0;
    });

    return (
        <group ref={meshRef}>
            {edges.map((edge, i) => {
                const position = edge.start.clone().lerp(edge.end, 0.5);
                const quaternion = new THREE.Quaternion().setFromUnitVectors(
                    new THREE.Vector3(0, 1, 0),
                    edge.end.clone().sub(edge.start).normalize()
                );
                return (
                    <mesh key={i} position={position} quaternion={quaternion}>
                        <cylinderGeometry args={[0.025, 0.025, edge.distance, 5]} />
                        <primitive object={material} attach="material" />
                    </mesh>
                );
            })}
        </group>
    );
}

function Centerpiece({ hoverValue, pulseValue }: ReactiveRefs) {
    return (
        <>
            <CoreGlow hoverValue={hoverValue} pulseValue={pulseValue} />

            <GyroRing radius={1.3} tube={0.075} tilt={[Math.PI / 2.4, 0, 0]} spinAxis="y" spinSpeed={0.09} pulseValue={pulseValue} />
            <GyroRing radius={1.85} tube={0.06} tilt={[0.4, Math.PI / 3, 0.2]} spinAxis="x" spinSpeed={-0.07} pulseValue={pulseValue} />
            <GyroRing radius={2.35} tube={0.05} tilt={[-0.6, 0.1, Math.PI / 6]} spinAxis="z" spinSpeed={0.055} pulseValue={pulseValue} />

            <LatticeShell pulseValue={pulseValue} />
        </>
    );
}

export default function CuriosityScene() {
    const interactionScore = useStore((state) => state.interactionScore);
    const incrementInteraction = useStore((state) => state.incrementInteraction);
    const nextAct = useStore((state) => state.nextAct);

    const groupRef = useRef<THREE.Group>(null);
    const hoverTarget = useRef(0);
    const hoverValue = useRef(0);
    const pulseValue = useRef(0);
    const scaleTarget = useRef(0.85); // Scaled down by 15%

    const blackoutMeshRef = useRef<THREE.Mesh>(null);
    const blackoutMaterialRef = useRef<THREE.MeshBasicMaterial>(null);

    const sceneGroupRef = useRef<THREE.Group>(null);

    // Mirrors the reactive `interactionScore` for use inside useFrame/handleClick
    const scoreRef = useRef(interactionScore);
    scoreRef.current = interactionScore;

    const swallowTriggered = useRef(false);
    const swallowTimer = useRef(0);
    const swallowElapsed = useRef(0);
    const hasAdvanced = useRef(false);

    const brightness = Math.min(interactionScore / ACT1_TUNING.interactionThreshold, 1);

    const handlePointerOver = useCallback(() => {
        hoverTarget.current = 1;
        scaleTarget.current = ACT1_TUNING.hoverScale * 0.85;
    }, []);

    const handlePointerOut = useCallback(() => {
        hoverTarget.current = 0;
        scaleTarget.current = 0.85;
    }, []);

    const handleClick = useCallback(() => {
        if (scoreRef.current >= ACT1_TUNING.interactionThreshold) return;
        pulseValue.current = ACT1_TUNING.clickPulseStrength;
        incrementInteraction();
    }, [incrementInteraction]);

    useFrame((state, delta) => {
        if (!groupRef.current) return;

        if (!swallowTriggered.current && scoreRef.current >= ACT1_TUNING.interactionThreshold) {
            swallowTimer.current += delta;
            if (swallowTimer.current > 2.5) { // Wait 2.5s for the final quote to be read
                swallowTriggered.current = true;
            }
        }

        // ─── The Singularity Swallow ───────────────────────────────────
        if (swallowTriggered.current) {
            if (hasAdvanced.current) {
                // Keep pinning the blackout overlay while waiting for setTimeout
                if (blackoutMeshRef.current) {
                    const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(state.camera.quaternion);
                    blackoutMeshRef.current.position.copy(state.camera.position).add(camDir.multiplyScalar(0.2));
                    blackoutMeshRef.current.quaternion.copy(state.camera.quaternion);
                }
                return;
            }

            swallowElapsed.current += delta;
            const t = swallowElapsed.current;
            const plungeProgress = smoothProgress(t, 0, SWALLOW_TOTAL_DURATION);

            // Explosive brightness boom as we cross the horizon
            pulseValue.current = plungeProgress * 25.0;

            // Plunge camera and centerpiece on an exponential ease-in for a slow start and violent snap
            const easeInPlunge = Math.pow(plungeProgress, 3);

            groupRef.current.position.lerp(BLACK_HOLE_POS, easeInPlunge);
            state.camera.position.lerpVectors(new THREE.Vector3(0, 0, 15), BLACK_HOLE_POS, easeInPlunge);

            if (blackoutMaterialRef.current) {
                // Fade to pure black rapidly as it crosses the event horizon
                blackoutMaterialRef.current.opacity = Math.pow(plungeProgress, 5); 
            }
            if (blackoutMeshRef.current) {
                // Pin blackout overlay exactly in front of the moving camera
                const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(state.camera.quaternion);
                blackoutMeshRef.current.position.copy(state.camera.position).add(camDir.multiplyScalar(0.2));
                blackoutMeshRef.current.quaternion.copy(state.camera.quaternion);
            }

            if (t < SWALLOW_STRETCH_DURATION) {
                // Gravitational stretch — elongates on Y/Z, compresses on X.
                const st = smoothProgress(t, 0, SWALLOW_STRETCH_DURATION);
                groupRef.current.scale.set(
                    THREE.MathUtils.lerp(0.85, 0.45, st),
                    THREE.MathUtils.lerp(0.85, 2.0, st),
                    THREE.MathUtils.lerp(0.85, 2.0, st)
                );
            } else if (t < SWALLOW_TOTAL_DURATION) {
                // Collapse — eased-in so it accelerates into the singularity.
                const raw = smoothProgress(t, SWALLOW_STRETCH_DURATION, SWALLOW_TOTAL_DURATION);
                const ct = raw * raw;
                groupRef.current.scale.set(
                    THREE.MathUtils.lerp(0.45, 0, ct),
                    THREE.MathUtils.lerp(2.0, 0, ct),
                    THREE.MathUtils.lerp(2.0, 0, ct)
                );
            } else {
                hasAdvanced.current = true;
                
                // Hide ALL scene geometry to guarantee absolutely no lingering visual artifacts/flashes
                if (sceneGroupRef.current) sceneGroupRef.current.visible = false;
                groupRef.current.visible = false;
                if (blackoutMaterialRef.current) blackoutMaterialRef.current.opacity = 1;
                
                // Wait 600ms in pure blackness before calling nextAct
                setTimeout(() => {
                    // Reset camera safely for Act 2 before unmounting
                    state.camera.position.set(0, 0, 15);
                    nextAct();
                }, 600);
            }
            return;
        }

        // ─── Normal — hover/pointer/idle-spin + the fall toward the horizon ───
        const t = state.clock.getElapsedTime();

        pulseValue.current *= ACT1_TUNING.clickPulseDecay;
        hoverValue.current = THREE.MathUtils.lerp(hoverValue.current, hoverTarget.current, ACT1_TUNING.scaleLerpSpeed);

        const targetRotY = state.pointer.x * ACT1_TUNING.pointerMaxAngle;
        const targetRotX = -state.pointer.y * ACT1_TUNING.pointerMaxAngle;

        groupRef.current.rotation.y = THREE.MathUtils.lerp(
            groupRef.current.rotation.y,
            targetRotY + t * ACT1_TUNING.idleSpinSpeed,
            ACT1_TUNING.pointerLerpSpeed
        );
        groupRef.current.rotation.x = THREE.MathUtils.lerp(
            groupRef.current.rotation.x,
            targetRotX,
            ACT1_TUNING.pointerLerpSpeed
        );

        const targetScale = scaleTarget.current + pulseValue.current * 0.1;
        const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, ACT1_TUNING.scaleLerpSpeed);
        groupRef.current.scale.setScalar(nextScale);

        // Clicks 1-5 pull it steadily toward the event horizon; score 6 lands
        // it nearly at BLACK_HOLE_POS just as the swallow triggers.
        // Centerpiece starts at Y=2.0 (upper viewport) to avoid overlapping the black hole.
        const rawProgress = scoreRef.current / ACT1_TUNING.interactionThreshold;
        const targetPosX = THREE.MathUtils.lerp(0, BLACK_HOLE_POS.x, rawProgress);
        const targetPosY = THREE.MathUtils.lerp(2.0, BLACK_HOLE_POS.y, rawProgress);
        const targetPosZ = THREE.MathUtils.lerp(0, BLACK_HOLE_POS.z, rawProgress);

        groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetPosX, ACT1_TUNING.fallLerpSpeed);
        groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetPosY, ACT1_TUNING.fallLerpSpeed);
        groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetPosZ, ACT1_TUNING.fallLerpSpeed);
    });

    return (
        <>
            <fog attach="fog" args={[ACT1_PALETTE.fog, 12, 42]} />
            <Environment preset="night" background={false} />

            <group ref={sceneGroupRef}>
                <SceneLighting
                    lightColor={ACT1_PALETTE.light}
                    fillColor={ACT1_PALETTE.fill}
                    count={ACT1_LIGHTS.count}
                    radius={ACT1_LIGHTS.radius}
                    height={ACT1_LIGHTS.height}
                    speed={ACT1_LIGHTS.speed}
                    intensity={ACT1_LIGHTS.intensity}
                    fillIntensity={ACT1_LIGHTS.fillIntensity}
                />
                <BlackHole brightness={brightness} />
                <GalaxyBackground />
            </group>

            {/* Event Horizon Blackout Overlay */}
            <mesh ref={blackoutMeshRef} position={[0, 0, 14.8]}>
                <planeGeometry args={[50, 50]} />
                <meshBasicMaterial ref={blackoutMaterialRef} color="black" transparent opacity={0} depthTest={false} />
            </mesh>

            <group ref={groupRef}>
                <mesh onPointerOver={handlePointerOver} onPointerOut={handlePointerOut} onClick={handleClick}>
                    <sphereGeometry args={[2.0, 16, 16]} />
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>

                <Centerpiece hoverValue={hoverValue} pulseValue={pulseValue} />
            </group>
        </>
    );
}