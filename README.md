# KKK Nexus — Interactive 3D Metaverse Hub

A zero-backend **Cyberpunk Sci-Fi Atrium Metaverse** built with **Three.js**, **custom GLSL shaders**, and **Vite**, linking all 7 live WebXR & 3D experiences from Karthikeyan's XR Lab (`https://kkraj18.github.io/kkr-portfolio/webxr-projects.html`).

## Features

- **Cyberpunk Sci-Fi Atrium**: Custom GLSL neon cyber-grid floor, central rotating gyroscopic Nexus Core, volumetric light beams, curved dome ribs, mezzanine ring, distant neon skyline, flying drone light-streams, and atmospheric dust particles.
- **7 Interactive XR Lab Portals + Portfolio Nexus Gate**:
  1. **No. 07 Obsidian** (Luxury Fragrance VR Ad)
  2. **Smartphone Showroom** (WebXR & AR)
  3. **AURA Speaker VR** (VR Audio)
  4. **Interior Configurator** (Skyline 3BHK)
  5. **Heart Explorer** (WebXR Medical with live animated ECG wave)
  6. **WebXR AR Portal** (Custom GLSL swirling vortex doorway)
  7. **Cinema Lens** (3D Optics)
  8. **Portfolio Nexus Gate** (Links to `https://kkraj18.github.io/kkr-portfolio/`)
- **Avatar Selector, Live Customization Studio & Emotes**:
  - 3 procedural 3D archetypes (**Cyber Runner**, **Holo Architect**, **Synth Drone**)
  - Custom display name, suit finish, neon glow accent (swatches + color picker), and accessories (**Holo Halo**, **Cyber Wings**, **Companion Bot**, **Minimal**)
  - Saved automatically in `localStorage`
  - **6 Animated Emotes** (`1` Wave, `2` Dance, `3` Cheer, `4` Bow, `5` Scan with visor cone, `6` Pulse shockwave)
- **Ambient AI / NPC Visitors**: 6 autonomous visitors strolling the atrium, inspecting portals, showing thought bubbles, and waving back when approached or clicked.
- **Controls**:
  - `WASD` / `Arrow Keys` move · `Shift` sprint · `Space` jump
  - Drag to orbit · Scroll to zoom · Click floor to walk
  - `E` (or click a portal) to launch the live in-page XR preview modal
  - `1–6` trigger emotes
  - Virtual touch joystick automatically shown on mobile viewports

## Run Locally

```bash
npm install
npm run dev
```

## Build & Deploy to GitHub Pages

```bash
npm run build
```

Upload or publish the generated `dist/` folder to GitHub Pages (Vite is configured with `base: './'` so it works cleanly on any repo subpath like `https://kkraj18.github.io/kkr-metaverse-hub/`).
