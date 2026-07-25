// src/scenes/Act3_Acceptance/AcceptanceScene.tsx
import { useRef, useMemo, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { shaderMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../../hooks/useStore';
import { ACT3_PALETTE, ACT3_TUNING } from '../../utils/constants';

// ─── Simplex 3D Noise ────────────────────────────────────────────────
const SIMPLEX_NOISE_GLSL = /* glsl */ `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}

  float snoise(vec3 v){
    const vec2 C=vec2(1.0/6.0,1.0/3.0);
    const vec4 D=vec4(0.0,0.5,1.0,2.0);
    vec3 i=floor(v+dot(v,C.yyy));
    vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz);
    vec3 l=1.0-g;
    vec3 i1=min(g.xyz,l.zxy);
    vec3 i2=max(g.xyz,l.zxy);
    vec3 x1=x0-i1+C.xxx;
    vec3 x2=x0-i2+C.yyy;
    vec3 x3=x0-D.yyy;
    i=mod289(i);
    vec4 p=permute(permute(permute(
      i.z+vec4(0.0,i1.z,i2.z,1.0))
      +i.y+vec4(0.0,i1.y,i2.y,1.0))
      +i.x+vec4(0.0,i1.x,i2.x,1.0));
    float n_=0.142857142857;
    vec3 ns=n_*D.wyz-D.xzx;
    vec4 j=p-49.0*floor(p*ns.z*ns.z);
    vec4 x_=floor(j*ns.z);
    vec4 y_=floor(j-7.0*x_);
    vec4 x=x_*ns.x+ns.yyyy;
    vec4 y=y_*ns.x+ns.yyyy;
    vec4 h=1.0-abs(x)-abs(y);
    vec4 b0=vec4(x.xy,y.xy);
    vec4 b1=vec4(x.zw,y.zw);
    vec4 s0=floor(b0)*2.0+1.0;
    vec4 s1=floor(b1)*2.0+1.0;
    vec4 sh=-step(h,vec4(0.0));
    vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
    vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x);
    vec3 p1=vec3(a0.zw,h.y);
    vec3 p2=vec3(a1.xy,h.z);
    vec3 p3=vec3(a1.zw,h.w);
    vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
    p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
    vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
    m=m*m;
    return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
  }
`;

const OCEAN_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec4 uRipples[4]; 
  uniform float uRippleSpeed;
  uniform float uRippleDecay;

  varying float vHeight;
  varying float vGlow;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec2 vScreenUv;

  ${SIMPLEX_NOISE_GLSL}

  // Heavy, massive ocean swells
  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.55;
    float freq = 1.0;
    for (int i = 0; i < 3; i++) {
      value += amp * snoise(vec3(p * freq, uTime * 0.045));
      freq *= 1.9;
      amp *= 0.48;
    }
    return value;
  }

  float surfaceHeight(vec2 p) {
    // Huge amplitude, very low frequency for majestic deep-sea swells
    float h = fbm(p * 0.02) * 3.5;
    for (int i = 0; i < 4; i++) {
      vec4 r = uRipples[i];
      if (r.w > 0.5) {
        float age = uTime - r.z;
        float radius = age * uRippleSpeed;
        float d = distance(p, r.xy);
        float ring = exp(-pow((d - radius) * 0.35, 2.0)) * exp(-age * uRippleDecay);
        h += ring * 0.8; // ripples scale up slightly to match huge waves
      }
    }
    return h;
  }

  void main() {
    vec2 p = position.xy;
    float h = surfaceHeight(p);

    float eps = 0.5; // Slightly wider epsilon for smooth massive waves
    float hR = surfaceHeight(p + vec2(eps, 0.0));
    float hU = surfaceHeight(p + vec2(0.0, eps));
    vec3 tangentX = vec3(eps, 0.0, hR - h);
    vec3 tangentY = vec3(0.0, eps, hU - h);
    vec3 localNormal = normalize(cross(tangentX, tangentY));

    vec3 displaced = position + vec3(0.0, 0.0, h);
    vHeight = h;

    float rippleGlow = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 r = uRipples[i];
      if (r.w > 0.5) {
        float age = uTime - r.z;
        float radius = age * uRippleSpeed;
        float d = distance(p, r.xy);
        rippleGlow += exp(-pow((d - radius) * 0.35, 2.0)) * exp(-age * uRippleDecay);
      }
    }
    vGlow = rippleGlow;

    vWorldNormal = normalize(mat3(modelMatrix) * localNormal);
    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPosition = worldPosition.xyz;

    vec4 clipPosition = projectionMatrix * viewMatrix * worldPosition;
    vScreenUv = (clipPosition.xy / clipPosition.w) * 0.5 + 0.5;

    gl_Position = clipPosition;
  }
`;

const OCEAN_FRAGMENT = /* glsl */ `
  uniform vec3 uColorBase;
  uniform vec3 uColorTeal;
  uniform vec3 uColorWhite;
  uniform vec3 uColorCursor;
  uniform vec2 uMouse;
  uniform float uGlowRadius;
  uniform float uTime;
  uniform float uInteractionDecay;

  varying float vHeight;
  varying float vGlow;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec2 vScreenUv;

  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 normal = normalize(vWorldNormal);

    // ─── Global Surface Perturbation ───────────────────────────────────
    // Applied to the ENTIRE surface so even the dark troughs read as liquid,
    // not just the specular path. Two octaves of high-freq noise on the normal.
    float n1 = snoise(vec3(vWorldPosition.xz * 1.8, uTime * 0.8));
    float n2 = snoise(vec3(vWorldPosition.zx * 2.2, uTime * 1.1));
    vec3 perturbedNormal = normalize(normal + vec3(n1 * 0.08, 0.0, n2 * 0.08));

    // ─── Fresnel (using perturbed normal for liquid texture everywhere) ─
    // Schlick approximation with exponent 5 for physically-based water
    float fresnel = pow(1.0 - max(dot(viewDir, perturbedNormal), 0.0), 5.0);

    // ─── Shattered Specular Diamonds ───────────────────────────────────
    vec3 lightDir = normalize(vec3(0.0, 0.15, -1.0));
    vec3 halfVector = normalize(lightDir + viewDir);
    float spec = pow(max(dot(perturbedNormal, halfVector), 0.0), 512.0);
    vec3 specularColor = uColorWhite * spec * 6.0;

    // ─── Depth Absorption (Pitch-Black Troughs) ────────────────────────
    // Wave amplitude is ~3.5. Only the absolute highest 10% of crests
    // get any subsurface teal glow. Everything below is swallowed by darkness.
    float crestMask = smoothstep(2.8, 3.5, vHeight);
    // Additional height-based darkening: troughs actively absorb light
    float depthDarken = smoothstep(0.0, 2.0, max(vHeight, 0.0));
    // Base: pitch black in troughs, very slightly warmer in mid-heights
    vec3 base = uColorBase * (0.3 + depthDarken * 0.7);

    // ─── Subsurface Crest Glow ─────────────────────────────────────────
    // Teal only at the very tips of the wave crests, mimicking subsurface scattering
    base = mix(base, uColorTeal * 0.4, crestMask);

    // ─── Ambient Sky Reflection (Dark Mirror) ──────────────────────────
    // Non-specular parts of the water reflect the dark night sky, not teal.
    // Perturbed normal feeds a faux environment lookup for liquid texture in dark areas
    float skyReflect = max(dot(perturbedNormal, vec3(0.0, 1.0, 0.0)), 0.0);
    vec3 skyColor = vec3(0.005, 0.008, 0.02); // The dark night sky itself
    vec3 ambientReflection = mix(skyColor, skyColor * 2.0, skyReflect);

    // ─── Fresnel Composition ───────────────────────────────────────────
    // At grazing angles, reflect a dark sky with a subtle teal tint — NOT pure teal
    vec3 fresnelColor = mix(skyColor * 3.0, uColorTeal * 0.12, 0.3);
    vec3 surface = mix(base + ambientReflection, fresnelColor, fresnel);

    // ─── Final Composition ─────────────────────────────────────────────
    vec3 color = surface + specularColor;

    // Ethereal cursor illumination (tight, gentle, scaling down over time)
    float cursorDist = distance(vScreenUv * 2.0 - 1.0, uMouse);
    float cursorGlow = smoothstep(uGlowRadius * 0.25, 0.0, cursorDist) * uInteractionDecay;
    float rippleIntensity = vGlow * uInteractionDecay;
    
    // Very subtle color blend and brightness increase
    color = mix(color, uColorCursor * 0.15, clamp(cursorGlow * 0.15 + rippleIntensity * 0.2, 0.0, 1.0));
    float brightness = 1.0 + cursorGlow * 0.05 + rippleIntensity * 0.15;

    // Infinite Horizon Blend (Atmospheric Fade)
    float distToCam = distance(cameraPosition.xz, vWorldPosition.xz);
    
    // 1. Color Fog: Fade the water's color to pure black in the distance
    float colorFog = 1.0 - smoothstep(200.0, 1200.0, distToCam);
    vec3 finalColor = mix(vec3(0.0), color * brightness, colorFog);
    
    // 2. Alpha Fade: Smoothly melt the black water into the starry void
    float alphaFade = 1.0 - smoothstep(400.0, 2000.0, distToCam);
    float alpha = alphaFade * 0.98;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const OceanMaterial = shaderMaterial(
    {
        uTime: 0,
        uMouse: new THREE.Vector2(0, 0),
        uRipples: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()],
        uRippleSpeed: ACT3_TUNING.rippleSpeed,
        uRippleDecay: ACT3_TUNING.rippleDecay,
        uGlowRadius: ACT3_TUNING.cursorGlowRadius,
        uInteractionDecay: 1.0,
        uColorBase: new THREE.Color(ACT3_PALETTE.base),
        uColorTeal: new THREE.Color(ACT3_PALETTE.teal),
        uColorWhite: new THREE.Color(ACT3_PALETTE.white),
        uColorCursor: new THREE.Color(ACT3_PALETTE.cursor),
    },
    OCEAN_VERTEX,
    OCEAN_FRAGMENT
);

type OceanMaterialImpl = InstanceType<typeof OceanMaterial> & {
    uTime: number;
    uMouse: THREE.Vector2;
    uRipples: THREE.Vector4[];
    uInteractionDecay: number;
};


// ─── Celestial Anchor (Delicate Distant Moon) ─────────────────────────
const ANCHOR_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ANCHOR_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uColorCore;
  uniform vec3 uColorGlow;
  void main() {
    float dist = distance(vUv, vec2(0.5));
    
    // Tight exponential decay glow to kill the smog
    float glow = exp(-dist * 12.0); 
    // Crisp, delicate core
    float core = smoothstep(0.06, 0.03, dist);
    
    vec3 color = mix(uColorGlow * glow, uColorCore, core);
    float alpha = glow + core;

    gl_FragColor = vec4(color, alpha * 0.95);
  }
`;

const AnchorMaterial = shaderMaterial(
    {
        uColorCore: new THREE.Color(ACT3_PALETTE.moonCore),
        uColorGlow: new THREE.Color(ACT3_PALETTE.moonGlow),
    },
    ANCHOR_VERTEX,
    ANCHOR_FRAGMENT
);

function CelestialAnchor() {
    const material = useMemo(() => {
        const mat = new AnchorMaterial();
        mat.transparent = true;
        mat.depthWrite = false;
        mat.blending = THREE.AdditiveBlending;
        return mat;
    }, []);

    // Massively far away into the void to sell infinite scale
    return (
        <mesh position={[0, 60, -500]}>
            <planeGeometry args={[200, 200]} />
            <primitive object={material} attach="material" />
        </mesh>
    );
}

// ─── Majestic Shooting Stars (Peaceful Comets) ────────────────────────
const COMET_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const COMET_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uFade;
  void main() {
    // UV x=1 is the bright head, x=0 is the fading tail
    float alpha = smoothstep(0.0, 1.0, vUv.x) * (1.0 - abs(vUv.y - 0.5) * 2.0);
    float head = smoothstep(0.95, 1.0, vUv.x);
    vec3 color = mix(uColor, vec3(1.0), head); // white core
    
    // uFade ensures butter-smooth fade in and fade out
    gl_FragColor = vec4(color, alpha * 0.9 * uFade);
  }
`;

const CometMaterial = shaderMaterial({ uColor: new THREE.Color(ACT3_PALETTE.white), uFade: 0.0 }, COMET_VERTEX, COMET_FRAGMENT);

const COMET_DATA = [
    { startX: -260, endX: 260, startY: 100, endY: 40, z: -250, delay: 0, duration: 35 },
    { startX: 280, endX: -240, startY: 80, endY: 50, z: -270, delay: 18, duration: 45 },
];

function Comet({ data, material }: { data: any, material: any }) {
    const ref = useRef<THREE.Mesh>(null);
    const matRef = useRef<any>(null);

    useMemo(() => {
        matRef.current = material.clone();
    }, [material]);

    useFrame((state) => {
        if (!ref.current || !matRef.current) return;
        const t = state.clock.getElapsedTime();
        const cycleTime = t + data.delay;
        const progress = (cycleTime % data.duration) / data.duration;
        
        if (progress > 0.5) {
            ref.current.visible = false;
            return;
        }
        ref.current.visible = true;
        
        const p = progress * 2.0; 
        
        const ease = 0.5 - Math.cos(p * Math.PI) * 0.5;

        const currentX = THREE.MathUtils.lerp(data.startX, data.endX, ease);
        const currentY = THREE.MathUtils.lerp(data.startY, data.endY, ease);

        ref.current.position.set(currentX, currentY, data.z);
        
        const dirX = data.endX - data.startX;
        const dirY = data.endY - data.startY;
        ref.current.rotation.z = Math.atan2(dirY, dirX);

        matRef.current.uFade = Math.sin(p * Math.PI);
    });

    return (
        <mesh ref={ref}>
            <planeGeometry args={[45, 0.6]} />
            <primitive object={matRef.current} attach="material" />
        </mesh>
    );
}

function PeacefulComets() {
    const material = useMemo(() => {
        const mat = new CometMaterial();
        mat.transparent = true;
        mat.depthWrite = false;
        mat.blending = THREE.AdditiveBlending;
        return mat;
    }, []);

    return (
        <group>
            {COMET_DATA.map((data, i) => (
                <Comet key={i} data={data} material={material} />
            ))}
        </group>
    );
}

// ─── Peaceful Sky Particles ───────────────────────────────────────────
const SKY_VERTEX = /* glsl */ `
  uniform float uTime;
  attribute float aRandom;
  attribute float aSize;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    // Increased base multiplier to awaken the stars
    gl_PointSize = (280.0 * aSize / -mvPosition.z); 
    
    // Twinkle based on time and random seed
    vAlpha = sin(uTime * 1.5 + aRandom * 100.0) * 0.5 + 0.5;
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    if (length(gl_PointCoord - vec2(0.5)) > 0.5) discard;
    
    float dist = length(gl_PointCoord - vec2(0.5));
    float strength = 1.0 - (dist * 2.0); 
    
    // Emissive boost to make the stars clearly visible
    vec3 emissiveColor = uColor * 1.5;
    
    gl_FragColor = vec4(emissiveColor, vAlpha * strength);
  }
`;

const SkyMaterial = shaderMaterial(
    {
        uTime: 0,
        uColor: new THREE.Color(ACT3_PALETTE.white), // pure white for extreme depth clarity
    },
    SKY_VERTEX,
    SKY_FRAGMENT
);

type SkyMaterialImpl = InstanceType<typeof SkyMaterial> & {
    uTime: number;
};

function SkyParticles() {
    const count = 3500; 
    const { positions, randoms, sizes } = useMemo(() => {
        const pos = new Float32Array(count * 3);
        const rand = new Float32Array(count);
        const size = new Float32Array(count);
        
        for (let i = 0; i < count; i++) {
            // Full Spherical Dome Generation (The Beyond)
            const theta = Math.random() * Math.PI * 2; 
            
            // Dip aggressively into the lower half of the scene (phi > PI/2)
            // This ensures stars populate the void beneath the faded ocean horizon
            const phi = Math.random() * Math.PI * 0.7; // 0 to 126 degrees 
            
            // Render perfectly behind the moon but surrounding the ocean
            const r = 800 + Math.random() * 600; 

            pos[i * 3] = r * Math.sin(phi) * Math.cos(theta); 
            pos[i * 3 + 1] = r * Math.cos(phi); // no Y-offset clamp, let them exist naturally         
            pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta); 
            
            rand[i] = Math.random();
            
            size[i] = Math.random() > 0.85 ? Math.random() * 2.0 + 1.5 : Math.random() * 0.6 + 0.3;
        }
        return { positions: pos, randoms: rand, sizes: size };
    }, []);

    const pointsRef = useRef<THREE.Points>(null);
    
    const material = useMemo(() => {
        const mat = new SkyMaterial() as SkyMaterialImpl;
        mat.transparent = true;
        mat.depthWrite = false;
        mat.blending = THREE.AdditiveBlending;
        return mat;
    }, []);

    useFrame((state) => {
        if (!pointsRef.current) return;
        const t = state.clock.getElapsedTime();
        material.uTime = t;
        // Soft, calming planetary rotation
        pointsRef.current.rotation.y = t * 0.005;
    });

    // Rendering stars at Z-depth order allows the moon to perfectly eclipse them if needed
    // while surrounding the entire environment.
    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
                <bufferAttribute attach="attributes-aRandom" args={[randoms, 1]} />
                <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
            </bufferGeometry>
            <primitive object={material} attach="material" />
        </points>
    );
}

// ─── MAIN SCENE ───────────────────────────────────────────────────────
export default function AcceptanceScene() {
    const interactionScore = useStore((state) => state.interactionScore);
    const actStartScore = useStore((state) => state.actStartScore);
    const incrementInteraction = useStore((state) => state.incrementInteraction);

    const localScoreRef = useRef(interactionScore - actStartScore);
    localScoreRef.current = interactionScore - actStartScore;

    const rippleCursorRef = useRef(0);

    const material = useMemo(() => {
        const mat = new OceanMaterial() as OceanMaterialImpl;
        mat.toneMapped = false;
        mat.transparent = true; 
        return mat;
    }, []);

    const handleClick = useCallback(
        (e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();

            const localX = e.point.x;
            const localY = -e.point.z;

            const slot = rippleCursorRef.current % material.uRipples.length;
            material.uRipples[slot].set(localX, localY, material.uTime, 1);
            rippleCursorRef.current += 1;

            if (localScoreRef.current < ACT3_TUNING.interactionThreshold) {
                incrementInteraction();
            }
        },
        [incrementInteraction, material]
    );

    useFrame((state) => {
        material.uTime = state.clock.getElapsedTime();
        material.uMouse.set(state.pointer.x, state.pointer.y);
        
        // Post-click decay: gently fade out the cursor interaction as the scene completes
        const progress = localScoreRef.current / ACT3_TUNING.interactionThreshold;
        const targetDecay = Math.max(0.0, 1.0 - progress);
        material.uInteractionDecay = THREE.MathUtils.lerp(material.uInteractionDecay, targetDecay, 0.05);
    });

    return (
        <>
            {/* Seamless Infinite Pitch-Black Fog tuned so water vanishes seamlessly */}
            <fogExp2 attach="fog" args={[ACT3_PALETTE.fog, 0.002]} />
            <hemisphereLight args={[ACT3_PALETTE.fill, '#000000', ACT3_TUNING.hemisphereIntensity]} />

            <CelestialAnchor />
            <PeacefulComets />
            <SkyParticles />

            {/* Massive Infinite Plane lowered for grander perspective */}
            <mesh position={[0, ACT3_TUNING.oceanY, 0]} rotation={[-Math.PI / 2, 0, 0]} onClick={handleClick}>
                <planeGeometry
                    args={[ACT3_TUNING.oceanSize, ACT3_TUNING.oceanSize, ACT3_TUNING.oceanSegments, ACT3_TUNING.oceanSegments]}
                />
                <primitive object={material} attach="material" />
            </mesh>
        </>
    );
}