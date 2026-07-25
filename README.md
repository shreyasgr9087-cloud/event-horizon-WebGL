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
