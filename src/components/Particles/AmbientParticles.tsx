import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const VERTEX_SHADER = `
  attribute vec3 aOriginalPosition;
  uniform vec3 uMouse;
  uniform vec2 uPointer;
  uniform float uPixelRatio;
  uniform float uSize;
  
  void main() {
      // 1. Get original world position (includes ambient rotation)
      vec4 worldOrig = modelMatrix * vec4(aOriginalPosition, 1.0);
      
      // 2. Distance to mouse cursor in world space for magnetic pull
      float worldDist = distance(worldOrig.xyz, uMouse);
      
      // 3. Subtle Elastic Magnetic Displacement
      // Tight influence radius (3.0 units), gentle pull (0.4 units max)
      float pull = smoothstep(3.0, 0.0, worldDist) * 0.4;
      vec3 dir = worldDist > 0.001 ? normalize(uMouse - worldOrig.xyz) : vec3(0.0);
      
      // Apply displacement
      vec3 finalWorld = worldOrig.xyz + dir * pull;
      
      // 4. View & Projection
      vec4 mvPosition = viewMatrix * vec4(finalWorld, 1.0);
      vec4 projected = projectionMatrix * mvPosition;
      
      // 5. Restore screen-space NDC glow/expansion effect
      vec2 ndc = projected.xy / projected.w;
      float screenDist = distance(ndc, uPointer);
      
      // Smoothly scale up particles within a 0.2 screen radius
      float hover = 1.0 - smoothstep(0.0, 0.2, screenDist);
      
      float baseSize = uSize * uPixelRatio * (300.0 / max(-mvPosition.z, 1.0));
      
      // Expand up to 2.5x larger based on proximity
      gl_PointSize = baseSize * (1.0 + hover * 1.5);
      gl_Position = projected;
  }
`;

const FRAGMENT_SHADER = `
  uniform vec3 uColor;
  void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float dist = length(uv);
      if (dist > 0.5) discard;
      // Soft circular edge, capping out at the original 0.4 opacity
      float alpha = smoothstep(0.5, 0.1, dist) * 0.4;
      gl_FragColor = vec4(uColor, alpha);
  }
`;

interface AmbientParticlesProps {
  count?: number;
}

export default function AmbientParticles({ count = 2000 }: AmbientParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const particlesPosition = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 15; // X axis spread
      positions[i * 3 + 1] = (Math.random() - 0.5) * 15; // Y axis spread
      positions[i * 3 + 2] = (Math.random() - 0.5) * 15; // Z axis spread
    }
    return positions;
  }, [count]);

  const uniforms = useMemo(() => ({
    uMouse: { value: new THREE.Vector3(9999, 9999, 9999) },
    uPointer: { value: new THREE.Vector2(-999, -999) },
    uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.5) : 1 },
    uSize: { value: 0.04 }, // Tuned to match original 0.02 world size
    uColor: { value: new THREE.Color('#ffffff') }
  }), []);

  // Pre-allocate scratch vectors for unproject math to avoid GC overhead
  const scratchVec = useMemo(() => new THREE.Vector3(), []);
  const scratchPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const time = state.clock.getElapsedTime();
    pointsRef.current.rotation.y = time * 0.05;
    pointsRef.current.rotation.x = Math.sin(time * 0.05) * 0.02;

    const material = pointsRef.current.material as THREE.ShaderMaterial;
    if (material && material.uniforms) {
        // Feed the normalized pointer coordinates directly to the shader for NDC expansion
        material.uniforms.uPointer.value.copy(state.pointer);

        // Project 2D screen pointer to 3D world space at Z=0 plane for magnetic pull
        scratchVec.set(state.pointer.x, state.pointer.y, 0.5);
        scratchVec.unproject(state.camera);
        scratchVec.sub(state.camera.position).normalize();
        
        // Find intersection along the camera ray with Z=0
        const distance = -state.camera.position.z / scratchVec.z;
        scratchPos.copy(state.camera.position).add(scratchVec.multiplyScalar(distance));
        
        material.uniforms.uMouse.value.copy(scratchPos);
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[particlesPosition, 3]}
        />
        <bufferAttribute
          attach="attributes-aOriginalPosition"
          args={[particlesPosition, 3]}
        />
      </bufferGeometry>
      <shaderMaterial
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
