import * as THREE from 'three';
import { XR_PROJECTS, PORTFOLIO_GATE } from '../data/projects.js';
import {
  createVortexMaterial,
  createHoloFieldMaterial,
  createVolumetricBeamMaterial,
} from '../shaders/materials.js';

export const PORTAL_RADIUS = 18.8;

/**
 * Generates crisp holographic display card texture for each portal
 */
function createPortalScreenTexture(project) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');

  // Deep translucent glass card background
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, 'rgba(9, 13, 28, 0.92)');
  bg.addColorStop(1, 'rgba(13, 18, 36, 0.88)');
  ctx.fillStyle = bg;
  roundRect(ctx, 16, 16, canvas.width - 32, canvas.height - 32, 28);
  ctx.fill();

  // Glow border
  ctx.strokeStyle = project.accent;
  ctx.lineWidth = 4;
  ctx.shadowColor = project.accent;
  ctx.shadowBlur = 18;
  roundRect(ctx, 18, 18, canvas.width - 36, canvas.height - 36, 26);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Badge pill
  ctx.fillStyle = `${project.accent}28`;
  roundRect(ctx, 48, 48, 250, 44, 22);
  ctx.fill();
  ctx.strokeStyle = project.accent;
  ctx.lineWidth = 2;
  roundRect(ctx, 48, 48, 250, 44, 22);
  ctx.stroke();

  ctx.fillStyle = project.accent;
  ctx.font = '600 20px "Source Code Pro", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(project.badge, 72, 71);

  // Index label on top right
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
  ctx.font = '600 22px "Source Code Pro", monospace';
  const idxText = project.id === 'portfolio' ? 'NEXUS // 00' : `XR // 0${project.index + 1}`;
  ctx.fillText(idxText, canvas.width - 52, 71);
  ctx.textAlign = 'left';

  // Main title
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 54px "Albert Sans", system-ui, sans-serif';
  ctx.fillText(project.title, 48, 152);

  // Subtitle
  ctx.fillStyle = project.secondary || '#94a3b8';
  ctx.font = '500 26px "Albert Sans", system-ui, sans-serif';
  ctx.fillText(project.subtitle, 48, 206);

  // Description wrap (shortened neatly)
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 22px "Albert Sans", system-ui, sans-serif';
  wrapText(ctx, project.description, 48, 260, canvas.width - 96, 30, 2);

  // Bottom CTA bar
  ctx.fillStyle = `${project.accent}22`;
  roundRect(ctx, 48, 332, 290, 50, 25);
  ctx.fill();
  ctx.strokeStyle = project.accent;
  ctx.lineWidth = 2;
  roundRect(ctx, 48, 332, 290, 50, 25);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 21px "Source Code Pro", monospace';
  ctx.fillText(project.id === 'portfolio' ? '[E] VISIT PORTFOLIO ↗' : '[E] LAUNCH LIVE XR ↗', 72, 358);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line + words[i] + ' ';
    if (ctx.measureText(test).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, y + lines * lineHeight);
      line = words[i] + ' ';
      lines++;
      if (lines >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        const clipped = rest.length > 52 ? rest.slice(0, 50) + '…' : rest;
        ctx.fillText(clipped, x, y + lines * lineHeight);
        return;
      }
    } else {
      line = test;
    }
  }
  if (line.trim()) ctx.fillText(line.trim(), x, y + lines * lineHeight);
}

/**
 * Custom animated 3D miniature showcase sculptures for each project
 */
function buildShowcaseModel(type, accent, secondary) {
  const group = new THREE.Group();
  const accentCol = new THREE.Color(accent);
  const secCol = new THREE.Color(secondary);
  let customUpdate = () => {};

  if (type === 'perfume') {
    // Luxury Obsidian fragrance bottle + gold collar + rising mist
    const bottle = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.35, 0.56),
      new THREE.MeshStandardMaterial({
        color: '#0b0a09',
        metalness: 0.9,
        roughness: 0.14,
      })
    );
    group.add(bottle);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.42),
      new THREE.MeshBasicMaterial({ color: accentCol })
    );
    label.position.z = 0.29;
    group.add(label);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.22, 24),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.95, roughness: 0.2 })
    );
    neck.position.y = 0.78;
    group.add(neck);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: '#171513', metalness: 0.85, roughness: 0.18 })
    );
    cap.position.y = 1.06;
    group.add(cap);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.025, 10, 48),
      new THREE.MeshBasicMaterial({ color: accentCol })
    );
    halo.rotation.x = Math.PI / 2.6;
    group.add(halo);
    customUpdate = (t) => {
      group.rotation.y = t * 0.7;
      halo.rotation.z = t * 1.1;
    };
  } else if (type === 'smartphone') {
    // Exploded-layer futuristic smartphone
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 1.65, 0.08),
      new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.85, roughness: 0.2 })
    );
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 1.56, 0.03),
      new THREE.MeshBasicMaterial({ color: accentCol, transparent: true, opacity: 0.72 })
    );
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.4, 0.04),
      new THREE.MeshStandardMaterial({ color: '#065f46', metalness: 0.6, roughness: 0.4 })
    );
    const camRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.03, 12, 32),
      new THREE.MeshBasicMaterial({ color: secCol })
    );
    camRing.position.set(-0.2, 0.46, -0.22);
    group.add(chassis, screen, board, camRing);
    customUpdate = (t) => {
      group.rotation.y = t * 0.65;
      const spread = 0.22 + 0.14 * Math.sin(t * 1.7);
      screen.position.z = spread;
      board.position.z = -spread;
      camRing.position.z = -spread * 1.85;
    };
  } else if (type === 'speaker') {
    // Futuristic AURA Spatial Speaker with acoustic pulse rings
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.62, 1.75, 24),
      new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.85, roughness: 0.28 })
    );
    group.add(tower);
    const woofer = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.045, 12, 36),
      new THREE.MeshBasicMaterial({ color: accentCol })
    );
    woofer.position.set(0, 0.18, 0.52);
    group.add(woofer);
    const rings = [0, 1, 2].map(() => {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.02, 8, 48),
        new THREE.MeshBasicMaterial({ color: accentCol, transparent: true, opacity: 0.7 })
      );
      r.rotation.x = Math.PI / 2;
      group.add(r);
      return r;
    });
    customUpdate = (t) => {
      group.rotation.y = t * 0.45;
      woofer.scale.setScalar(1 + Math.abs(Math.sin(t * 4.8)) * 0.14);
      rings.forEach((r, i) => {
        const p = (t * 0.65 + i / 3) % 1;
        r.position.y = -0.75 + p * 1.8;
        r.scale.setScalar(0.85 + p * 0.7);
        r.material.opacity = (1 - p) * 0.85;
      });
    };
  } else if (type === 'interior') {
    // Isometric miniature Skyline 3BHK living room diorama
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.1, 1.35),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.2 })
    );
    slab.position.y = -0.5;
    const wallA = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 1.05, 0.08),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.6 })
    );
    wallA.position.set(0, 0.05, -0.64);
    const wallB = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.05, 1.35),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 })
    );
    wallB.position.set(-0.74, 0.05, 0);
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.28, 0.42),
      new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.5 })
    );
    sofa.position.set(0.05, -0.32, -0.22);
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.12, 0.34),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.4, roughness: 0.3 })
    );
    table.position.set(0.05, -0.38, 0.26);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#fde68a' })
    );
    lamp.position.set(-0.5, 0.1, -0.38);
    const windowGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.56),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.55 })
    );
    windowGlow.position.set(0.1, 0.12, -0.59);
    group.add(slab, wallA, wallB, sofa, table, lamp, windowGlow);
    customUpdate = (t) => {
      group.rotation.y = Math.sin(t * 0.6) * 0.55 + 0.35;
      windowGlow.material.color.setHSL(0.52 + 0.12 * Math.sin(t * 0.5), 0.85, 0.62);
    };
  } else if (type === 'heart') {
    // Pulsing anatomical-style holographic heart + animated ECG line
    const core = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: accentCol,
      emissive: accentCol,
      emissiveIntensity: 0.7,
      metalness: 0.35,
      roughness: 0.25,
    });
    const lobeL = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 20), mat);
    lobeL.position.set(-0.24, 0.22, 0);
    const lobeR = lobeL.clone();
    lobeR.position.x = 0.24;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.92, 24), mat);
    tip.rotation.x = Math.PI;
    tip.position.y = -0.22;
    const vessel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.5, 14), mat);
    vessel.position.set(0.14, 0.62, -0.05);
    vessel.rotation.z = -0.22;
    core.add(lobeL, lobeR, tip, vessel);
    group.add(core);

    // Live ECG canvas wave behind heart
    const ecgCanvas = document.createElement('canvas');
    ecgCanvas.width = 256;
    ecgCanvas.height = 64;
    const ecgCtx = ecgCanvas.getContext('2d');
    const ecgTex = new THREE.CanvasTexture(ecgCanvas);
    const ecgPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.5),
      new THREE.MeshBasicMaterial({ map: ecgTex, transparent: true, blending: THREE.AdditiveBlending })
    );
    ecgPlane.position.set(0, -0.05, -0.58);
    group.add(ecgPlane);

    let lastEcg = 0;
    customUpdate = (t) => {
      const beat = Math.pow(Math.max(0, Math.sin(t * 5.2)), 14);
      const scale = 1 + beat * 0.18;
      core.scale.setScalar(scale);
      core.rotation.y = Math.sin(t * 0.9) * 0.45;
      if (t - lastEcg > 0.05) {
        lastEcg = t;
        ecgCtx.clearRect(0, 0, 256, 64);
        ecgCtx.strokeStyle = '#fda4af';
        ecgCtx.lineWidth = 3;
        ecgCtx.beginPath();
        for (let x = 0; x < 256; x += 4) {
          const p = ((x / 256) * 2.5 - t * 1.1) % 1;
          const phase = p < 0 ? p + 1 : p;
          let y = 32;
          if (phase > 0.4 && phase < 0.44) y = 24;
          else if (phase > 0.44 && phase < 0.48) y = 44;
          else if (phase > 0.48 && phase < 0.52) y = 8;
          else if (phase > 0.52 && phase < 0.56) y = 50;
          else if (phase > 0.62 && phase < 0.72) y = 24;
          if (x === 0) ecgCtx.moveTo(x, y);
          else ecgCtx.lineTo(x, y);
        }
        ecgCtx.stroke();
        ecgTex.needsUpdate = true;
      }
    };
  } else if (type === 'vortex') {
    // Swirling GLSL plasma doorway
    const vortexMat = createVortexMaterial(accent, secondary);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.12, 48), vortexMat);
    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.08, 12, 48),
      new THREE.MeshBasicMaterial({ color: accentCol })
    );
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.34, 0.03, 10, 48),
      new THREE.MeshBasicMaterial({ color: secCol })
    );
    group.add(disc, frame, outerRing);
    customUpdate = (t) => {
      vortexMat.uniforms.uTime.value = t;
      outerRing.rotation.z = -t * 0.9;
      outerRing.rotation.y = Math.sin(t * 0.8) * 0.35;
    };
  } else if (type === 'lens') {
    // Multi-element anamorphic cinema lens
    const barrelMat = new THREE.MeshStandardMaterial({
      color: '#18181b',
      metalness: 0.9,
      roughness: 0.22,
    });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.54, 1.38, 32), barrelMat);
    barrel.rotation.x = Math.PI / 2;
    group.add(barrel);
    const focusRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.05, 10, 32),
      new THREE.MeshBasicMaterial({ color: secCol })
    );
    focusRing.position.z = 0.28;
    group.add(focusRing);
    const frontGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 32),
      new THREE.MeshStandardMaterial({
        color: accentCol,
        emissive: accentCol,
        emissiveIntensity: 0.8,
        metalness: 1.0,
        roughness: 0.05,
      })
    );
    frontGlass.position.z = 0.7;
    group.add(frontGlass);
    const ringGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.025, 10, 32),
      new THREE.MeshBasicMaterial({ color: accentCol })
    );
    ringGlow.position.z = 0.71;
    group.add(ringGlow);
    customUpdate = (t) => {
      group.rotation.y = Math.sin(t * 0.7) * 0.55;
      focusRing.rotation.z = t * 0.8;
    };
  } else {
    // Main Portfolio Nexus floating holographic globe
    const globe = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.88, 1),
      new THREE.MeshBasicMaterial({
        color: accentCol,
        wireframe: true,
        transparent: true,
        opacity: 0.85,
      })
    );
    const inner = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: secCol })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.03, 10, 48),
      new THREE.MeshBasicMaterial({ color: accentCol })
    );
    ring.rotation.x = Math.PI / 3;
    group.add(globe, inner, ring);
    customUpdate = (t) => {
      globe.rotation.y = t * 0.55;
      inner.rotation.y = -t * 1.1;
      inner.rotation.x = t * 0.7;
      ring.rotation.z = t * 0.65;
    };
  }

  return { group, update: customUpdate };
}

/**
 * Builds all 7 XR Lab portals + 1 Portfolio Gate around the atrium perimeter
 */
export function buildPortals(scene) {
  const entries = [...XR_PROJECTS, { ...PORTFOLIO_GATE, index: 7, modelType: 'portfolio' }];
  const portals = [];
  const clickTargets = [];

  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#0d1221',
    metalness: 0.84,
    roughness: 0.28,
  });

  entries.forEach((project, i) => {
    // Put Portfolio Gate directly behind spawn (angle = PI/2, +Z) and spread the 7 XR projects in front panoramic arc
    const angle = (i / entries.length) * Math.PI * 2 - Math.PI * 0.75;
    const x = Math.cos(angle) * PORTAL_RADIUS;
    const z = Math.sin(angle) * PORTAL_RADIUS;

    const root = new THREE.Group();
    root.position.set(x, 0, z);
    root.lookAt(0, 0, 0); // Face inward toward atrium center
    scene.add(root);

    const accentCol = new THREE.Color(project.accent);

    // Base plinth platform
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 3.05, 0.36, 32), plinthMat);
    base.position.y = 0.18;
    root.add(base);

    // Floor neon activation ring
    const floorRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.06, 10, 48),
      new THREE.MeshBasicMaterial({ color: accentCol })
    );
    floorRing.rotation.x = Math.PI / 2;
    floorRing.position.y = 0.05;
    root.add(floorRing);

    // Architectural twin portal pillars
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.2, 0.62), plinthMat);
    pillarL.position.set(-2.35, 2.75, -0.55);
    const pillarR = pillarL.clone();
    pillarR.position.x = 2.35;
    root.add(pillarL, pillarR);

    // Vertical neon accent strips on portal frame
    const glowStripMat = new THREE.MeshBasicMaterial({ color: accentCol });
    const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.9, 0.08), glowStripMat);
    stripL.position.set(-2.12, 2.75, -0.22);
    const stripR = stripL.clone();
    stripR.position.x = 2.12;
    root.add(stripL, stripR);

    // Top lintel arch bar
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(5.25, 0.48, 0.72), plinthMat);
    topBar.position.set(0, 5.38, -0.55);
    root.add(topBar);
    const topGlow = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.09, 0.12), glowStripMat);
    topGlow.position.set(0, 5.14, -0.22);
    root.add(topGlow);

    // Subtle energy field backdrop
    const holoMat = createHoloFieldMaterial(project.accent);
    const holoField = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.7), holoMat);
    holoField.position.set(0, 2.75, -0.62);
    root.add(holoField);

    // Gentle upward beam accent
    const beamMat = createVolumetricBeamMaterial(project.accent, 0.14);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.1, 4.4, 24, 1, true), beamMat);
    beam.position.set(0, 2.3, 0.45);
    root.add(beam);

    // Pedestal for the animated 3D miniature showcase
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.9, 24), plinthMat);
    ped.position.set(0, 0.75, 0.55);
    root.add(ped);

    const showcase = buildShowcaseModel(project.modelType, project.accent, project.secondary);
    showcase.group.position.set(0, 2.25, 0.55);
    root.add(showcase.group);

    // Floating holographic screen above portal lintel
    const screenTex = createPortalScreenTexture(project);
    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTex,
      transparent: true,
      side: THREE.FrontSide,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.75, 2.6), screenMat);
    screen.position.set(0, 6.95, 0.15);
    root.add(screen);

    // Invisible click hitbox covering pedestal + screen
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 8.2, 2.4),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(0, 4.1, 0);
    hitMesh.userData.portalIndex = i;
    root.add(hitMesh);
    clickTargets.push(hitMesh);

    // Stand position where player or NPC stops in front of portal
    const standPos = new THREE.Vector3(
      Math.cos(angle) * (PORTAL_RADIUS - 4.7),
      0,
      Math.sin(angle) * (PORTAL_RADIUS - 4.7)
    );

    portals.push({
      project,
      root,
      position: new THREE.Vector3(x, 0, z),
      standPos,
      angle,
      floorRing,
      holoMat,
      beamMat,
      showcase,
      screen,
      hover: 0,
    });
  });

  function update(elapsed, activePortalId = null) {
    portals.forEach((p, idx) => {
      p.holoMat.uniforms.uTime.value = elapsed;
      p.beamMat.uniforms.uTime.value = elapsed;
      const targetHover = p.project.id === activePortalId ? 1 : 0;
      p.hover += (targetHover - p.hover) * 0.12;
      p.holoMat.uniforms.uHover.value = p.hover;
      p.beamMat.uniforms.uOpacity.value = 0.12 + p.hover * 0.18;
      p.floorRing.scale.setScalar(1 + p.hover * 0.08 + Math.sin(elapsed * 2.4 + idx) * 0.02);
      p.showcase.group.position.y = 2.28 + Math.sin(elapsed * 1.9 + idx * 0.9) * 0.14 + p.hover * 0.22;
      p.showcase.update(elapsed);
      p.screen.position.y = 6.95 + Math.sin(elapsed * 1.1 + idx) * 0.08;
    });
  }

  return { portals, clickTargets, update };
}
