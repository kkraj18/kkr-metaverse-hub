import * as THREE from 'three';
import {
  createCyberFloorMaterial,
  createVolumetricBeamMaterial,
  createDustMaterial,
  createBannerTexture,
} from '../shaders/materials.js';

export const ATRIUM_RADIUS = 25.0;
export const CORE_COLLISION_RADIUS = 0.0;

/**
 * Builds the Futuristic Cyberpunk / Sci-Fi Atrium environment
 */
export function buildAtrium(scene) {
  const animated = [];
  const shaderMaterials = [];

  // Deep midnight cyberpunk atmosphere
  scene.background = new THREE.Color('#050611');
  scene.fog = new THREE.FogExp2('#050611', 0.0155);

  // Lighting rig
  const hemi = new THREE.HemisphereLight('#bae6fd', '#312e81', 1.35);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#f0f9ff', 1.75);
  keyLight.position.set(12, 24, 18);
  scene.add(keyLight);

  const rimViolet = new THREE.DirectionalLight('#c4b5fd', 1.15);
  rimViolet.position.set(-18, 14, -14);
  scene.add(rimViolet);

  const frontFill = new THREE.PointLight('#67e8f9', 14, 24, 1.5);
  frontFill.position.set(0, 3.2, 12);
  scene.add(frontFill);

  const coreLight = new THREE.PointLight('#22d3ee', 26, 36, 1.4);
  coreLight.position.set(0, 10.2, 0);
  scene.add(coreLight);

  const magentaLight = new THREE.PointLight('#ec4899', 18, 32, 1.6);
  magentaLight.position.set(0, 15.5, 0);
  scene.add(magentaLight);

  // === 1. ANIMATED NEON CYBER-GRID FLOOR ===
  const floorMat = createCyberFloorMaterial();
  shaderMaterials.push(floorMat);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(38, 96), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.name = 'atrium-floor';
  scene.add(floor);

  // Subtle dark outer skirt extending to horizon
  const outerGround = new THREE.Mesh(
    new THREE.RingGeometry(37.5, 130, 64),
    new THREE.MeshBasicMaterial({ color: '#03040b', side: THREE.DoubleSide })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  scene.add(outerGround);

  // === 2. CENTRAL OVERHEAD HOLOGRAPHIC NEXUS CROWN ===
  const coreGroup = new THREE.Group();
  scene.add(coreGroup);

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: '#0e1322',
    metalness: 0.85,
    roughness: 0.25,
  });

  // Flush glowing amphitheater plaza rings on the floor (open center for Cinema Lounge!)
  const plazaRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(5.6, 0.055, 12, 72),
    new THREE.MeshBasicMaterial({ color: '#22d3ee' })
  );
  plazaRing1.rotation.x = Math.PI / 2;
  plazaRing1.position.y = 0.04;
  coreGroup.add(plazaRing1);

  const plazaRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(6.3, 0.04, 12, 72),
    new THREE.MeshBasicMaterial({ color: '#f59e0b' })
  );
  plazaRing2.rotation.x = Math.PI / 2;
  plazaRing2.position.y = 0.04;
  coreGroup.add(plazaRing2);

  // Floating holographic banner ring clearly visible right above the Center Cinema Screen
  const bannerTex = createBannerTexture(
    'KARTHIKEYAN // XR LAB',
    'INTERACTIVE WEBXR METAVERSE  •  7 LIVE PORTALS',
    '#22d3ee'
  );
  const bannerMat = new THREE.MeshBasicMaterial({
    map: bannerTex,
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: false,
    opacity: 0.98,
  });
  const banner = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.3, 1.32, 64, 1, true), bannerMat);
  banner.position.y = 7.05;
  coreGroup.add(banner);

  // Vertical volumetric light beam rising from crown into skylight oculus
  const centerBeamMat = createVolumetricBeamMaterial('#22d3ee', 0.13);
  shaderMaterials.push(centerBeamMat);
  const centerBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 1.8, 17, 32, 1, true), centerBeamMat);
  centerBeam.position.y = 14.0;
  coreGroup.add(centerBeam);

  const upperBeamMat = createVolumetricBeamMaterial('#a78bfa', 0.08);
  shaderMaterials.push(upperBeamMat);
  const upperBeam = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 1.7, 16, 32, 1, true), upperBeamMat);
  upperBeam.position.y = 14.0;
  coreGroup.add(upperBeam);

  // === 3. ARCHITECTURAL ATRIUM PILLARS, RIBS & MEZZANINE ===
  const pillarCount = 8;
  const wallRadius = 26.8;
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#0c1120',
    metalness: 0.78,
    roughness: 0.34,
  });
  const cyanStripMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
  const violetStripMat = new THREE.MeshBasicMaterial({ color: '#a78bfa' });
  const magentaStripMat = new THREE.MeshBasicMaterial({ color: '#ec4899' });

  for (let i = 0; i < pillarCount; i++) {
    // Place ribs between the 8 portals so sightlines are wide open
    const angle = (i + 0.5) * ((Math.PI * 2) / pillarCount);
    const px = Math.cos(angle) * wallRadius;
    const pz = Math.sin(angle) * wallRadius;

    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(px, 0, pz);
    pillarGroup.rotation.y = -angle + Math.PI / 2;

    // Lower column
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, 13, 1.9), pillarMat);
    col.position.y = 6.5;
    pillarGroup.add(col);

    // Base plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.1, 2.7), pillarMat);
    base.position.y = 0.55;
    pillarGroup.add(base);

    // Vertical neon accent strip on inner face
    const stripMat = i % 3 === 0 ? cyanStripMat : i % 3 === 1 ? violetStripMat : magentaStripMat;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 12.2, 0.14), stripMat);
    strip.position.set(0, 6.4, -0.98);
    pillarGroup.add(strip);

    // Twin edge light rails
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 11.4, 0.05), cyanStripMat);
    railL.position.set(-0.56, 6.4, -0.96);
    const railR = railL.clone();
    railR.position.x = 0.56;
    pillarGroup.add(railL, railR);

    // Curving overhead arch rib meeting the central oculus
    const ribCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 12.6, 0),
      new THREE.Vector3(0, 21.5, -10.5),
      new THREE.Vector3(0, 22.8, -wallRadius + 5.8)
    );
    const ribGeo = new THREE.TubeGeometry(ribCurve, 24, 0.42, 8, false);
    const rib = new THREE.Mesh(ribGeo, pillarMat);
    pillarGroup.add(rib);

    // Glowing inner rib strip
    const innerRibCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 12.4, -0.55),
      new THREE.Vector3(0, 21.0, -10.7),
      new THREE.Vector3(0, 22.3, -wallRadius + 5.8)
    );
    const ribGlow = new THREE.Mesh(
      new THREE.TubeGeometry(innerRibCurve, 24, 0.06, 6, false),
      stripMat
    );
    pillarGroup.add(ribGlow);

    scene.add(pillarGroup);

    // Stylish low-profile glowing cyber benches along walkway edge
    const benchAngle = angle;
    const bx = Math.cos(benchAngle) * 10.6;
    const bz = Math.sin(benchAngle) * 10.6;
    if (i % 2 === 0) {
      const bench = new THREE.Group();
      bench.position.set(bx, 0, bz);
      bench.rotation.y = -benchAngle + Math.PI / 2;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 0.72), obsidianMat);
      seat.position.y = 0.5;
      bench.add(seat);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.6), obsidianMat);
      legL.position.set(-0.95, 0.22, 0);
      const legR = legL.clone();
      legR.position.x = 0.95;
      bench.add(legL, legR);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.06), cyanStripMat);
      glow.position.set(0, 0.41, 0.36);
      const glowB = glow.clone();
      glowB.position.z = -0.36;
      bench.add(glow, glowB);
      scene.add(bench);
    }
  }

  // Elevated mezzanine balcony ring
  const mezzFloor = new THREE.Mesh(
    new THREE.RingGeometry(24.0, 29.2, 64),
    new THREE.MeshStandardMaterial({
      color: '#0b0f1e',
      metalness: 0.75,
      roughness: 0.35,
      side: THREE.DoubleSide,
    })
  );
  mezzFloor.rotation.x = -Math.PI / 2;
  mezzFloor.position.y = 9.4;
  scene.add(mezzFloor);

  // Mezzanine neon edge halo
  const mezzEdge = new THREE.Mesh(
    new THREE.TorusGeometry(24.0, 0.075, 10, 96),
    new THREE.MeshBasicMaterial({ color: '#22d3ee' })
  );
  mezzEdge.rotation.x = Math.PI / 2;
  mezzEdge.position.y = 9.42;
  scene.add(mezzEdge);

  const mezzRailTop = new THREE.Mesh(
    new THREE.TorusGeometry(24.0, 0.045, 8, 96),
    new THREE.MeshBasicMaterial({ color: '#a78bfa' })
  );
  mezzRailTop.rotation.x = Math.PI / 2;
  mezzRailTop.position.y = 10.65;
  scene.add(mezzRailTop);

  // Glass balustrade
  const balustrade = new THREE.Mesh(
    new THREE.CylinderGeometry(24.0, 24.0, 1.2, 64, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  balustrade.position.y = 10.02;
  scene.add(balustrade);

  // Perimeter low safety wall curb (defines walkable arena visually)
  const curb = new THREE.Mesh(
    new THREE.TorusGeometry(26.15, 0.14, 8, 96),
    new THREE.MeshBasicMaterial({ color: '#1e293b' })
  );
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.08;
  scene.add(curb);

  // Central sky oculus ring
  const oculusOuter = new THREE.Mesh(
    new THREE.TorusGeometry(6.0, 0.28, 12, 64),
    pillarMat
  );
  oculusOuter.rotation.x = Math.PI / 2;
  oculusOuter.position.y = 22.8;
  scene.add(oculusOuter);

  const oculusGlow = new THREE.Mesh(
    new THREE.TorusGeometry(5.75, 0.09, 10, 64),
    new THREE.MeshBasicMaterial({ color: '#22d3ee' })
  );
  oculusGlow.rotation.x = Math.PI / 2;
  oculusGlow.position.y = 22.65;
  scene.add(oculusGlow);

  // Translucent geodesic dome wireframe above atrium
  const domeWire = new THREE.Mesh(
    new THREE.SphereGeometry(28.5, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      wireframe: true,
      transparent: true,
      opacity: 0.085,
    })
  );
  domeWire.position.y = 10.2;
  scene.add(domeWire);

  // === 4. DISTANT CYBERPUNK SKYLINE TOWERS ===
  const skylineGroup = new THREE.Group();
  scene.add(skylineGroup);
  const towerColors = ['#22d3ee', '#a78bfa', '#ec4899', '#38bdf8', '#f59e0b'];
  const towerCount = 34;
  for (let i = 0; i < towerCount; i++) {
    const angle = (i / towerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const dist = 48 + Math.random() * 38;
    const w = 4.5 + Math.random() * 6.5;
    const d = 4.5 + Math.random() * 6.5;
    const h = 18 + Math.random() * 52;

    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color: '#070a18',
        metalness: 0.4,
        roughness: 0.7,
      })
    );
    tower.position.set(Math.cos(angle) * dist, h * 0.5 - 6, Math.sin(angle) * dist);
    tower.rotation.y = angle;
    skylineGroup.add(tower);

    // Illuminated neon spire / window crown
    const accent = towerColors[i % towerColors.length];
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(w * 1.03, 0.45, d * 1.03),
      new THREE.MeshBasicMaterial({ color: accent })
    );
    crown.position.set(tower.position.x, h - 6.6, tower.position.z);
    crown.rotation.y = angle;
    skylineGroup.add(crown);

    // Vertical light strips on towers
    if (i % 2 === 0) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, h * 0.65, 0.32),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.65 })
      );
      stripe.position.set(
        Math.cos(angle) * (dist - d * 0.52),
        h * 0.32 - 3,
        Math.sin(angle) * (dist - d * 0.52)
      );
      skylineGroup.add(stripe);
    }
  }

  // === 5. FLYING DRONE LIGHT-STREAMS (AERIAL TRAFFIC) ===
  const flyers = [];
  for (let i = 0; i < 16; i++) {
    const flyer = new THREE.Group();
    const color = towerColors[i % towerColors.length];
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 1.4),
      new THREE.MeshBasicMaterial({ color })
    );
    flyer.add(body);
    const trail = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 3.8),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    trail.rotation.x = Math.PI / 2;
    trail.position.z = -2.2;
    flyer.add(trail);

    const data = {
      mesh: flyer,
      radius: 31 + Math.random() * 20,
      height: 11 + Math.random() * 14,
      speed: (0.12 + Math.random() * 0.18) * (i % 2 === 0 ? 1 : -1),
      angle: Math.random() * Math.PI * 2,
    };
    flyers.push(data);
    scene.add(flyer);
  }

  // === 6. STARFIELD DOME ===
  const starCount = 700;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    const r = 95 + Math.random() * 25;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 4;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: '#bae6fd', size: 0.42, transparent: true, opacity: 0.8 })
  );
  scene.add(stars);

  // === 7. ATMOSPHERIC HOLOGRAPHIC DUST PARTICLES ===
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSizes = new Float32Array(dustCount);
  const dustColors = new Float32Array(dustCount * 3);
  const dustPhases = new Float32Array(dustCount);
  const palette = [
    new THREE.Color('#22d3ee'),
    new THREE.Color('#a78bfa'),
    new THREE.Color('#ec4899'),
    new THREE.Color('#67e8f9'),
  ];
  for (let i = 0; i < dustCount; i++) {
    const r = 2 + Math.random() * 24;
    const a = Math.random() * Math.PI * 2;
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = 0.8 + Math.random() * 14;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
    dustSizes[i] = 1.6 + Math.random() * 2.8;
    const c = palette[i % palette.length];
    dustColors[i * 3] = c.r;
    dustColors[i * 3 + 1] = c.g;
    dustColors[i * 3 + 2] = c.b;
    dustPhases[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSizes, 1));
  dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dustColors, 3));
  dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhases, 1));
  const dustMat = createDustMaterial();
  shaderMaterials.push(dustMat);
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // Per-frame update hook
  function update(elapsed) {
    for (const mat of shaderMaterials) {
      if (mat.uniforms && mat.uniforms.uTime) mat.uniforms.uTime.value = elapsed;
    }

    // Rotating marquee banner & subtle ambient light pulse
    banner.rotation.y = elapsed * 0.18;
    coreLight.intensity = 26 + Math.sin(elapsed * 2.2) * 4;

    // Aerial drone light streams
    for (const f of flyers) {
      f.angle += f.speed * 0.016;
      const x = Math.cos(f.angle) * f.radius;
      const z = Math.sin(f.angle) * f.radius;
      f.mesh.position.set(x, f.height + Math.sin(elapsed + f.angle * 2) * 0.5, z);
      const nextA = f.angle + (f.speed >= 0 ? 0.05 : -0.05);
      f.mesh.lookAt(Math.cos(nextA) * f.radius, f.mesh.position.y, Math.sin(nextA) * f.radius);
    }
  }

  return { update, animated, floor };
}
