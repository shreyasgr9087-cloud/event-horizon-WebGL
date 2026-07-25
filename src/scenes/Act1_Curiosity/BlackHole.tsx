// src/scenes/Act1_Curiosity/BlackHole.tsx
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { shaderMaterial } from '@react-three/drei';
import * as THREE from 'three';

// ─── Black Hole Position (shared with other Act 1 components) ─────────
export const BLACK_HOLE_POS = new THREE.Vector3(0, -1.5, -25);
export const BLACK_HOLE_RADIUS = 2.2;

// ─── Accretion Disk Shader ────────────────────────────────────────────
const DISK_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DISK_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uBrightness;
  uniform vec2 uMouse;

  // Simple 2D noise for accretion swirl
  vec2 hash(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(dot(hash(i), f),
                   dot(hash(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
               mix(dot(hash(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
                   dot(hash(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered);
    float angle = atan(centered.y, centered.x);

    // Ring band: bright between inner and outer radius
    float inner = 0.08;
    float outer = 0.48;
    float ringMask = smoothstep(inner, inner + 0.06, dist) * (1.0 - smoothstep(outer - 0.08, outer, dist));

    // Mouse influence
    float cursorInfluence = length(uMouse) * 0.8;
    
    // Swirling noise — massively slowed down for a heavy, hypnotic plasma feel
    float swirl = noise(vec2(angle * 3.0 + uTime * (0.08 + uBrightness * 0.05 + cursorInfluence * 0.1), dist * 12.0 - uTime * 0.1));
    float swirl2 = noise(vec2(angle * 5.0 - uTime * (0.12 + uBrightness * 0.04 + cursorInfluence * 0.08), dist * 8.0 + uTime * 0.06));

    float intensity = ringMask * (0.6 + swirl * 0.3 + swirl2 * 0.2);

    // Color: warm amber/orange core fading to deep red at edges
    vec3 innerColor = vec3(1.0, 0.75, 0.3);  // bright amber
    vec3 outerColor = vec3(0.8, 0.2, 0.05);  // deep red/orange
    float colorT = smoothstep(inner, outer, dist);
    vec3 diskColor = mix(innerColor, outerColor, colorT);

    // Emission scales with brightness uniform and cursor
    float emission = intensity * (0.8 + uBrightness * 1.5 + cursorInfluence * 1.5);

    // Singularity mask — pure black center
    float singularity = 1.0 - smoothstep(0.0, inner + 0.02, dist);

    vec3 finalColor = diskColor * emission;
    float alpha = max(intensity * emission, singularity);
    // Kill the singularity center to pure black
    finalColor = mix(finalColor, vec3(0.0), singularity);

    gl_FragColor = vec4(finalColor, alpha * 0.95);
  }
`;

const DiskMaterial = shaderMaterial(
  { uTime: 0, uBrightness: 0, uMouse: new THREE.Vector2() },
  DISK_VERTEX,
  DISK_FRAGMENT
);

type DiskMaterialImpl = InstanceType<typeof DiskMaterial> & {
  uTime: number;
  uBrightness: number;
  uMouse: THREE.Vector2;
};

export default function BlackHole({ brightness = 0 }: { brightness: number }) {
  const diskRef = useRef<any>(null);

  const material = useMemo(() => {
    const mat = new DiskMaterial() as DiskMaterialImpl;
    mat.transparent = true;
    mat.depthWrite = false;
    mat.blending = THREE.AdditiveBlending;
    mat.side = THREE.DoubleSide;
    return mat;
  }, []);

  useFrame((state) => {
    material.uTime = state.clock.getElapsedTime();
    material.uBrightness = brightness;
    material.uMouse.lerp(state.pointer, 0.05);
  });

  return (
    <group position={[BLACK_HOLE_POS.x, BLACK_HOLE_POS.y, BLACK_HOLE_POS.z]}>
      {/* Pure black singularity sphere — absorbs all light behind it */}
      <mesh>
        <sphereGeometry args={[BLACK_HOLE_RADIUS, 32, 32]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Accretion disk — slightly tilted for the Interstellar look */}
      <mesh ref={diskRef} rotation={[Math.PI / 2.6, 0, 0]}>
        <planeGeometry args={[26, 26]} />
        <primitive object={material} attach="material" />
      </mesh>
    </group>
  );
}
