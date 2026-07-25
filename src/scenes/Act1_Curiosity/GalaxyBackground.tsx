// src/scenes/Act1_Curiosity/GalaxyBackground.tsx
import { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ACT1_GALAXY, ACT1_TUNING } from '../../utils/constants';
import { BLACK_HOLE_POS, BLACK_HOLE_RADIUS } from './BlackHole';
import { useStore } from '../../hooks/useStore';

const VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute float aFlare;
  attribute float aOpacity;
  attribute vec3 aVelocity;
  
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uMaxPixelSize;
  uniform float uFlareBoost;
  
  varying vec3 vColor;
  varying float vFlare;
  varying float vOpacity;
  varying vec2 vVelocityScreen;

  void main() {
    vColor = color;
    vFlare = aFlare;
    vOpacity = aOpacity;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Calculate screen-space velocity direction for spaghettification stretch
    vec4 mvNext = modelViewMatrix * vec4(position + aVelocity, 1.0);
    vec4 pNext = projectionMatrix * mvNext;
    vVelocityScreen = (pNext.xy / pNext.w) - (gl_Position.xy / gl_Position.w);

    float perspectiveSize = uSize * aScale * uPixelRatio * (300.0 / -mvPosition.z);
    float boosted = perspectiveSize * (1.0 + aFlare * uFlareBoost);
    gl_PointSize = clamp(boosted, 1.0, uMaxPixelSize * (1.0 + aFlare * 0.6));
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vFlare;
  varying float vOpacity;
  varying vec2 vVelocityScreen;

  void main() {
    vec2 velDir = normalize(vVelocityScreen);
    if (length(vVelocityScreen) < 0.000001) {
      velDir = vec2(0.0, 1.0);
    }
    
    // Rotate point coordinates to align with screen-space velocity
    float c = velDir.y;
    float s = -velDir.x;
    mat2 rot = mat2(c, -s, s, c);
    
    vec2 centered = gl_PointCoord - vec2(0.5);
    centered = rot * centered;
    
    // Compress perpendicular to velocity to stretch ALONG velocity (spaghettification)
    // As vFlare approaches 1 (near event horizon), stretch dramatically
    centered.x *= 1.0 + (vFlare * 3.5); 

    float d = length(centered);
    float strength = smoothstep(0.5, 0.1, d);

    vec3 flareColor = mix(vColor, vec3(1.0), vFlare * 0.85);
    float alpha = strength * (1.0 + vFlare * 1.5) * vOpacity;
    gl_FragColor = vec4(flareColor, min(alpha, 1.0));
  }
`;

function pickNewColor() {
  const chance = Math.random();
  if (chance < 0.4) return new THREE.Color('#FFFFFF'); // 40% Brilliant White
  if (chance < 0.7) return new THREE.Color('#8AB4F8'); // 30% Soft Cosmic Blue
  if (chance < 0.9) return new THREE.Color('#FFB74D'); // 20% Warm Amber/Orange
  return new THREE.Color('#E57373'); // 10% Deep Red/Ruby
}

function sampleMainFieldPosition(target: THREE.Vector3) {
  const { depthNear, depthFar, fieldRadiusNear, fieldRadiusFar } = ACT1_GALAXY;
  let z = 0, r = 0, angle = 0, x = 0, y = 0;
  let valid = false;
  while (!valid) {
    z = THREE.MathUtils.lerp(depthNear, depthFar, Math.random());
    const depthFactor = (z - depthNear) / (depthFar - depthNear);
    const maxR = THREE.MathUtils.lerp(fieldRadiusNear, fieldRadiusFar, depthFactor);
    r = Math.sqrt(Math.random()) * maxR;
    angle = Math.random() * Math.PI * 2;
    x = Math.cos(angle) * r;
    y = Math.sin(angle) * r * 0.6;
    
    // Exclusion check: don't spawn right between camera (z=15) and centerpiece (z=0)
    if (z > -5 && z < 16 && (x * x + y * y) < 36) {
        continue;
    }
    valid = true;
  }
  target.set(x, y, z);
}

function sampleForegroundPosition(target: THREE.Vector3) {
  const { foregroundRadius, foregroundZNear, foregroundZFar } = ACT1_GALAXY;
  let z = 0, r = 0, angle = 0, x = 0, y = 0;
  let valid = false;
  while (!valid) {
    r = Math.sqrt(Math.random()) * foregroundRadius;
    angle = Math.random() * Math.PI * 2;
    z = THREE.MathUtils.lerp(foregroundZNear, foregroundZFar, Math.random());
    x = Math.cos(angle) * r;
    y = Math.sin(angle) * r * 0.6;
    
    if (z > -5 && z < 16 && (x * x + y * y) < 36) {
        continue;
    }
    valid = true;
  }
  target.set(x, y, z);
}

const scratchSpawn = new THREE.Vector3();

export default function GalaxyBackground() {
  const pointsRef = useRef<THREE.Points>(null);
  const { gl } = useThree();

  const { positions, colors, scales, flares, opacities, velocities, speedMultipliers, total, starCount } = useMemo(() => {
    const { starCount, foregroundCount, foregroundSize } = ACT1_GALAXY;
    const total = starCount + foregroundCount;

    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const scales = new Float32Array(total);
    const flares = new Float32Array(total);
    const opacities = new Float32Array(total);
    const velocities = new Float32Array(total * 3);
    const speedMultipliers = new Float32Array(total);

    const tmp = new THREE.Vector3();

    for (let i = 0; i < starCount; i++) {
      sampleMainFieldPosition(tmp);
      positions[i * 3] = tmp.x;
      positions[i * 3 + 1] = tmp.y;
      positions[i * 3 + 2] = tmp.z;

      const c = pickNewColor();
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      scales[i] = Math.random() * 0.7 + 0.3;
      speedMultipliers[i] = 0.4 + Math.random() * 1.2;
      opacities[i] = 1.0;
    }

    for (let i = 0; i < foregroundCount; i++) {
      const idx = starCount + i;
      sampleForegroundPosition(tmp);
      positions[idx * 3] = tmp.x;
      positions[idx * 3 + 1] = tmp.y;
      positions[idx * 3 + 2] = tmp.z;

      const c = pickNewColor();
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;

      scales[idx] = (Math.random() * 0.5 + 0.5) * (foregroundSize / ACT1_GALAXY.size);
      speedMultipliers[idx] = 0.4 + Math.random() * 1.2;
      opacities[idx] = 1.0;
    }

    return { positions, colors, scales, flares, opacities, velocities, speedMultipliers, total, starCount };
  }, []);

  const uniforms = useMemo(
    () => ({
      uSize: { value: ACT1_GALAXY.size },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
      uMaxPixelSize: { value: ACT1_GALAXY.maxPixelSize },
      uFlareBoost: { value: ACT1_GALAXY.flareBoost as number },
    }),
    [gl]
  );

  const score = useStore((state: any) => state.interactionScore);
  const climaxTimer = useRef(0);

  useFrame((_, delta) => {
    const points = pointsRef.current;
    if (!points) return;

    if (score >= ACT1_TUNING.interactionThreshold) {
      climaxTimer.current += delta;
      let climaxBoost = 0;
      if (climaxTimer.current > 2.5) {
         // SWALLOW_TOTAL_DURATION is 2.2 in CuriosityScene
         const p = (climaxTimer.current - 2.5) / 2.2;
         climaxBoost = Math.pow(Math.min(p, 1), 3) * 15.0; // Exponentially bright boom!
      }
      uniforms.uFlareBoost.value = ACT1_GALAXY.flareBoost + climaxBoost;
    }

    const posAttr = points.geometry.attributes.position as THREE.BufferAttribute;
    const flareAttr = points.geometry.attributes.aFlare as THREE.BufferAttribute;
    const opacityAttr = points.geometry.attributes.aOpacity as THREE.BufferAttribute;
    const velAttr = points.geometry.attributes.aVelocity as THREE.BufferAttribute;
    
    const { flareDecay, fieldRadiusFar, foregroundRadius } = ACT1_GALAXY;

    const dt = Math.min(delta, 0.05);

    for (let i = 0; i < total; i++) {
      const i3 = i * 3;
      const px = positions[i3];
      const py = positions[i3 + 1];
      const pz = positions[i3 + 2];

      const dx = BLACK_HOLE_POS.x - px;
      const dy = BLACK_HOLE_POS.y - py;
      const dz = BLACK_HOLE_POS.z - pz;
      const distSq = dx * dx + dy * dy + dz * dz;
      const dist = Math.sqrt(distSq);

      if (dist <= BLACK_HOLE_RADIUS) {
        flares[i] = 0;
        velocities[i3] = velocities[i3 + 1] = velocities[i3 + 2] = 0;
        if (i < starCount) sampleMainFieldPosition(scratchSpawn);
        else sampleForegroundPosition(scratchSpawn);
        positions[i3] = scratchSpawn.x;
        positions[i3 + 1] = scratchSpawn.y;
        positions[i3 + 2] = scratchSpawn.z;
        continue;
      }

      // Spaghettification flare and stretch right before entering the event horizon
      if (dist <= BLACK_HOLE_RADIUS * 2.5) {
        flares[i] = 1;
      }

      const invDist = 1 / dist;
      const dirx = dx * invDist;
      const diry = dy * invDist;
      const dirz = dz * invDist;

      // 1/r^2 Gravitational Acceleration
      const G = 250.0;
      const force = G / (distSq + 10.0);
      
      velocities[i3] += dirx * force * dt;
      velocities[i3 + 1] += diry * force * dt;
      velocities[i3 + 2] += dirz * force * dt;

      // Tangential Swirl Force — creating a natural inward spiral curve
      const tangRawX = -dirz;
      const tangRawZ = dirx;
      const tangLen = Math.sqrt(tangRawX * tangRawX + tangRawZ * tangRawZ) || 1;
      const tangx = tangRawX / tangLen;
      const tangz = tangRawZ / tangLen;

      const swirlForce = 80.0 / (dist + 5.0);
      velocities[i3] += tangx * swirlForce * dt;
      velocities[i3 + 2] += tangz * swirlForce * dt;

      velocities[i3] *= 0.985;
      velocities[i3 + 1] *= 0.985;
      velocities[i3 + 2] *= 0.985;

      const speedMult = speedMultipliers[i];
      positions[i3] += velocities[i3] * speedMult * dt;
      positions[i3 + 1] += velocities[i3 + 1] * speedMult * dt;
      positions[i3 + 2] += velocities[i3 + 2] * speedMult * dt;

      const spawnRadius = i < starCount ? fieldRadiusFar : foregroundRadius;
      let opacity = 1.0;
      
      // Fade in from outer spawn edge
      if (dist > spawnRadius * 0.8) {
          opacity = 1.0 - (dist - spawnRadius * 0.8) / (spawnRadius * 0.2);
      }
      
      // Smoothly fade to 0.0 as it crosses the event horizon
      if (dist < BLACK_HOLE_RADIUS * 1.5) {
          opacity = THREE.MathUtils.smoothstep(dist, BLACK_HOLE_RADIUS, BLACK_HOLE_RADIUS * 1.5);
      }
      
      opacities[i] = THREE.MathUtils.clamp(opacity, 0, 1);
      flares[i] *= flareDecay;
    }

    posAttr.needsUpdate = true;
    flareAttr.needsUpdate = true;
    opacityAttr.needsUpdate = true;
    velAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
        <bufferAttribute attach="attributes-aFlare" args={[flares, 1]} />
        <bufferAttribute attach="attributes-aOpacity" args={[opacities, 1]} />
        <bufferAttribute attach="attributes-aVelocity" args={[velocities, 3]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexColors
      />
    </points>
  );
}