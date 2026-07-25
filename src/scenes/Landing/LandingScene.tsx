import AmbientParticles from '../../components/Particles/AmbientParticles';

export default function LandingScene() {
  return (
    <group>
      {/* 
        Fog adds atmospheric depth. Particles further away will fade into the black background. 
        Args: [color, near distance, far distance]
      */}
      <fog attach="fog" args={['#050505', 2, 10]} />
      
      {/* Our optimized particle system */}
      <AmbientParticles count={2500} />
    </group>
  );
}
