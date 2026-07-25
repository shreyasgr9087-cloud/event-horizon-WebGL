import { useAudio } from '../../hooks/useAudio';

export default function AudioController() {
  // This headless component mounts at the root level to initialize the global audio hook
  // and keep it alive across the entire application lifecycle.
  useAudio();
  return null;
}
