import * as THREE from 'three';
import { INTRO_VIDEO } from '../data/projects.js';

/**
 * Animated Cinema Screen CanvasTexture preview inside the 3D atrium
 */
function createCinemaCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d');

  function draw(t) {
    // Rich obsidian & cinema gold gradient background
    const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bg.addColorStop(0, '#090d1b');
    bg.addColorStop(0.5, '#12182d');
    bg.addColorStop(1, '#1a120a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Animated diagonal light sheen
    const sheenX = ((t * 110) % (canvas.width + 500)) - 250;
    const sheen = ctx.createLinearGradient(sheenX - 180, 0, sheenX + 180, canvas.height);
    sheen.addColorStop(0, 'rgba(34, 211, 238, 0)');
    sheen.addColorStop(0.5, 'rgba(245, 158, 11, 0.14)');
    sheen.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < canvas.height; y += 6) {
      ctx.fillRect(0, y, canvas.width, 1);
    }

    // Gold/Cyan cinema frame border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    // Top badge
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.beginPath();
    ctx.roundRect(54, 48, 300, 44, 22);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 20px "Source Code Pro", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('● NOW PLAYING · INTRO', 76, 71);

    // Center glowing play emblem
    const pulse = 1 + Math.sin(t * 3.4) * 0.08;
    ctx.save();
    ctx.translate(canvas.width / 2, 240);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(28, 0);
    ctx.lineTo(-16, 24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Title & Tagline
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 54px "Albert Sans", system-ui, sans-serif';
    ctx.fillText('KARTHIKEYAN', canvas.width / 2, 355);

    ctx.fillStyle = '#22d3ee';
    ctx.font = '600 24px "Source Code Pro", monospace';
    ctx.fillText('CREATIVITY  •  TECHNOLOGY  •  IMAGINATION', canvas.width / 2, 405);

    // Animated bottom equalizer bars
    const barCount = 34;
    const barW = 10;
    const gap = 8;
    const startX = canvas.width / 2 - (barCount * (barW + gap)) / 2;
    for (let i = 0; i < barCount; i++) {
      const h = 10 + Math.abs(Math.sin(t * 4.2 + i * 0.45)) * 28;
      ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#22d3ee';
      ctx.fillRect(startX + i * (barW + gap), 472 - h, barW, h);
    }

    // Footer CTA
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 22px "Source Code Pro", monospace';
    ctx.fillText('TAKE A SEAT & PRESS [E] TO WATCH INTRO VIDEO', canvas.width / 2, 518);
  }

  draw(0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, draw };
}

function createEmojiSpriteTexture(emoji) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.font = '92px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the Executive Cinema Lounge Pavilion right in the CENTER of the hall (0, 0, 0)
 * Avatars can walk up, sit on glowing lounge seats, watch the intro video, and burst reactions!
 */
export function buildCinemaLounge(scene) {
  const group = new THREE.Group();
  group.position.set(0, 0, 0);
  // Orient screen at -Z facing straight +Z toward spawn and main entrance!
  group.rotation.y = 0;
  scene.add(group);

  // Sleek raised center theater deck
  const deckMat = new THREE.MeshStandardMaterial({
    color: '#0d1122',
    metalness: 0.72,
    roughness: 0.36,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.14, 6.8), deckMat);
  deck.position.set(0, 0.07, 0.25);
  group.add(deck);

  // Gold & Cyan perimeter LED border
  const goldMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
  const cyanMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(8.24, 0.05, 0.08), cyanMat);
  trimFront.position.set(0, 0.14, 3.65);
  const trimBack = new THREE.Mesh(new THREE.BoxGeometry(8.24, 0.05, 0.08), goldMat);
  trimBack.position.set(0, 0.14, -3.15);
  const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 6.84), cyanMat);
  trimLeft.position.set(-4.12, 0.14, 0.25);
  const trimRight = trimLeft.clone();
  trimRight.position.x = 4.12;
  group.add(trimFront, trimBack, trimLeft, trimRight);

  // Warm theater spotlight glow
  const spotLight = new THREE.PointLight('#fbbf24', 15, 16, 1.4);
  spotLight.position.set(0, 5.2, 0.4);
  group.add(spotLight);

  // === GIANT CENTERPIECE CINEMA SCREEN ===
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#0b0e18',
    metalness: 0.88,
    roughness: 0.2,
  });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.4, 0.26), frameMat);
  frame.position.set(0, 3.25, -2.5);
  group.add(frame);

  // Support pillars
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 0.36), frameMat);
  legL.position.set(-3.0, 0.72, -2.5);
  const legR = legL.clone();
  legR.position.x = 3.0;
  group.add(legL, legR);

  // Screen glowing side bars
  const sideGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 4.15, 0.3), goldMat);
  sideGlowL.position.set(-3.8, 3.25, -2.47);
  const sideGlowR = sideGlowL.clone();
  sideGlowR.position.x = 3.8;
  group.add(sideGlowL, sideGlowR);

  // Live animated screen surface (double-sided backplate framed cleanly on front)
  const cinemaCanvas = createCinemaCanvas();
  const screenMat = new THREE.MeshBasicMaterial({
    map: cinemaCanvas.texture,
    side: THREE.FrontSide,
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.05), screenMat);
  screenMesh.position.set(0, 3.25, -2.35);
  screenMesh.userData.cinemaAction = 'watch';
  group.add(screenMesh);

  // Subtle decorative glow bar on rear of screen so 360° walkaround looks futuristic!
  const rearGlow = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 0.08), cyanMat);
  rearGlow.position.set(0, 3.25, -2.65);
  const rearLogoBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.08), goldMat);
  rearLogoBar.position.set(0, 5.56, -2.47);
  group.add(rearGlow, rearLogoBar);

  // Top marquee accent bar
  const topSign = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.12), goldMat);
  topSign.position.set(0, 5.52, -2.36);
  group.add(topSign);

  // === 6 INTERACTIVE LUXURY LOUNGE SEATS (2 Curved Rows of 3) ===
  const seats = [];
  const clickTargets = [screenMesh];

  const seatShellMat = new THREE.MeshStandardMaterial({
    color: '#171d33',
    metalness: 0.55,
    roughness: 0.38,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: '#1f2937',
    metalness: 0.18,
    roughness: 0.72,
  });

  const rows = [
    { z: 0.75, y: 0.14, xs: [-2.45, 0, 2.45] },
    { z: 2.55, y: 0.14, xs: [-2.75, 0, 2.75] },
  ];

  let seatIdx = 0;
  rows.forEach((row) => {
    row.xs.forEach((lx) => {
      const seat = new THREE.Group();
      seat.position.set(lx, row.y, row.z);
      // Slight gentle inward curve toward screen center (0, row.y, -2.5)
      seat.lookAt(0, row.y, -2.5);

      // Base pedestal
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.24, 16), frameMat);
      ped.position.y = 0.12;
      seat.add(ped);

      // Glowing under-ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.65,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 28), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.03;
      seat.add(ring);

      // Cushion seat pan
      const pan = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.76), cushionMat);
      pan.position.set(0, 0.34, 0.04);
      seat.add(pan);

      // Reclined backrest (behind avatar, -Z in lookAt space is forward toward screen, so backrest is at +Z? WAIT: lookAt puts +Z facing target!)
      // Careful: THREE.Object3D.lookAt faces +Z toward the target point!
      // So the FRONT of the seat faces +Z (toward the screen at -2.1), and backrest sits at -Z!
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.18), seatShellMat);
      back.position.set(0, 0.78, -0.34);
      back.rotation.x = -0.14;
      seat.add(back);

      // Accent headrest strip
      const headStrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.05), goldMat);
      headStrip.position.set(0, 1.15, -0.26);
      seat.add(headStrip);

      // Armrests
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.66), seatShellMat);
      armL.position.set(-0.48, 0.54, 0.02);
      const armR = armL.clone();
      armR.position.x = 0.48;
      seat.add(armL, armR);

      // Invisible larger click hitbox
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.35, 1.05),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.65;
      hit.userData.cinemaSeatIndex = seatIdx;
      seat.add(hit);
      clickTargets.push(hit);

      group.add(seat);

      // Compute exact world sit position & facing yaw (toward screen)
      const worldPos = new THREE.Vector3();
      const worldQuat = new THREE.Quaternion();
      seat.getWorldPosition(worldPos);
      seat.getWorldQuaternion(worldQuat);
      const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(worldQuat);
      const yaw = Math.atan2(forward.x, forward.z);

      seats.push({
        index: seatIdx,
        mesh: seat,
        ring,
        ringMat,
        worldPos,
        yaw,
        occupant: null, // 'player' or NPC name
      });
      seatIdx++;
    });
  });

  // Update world positions after adding to scene & matrix updates
  group.updateMatrixWorld(true);
  seats.forEach((s) => {
    s.mesh.getWorldPosition(s.worldPos);
    const q = new THREE.Quaternion();
    s.mesh.getWorldQuaternion(q);
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    s.yaw = Math.atan2(f.x, f.z);
  });

  // === 3D FLOATING EMOJI FOUNTAIN (FOR LIVE REACTIONS!) ===
  const floatingEmojis = [];
  const emojiTexCache = new Map();

  function spawnEmojiBurst(emoji, originWorldPos, count = 4) {
    let tex = emojiTexCache.get(emoji);
    if (!tex) {
      tex = createEmojiSpriteTexture(emoji);
      emojiTexCache.set(emoji, tex);
    }
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(
        originWorldPos.x + (Math.random() - 0.5) * 0.9,
        originWorldPos.y + 1.8 + Math.random() * 0.4,
        originWorldPos.z + (Math.random() - 0.5) * 0.9
      );
      const s = 0.52 + Math.random() * 0.28;
      sprite.scale.set(s, s, 1);
      scene.add(sprite);
      floatingEmojis.push({
        sprite,
        velY: 1.3 + Math.random() * 0.9,
        driftX: (Math.random() - 0.5) * 0.45,
        driftZ: (Math.random() - 0.5) * 0.45,
        life: 1.8 + Math.random() * 0.6,
        maxLife: 2.2,
      });
    }
  }

  // Lounge center in world coordinates for proximity detection
  const centerWorld = new THREE.Vector3();
  group.getWorldPosition(centerWorld);

  const screenWorld = new THREE.Vector3();
  screenMesh.getWorldPosition(screenWorld);

  let lastCanvasTick = 0;

  function update(dt, elapsed, isHighlighted = false) {
    // Update animated screen texture ~16fps for super crisp smooth playback & low GPU cost
    if (elapsed - lastCanvasTick > 0.06) {
      lastCanvasTick = elapsed;
      cinemaCanvas.draw(elapsed);
      cinemaCanvas.texture.needsUpdate = true;
    }

    // Pulse seat rings
    seats.forEach((s, i) => {
      if (s.occupant === 'player') {
        s.ringMat.color.set('#f59e0b');
        s.ringMat.opacity = 0.95;
      } else if (s.occupant) {
        s.ringMat.color.set('#a78bfa');
        s.ringMat.opacity = 0.85;
      } else {
        s.ringMat.color.set(isHighlighted ? '#f59e0b' : '#22d3ee');
        s.ringMat.opacity = 0.42 + 0.28 * Math.sin(elapsed * 2.5 + i);
      }
    });

    // Update rising 3D reaction emojis
    for (let i = floatingEmojis.length - 1; i >= 0; i--) {
      const f = floatingEmojis[i];
      f.life -= dt;
      f.sprite.position.y += f.velY * dt;
      f.sprite.position.x += Math.sin(elapsed * 4 + i) * f.driftX * dt;
      f.sprite.position.z += Math.cos(elapsed * 4 + i) * f.driftZ * dt;
      const ratio = Math.max(0, f.life / f.maxLife);
      f.sprite.material.opacity = ratio;
      if (f.life <= 0) {
        scene.remove(f.sprite);
        f.sprite.material.dispose();
        floatingEmojis.splice(i, 1);
      }
    }
  }

  return {
    meta: INTRO_VIDEO,
    group,
    seats,
    clickTargets,
    centerWorld,
    screenWorld,
    spawnEmojiBurst,
    update,
  };
}
