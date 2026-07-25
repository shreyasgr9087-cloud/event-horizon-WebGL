import { EffectComposer, Noise, Bloom } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';

export default function PostProcessing() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom 
        luminanceThreshold={0.5} 
        mipmapBlur 
        intensity={0.6} 
      />
      
      <Noise 
        premultiply 
        blendFunction={BlendFunction.SCREEN} 
        opacity={0.4} 
      />
    </EffectComposer>
  );
}
