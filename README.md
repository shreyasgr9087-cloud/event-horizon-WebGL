# Event Horizon WebGL

An interactive, cinematic WebGL experience built with React Three Fiber. This project journeys through three distinct narrative acts—Curiosity, Uncertainty, and Acceptance—using advanced rendering techniques, custom GLSL shaders, and responsive physics.

## 🌌 The Experience

### Act 1: Curiosity
A hypnotic introduction featuring a complex, obsidian-metallic geometric centerpiece orbiting above a supermassive black hole. 
- **Gravitational Physics:** Particles simulate realistic 1/r² gravity and spaghettification as they fall into the event horizon.
- **Cinematic Transition:** A dramatic, time-dilated plunge into the singularity, featuring explosive emissive geometry and a seamless event-horizon blackout.

### Act 2: Uncertainty
A tense, ethereal cosmic void.
- **Dynamic Starfield:** A custom shader drives erratic, progress-based twinkling and alpha fluctuations.
- **Meteor Showers:** Ray-marched, billboarded shooting stars that exponentially increase in speed and spawn rate.
- **Interactive Beacons:** Golden navigational nodes that respond to hover states with crisp scaling and smoothly extinguish into the void upon interaction.

### Act 3: Acceptance
A serene, infinite ocean surface reflecting a gentle moon.
- **Fluid Dynamics:** Custom vertex shaders generating majestic, rolling ocean swells.
- **Optical Realism:** Deep, light-absorbing troughs and Fresnel-based subsurface scattering.
- **Interactive Ripples:** A subtle, magnetic cursor-driven ripple effect blending seamlessly into the ambient environment.

## 🛠 Tech Stack

- **Core:** [React](https://reactjs.org/) & [Vite](https://vitejs.dev/)
- **3D Engine:** [Three.js](https://threejs.org/)
- **React Bindings:** [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber/) & [@react-three/drei](https://github.com/pmndrs/drei)
- **State Management:** [Zustand](https://github.com/pmndrs/zustand)
- **Styling:** CSS / TailwindCSS

## 🎨 Advanced WebGL Shaders

This project relies heavily on custom GLSL shaders to break free from standard Three.js materials and achieve a highly bespoke aesthetic. Here is a breakdown of the custom shaders implemented:

### 1. The Magnetic Particle System (\`AmbientParticles.tsx\`)
A dual-space shader that handles both physical displacement and visual glowing:
- **Vertex Shader:** Unprojects the user's 2D screen cursor into a 3D world-space coordinate to calculate a tight \`smoothstep\` magnetic radius. It physically displaces the vertices towards the cursor in 3D space, while simultaneously calculating a Normalized Device Coordinate (NDC) distance to scale up \`gl_PointSize\` for a glowing hover effect.
- **Fragment Shader:** Renders soft, circular alpha gradients that discard hard edges to create organic, glowing orbs.

### 2. The Singularity Accretion Disk (\`BlackHole.tsx\`)
A procedural shader simulating an event horizon.
- **Fragment Shader:** Uses layered sine waves, pseudo-random hashing, and a rotated coordinate system to generate swirling, chaotic bands of amber/orange energy. It incorporates the user's cursor position (\`uMouse\`) to dynamically warp and accelerate the accretion disk's rotation and brightness.

### 3. Dynamic Starfield & Meteor Physics (\`StarField.tsx\` & \`MeteorField.tsx\`)
- **Star Twinkle:** A time-based ambient sine wave offset by a randomized \`vSeed\` per vertex. As the user progresses through Act 2, the \`uProgress\` uniform exponentially scales the speed and introduces a jagged, chaotic hash function to simulate a fraying, unstable sky.
- **Meteor Trails:** Utilizes \`AdditiveBlending\` with a fragment shader that maps a gradient from the head color to the tail color based on \`uv.x\`, alongside a parabolic fade for the edges. 

### 4. Majestic Ocean Swells (\`AcceptanceScene.tsx\`)
- **Vertex Shader:** Layers multiple low-frequency and high-frequency Gerstner wave functions to create a physically plausible, rolling ocean surface.
- **Fragment Shader:** Evaluates steepness and normals to generate subsurface scattering at the peaks and deep, light-absorbing shadows in the troughs, accented by localized magnetic cursor ripples.

## 🚀 Quick Start

Ensure you have [Node.js](https://nodejs.org/) installed. *(Note: This project uses `package.json` for dependency management instead of a Python-style `requirements.txt`.)*

1. **Clone the repository**
   \`\`\`bash
   git clone https://github.com/shreyasgr9087-cloud/event-horizon-WebGL.git
   cd event-horizon-WebGL
   \`\`\`

2. **Install dependencies**
   \`\`\`bash
   npm install
   \`\`\`

3. **Start the development server**
   \`\`\`bash
   npm run dev
   \`\`\`

4. **Build for production**
   \`\`\`bash
   npm run build
   \`\`\`

## ✍️ Authors

- **Shreyas** - [shreyasgr9087-cloud](https://github.com/shreyasgr9087-cloud)
