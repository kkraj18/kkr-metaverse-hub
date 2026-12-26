import * as THREE from 'three';

function createNameplateTexture(name, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = '700 32px "Source Code Pro", monospace';
  const textW = Math.min(ctx.measureText(name).width + 76, 488);
  const x = (canvas.width - textW) / 2;

  ctx.fillStyle = 'rgba(9, 13, 28, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x, 18, textW, 60, 30);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, 18, textW, 60, 30);
  ctx.stroke();

  // Live dot
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x + 28, 48, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, x + 48, 49, textW - 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBubbleTexture(text, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 104;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = '600 28px "Albert Sans", system-ui, sans-serif';
  const textW = Math.min(ctx.measureText(text).width + 58, 490);
  const x = (canvas.width - textW) / 2;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x, 12, textW, 64, 22);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, 12, textW, 64, 22);
  ctx.stroke();

  // Pointer triangle
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(246, 76);
  ctx.lineTo(266, 76);
  ctx.lineTo(256, 92);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 45, textW - 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a stylized procedural 3D sci-fi avatar with live customization & emotes
 */
export function createAvatar(initialConfig = {}) {
  const config = {
    name: initialConfig.name || 'EXPLORER',
    archetype: initialConfig.archetype || 'runner',
    suitColor: initialConfig.suitColor || '#141724',
    accentColor: initialConfig.accentColor || '#22d3ee',
    accessory: initialConfig.accessory || 'halo',
  };

  const root = new THREE.Group();
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // Feet shadow disc for crisp grounding
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Expanding FX ring for pulse/cheer/teleport
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(config.accentColor),
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.68, 40), pulseRingMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.07;
  root.add(pulseRing);

  // Shared materials updated dynamically on customize
  const suitMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.suitColor),
    metalness: 0.55,
    roughness: 0.32,
  });
  const darkJointMat = new THREE.MeshStandardMaterial({
    color: '#090d16',
    metalness: 0.72,
    roughness: 0.42,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.accentColor),
    emissive: new THREE.Color(config.accentColor),
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.3,
  });
  const visorMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(config.accentColor),
  });

  // Rig joint references
  let headGroup = null;
  let torsoGroup = null;
  let leftArm = null;
  let rightArm = null;
  let leftLeg = null;
  let rightLeg = null;
  let companionDrone = null;
  let haloMesh = null;
  let wingsGroup = null;
  let scanCone = null;

  function buildGeometry() {
    while (bodyRig.children.length > 0) {
      bodyRig.remove(bodyRig.children[0]);
    }
    companionDrone = null;
    haloMesh = null;
    wingsGroup = null;
    scanCone = null;

    if (config.archetype === 'synth') {
      // === SYNTH DRONE (Hovering Expressive Mecha) ===
      torsoGroup = new THREE.Group();
      torsoGroup.position.y = 1.2;
      bodyRig.add(torsoGroup);

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), suitMat);
      core.scale.set(1.08, 0.96, 0.92);
      torsoGroup.add(core);

      const chestRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 10, 32), accentMat);
      chestRing.position.z = 0.28;
      torsoGroup.add(chestRing);

      // Thruster base
      const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.34, 16), darkJointMat);
      thruster.position.y = -0.5;
      torsoGroup.add(thruster);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.42, 12),
        new THREE.MeshBasicMaterial({ color: accentMat.color, transparent: true, opacity: 0.72 })
      );
      flame.rotation.x = Math.PI;
      flame.position.y = -0.82;
      torsoGroup.add(flame);

      // Expressive screen head
      headGroup = new THREE.Group();
      headGroup.position.y = 0.62;
      torsoGroup.add(headGroup);

      const helm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.48), suitMat);
      headGroup.add(helm);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.05), darkJointMat);
      screen.position.z = 0.23;
      headGroup.add(screen);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.04), visorMat);
      eyeL.position.set(-0.14, 0.01, 0.255);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.14;
      headGroup.add(eyeL, eyeR);

      // Twin cyber antennae
      const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.36, 8), darkJointMat);
      antL.position.set(-0.24, 0.34, -0.05);
      antL.rotation.z = 0.24;
      const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), accentMat);
      tipL.position.y = 0.18;
      antL.add(tipL);
      const antR = antL.clone();
      antR.position.x = 0.24;
      antR.rotation.z = -0.24;
      headGroup.add(antL, antR);

      // Floating articulated hands
      leftArm = new THREE.Group();
      leftArm.position.set(-0.62, 0.1, 0.04);
      const handL = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), suitMat);
      const cuffL = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 8, 20), accentMat);
      leftArm.add(handL, cuffL);
      torsoGroup.add(leftArm);

      rightArm = new THREE.Group();
      rightArm.position.set(0.62, 0.1, 0.04);
      const handR = handL.clone();
      const cuffR = cuffL.clone();
      rightArm.add(handR, cuffR);
      torsoGroup.add(rightArm);

      // Dummy leg groups (for unified animator)
      leftLeg = new THREE.Group();
      rightLeg = new THREE.Group();
    } else {
      // === HUMANOID RIG: CYBER RUNNER or HOLO ARCHITECT ===
      const isArch = config.archetype === 'architect';

      torsoGroup = new THREE.Group();
      torsoGroup.position.y = 1.05;
      bodyRig.add(torsoGroup);

      // Chest armor / coat torso
      const chest = new THREE.Mesh(
        new THREE.BoxGeometry(isArch ? 0.56 : 0.62, isArch ? 0.72 : 0.64, isArch ? 0.34 : 0.36),
        suitMat
      );
      chest.position.y = 0.28;
      torsoGroup.add(chest);

      // Glowing reactor core strip
      const reactor = new THREE.Mesh(
        isArch ? new THREE.BoxGeometry(0.08, 0.5, 0.05) : new THREE.OctahedronGeometry(0.11, 0),
        accentMat
      );
      reactor.position.set(0, 0.34, 0.19);
      torsoGroup.add(reactor);

      // Collar / shoulders
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 24), darkJointMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.62;
      torsoGroup.add(collar);

      if (isArch) {
        // Futuristic flowing neon coat tail
        const cloak = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.56, 0.92, 8, 1, true),
          suitMat
        );
        cloak.material = suitMat.clone();
        cloak.material.side = THREE.DoubleSide;
        cloak.position.y = -0.34;
        torsoGroup.add(cloak);
        const hemGlow = new THREE.Mesh(
          new THREE.TorusGeometry(0.55, 0.025, 8, 16),
          accentMat
        );
        hemGlow.rotation.x = Math.PI / 2;
        hemGlow.position.y = -0.78;
        torsoGroup.add(hemGlow);
      } else {
        // Tactical Runner shoulder pads & waist belt
        const padL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.38), suitMat);
        padL.position.set(-0.42, 0.56, 0);
        padL.rotation.z = 0.25;
        const padR = padL.clone();
        padR.position.x = 0.42;
        padR.rotation.z = -0.25;
        torsoGroup.add(padL, padR);

        const belt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.34), darkJointMat);
        belt.position.y = -0.05;
        const beltGlow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.04), accentMat);
        beltGlow.position.set(0, -0.05, 0.18);
        torsoGroup.add(belt, beltGlow);
      }

      // Head + glowing cyberpunk visor
      headGroup = new THREE.Group();
      headGroup.position.y = 0.88;
      torsoGroup.add(headGroup);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(isArch ? 0.38 : 0.4, isArch ? 0.42 : 0.4, 0.4),
        suitMat
      );
      headGroup.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.18), visorMat);
      visor.position.set(0, 0.04, 0.14);
      headGroup.add(visor);

      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.42), accentMat);
      crest.position.set(0, 0.21, 0);
      headGroup.add(crest);

      // Arms (pivoted at shoulder)
      const makeArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * (isArch ? 0.4 : 0.44), 0.54, 0);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.62, 12), suitMat);
        upper.position.y = -0.28;
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.02, 8, 16), accentMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.y = -0.5;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), darkJointMat);
        hand.position.y = -0.62;
        pivot.add(upper, cuff, hand);
        torsoGroup.add(pivot);
        return pivot;
      };
      leftArm = makeArm(-1);
      rightArm = makeArm(1);

      // Legs (pivoted at hip)
      const makeLeg = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.17, 0.96, 0);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.86, 12), darkJointMat);
        leg.position.y = -0.43;
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.16, 0.3), suitMat);
        boot.position.set(0, -0.88, 0.05);
        const bootGlow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.31), accentMat);
        bootGlow.position.set(0, -0.94, 0.05);
        pivot.add(leg, boot, bootGlow);
        bodyRig.add(pivot);
        return pivot;
      };
      leftLeg = makeLeg(-1);
      rightLeg = makeLeg(1);
    }

    // === SCAN CONE (for emote [5] Scan) ===
    scanCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 1.5, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: accentMat.color,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scanCone.rotation.x = -Math.PI / 2;
    scanCone.position.set(0, 0.02, 0.95);
    headGroup.add(scanCone);

    // === ACCESSORIES ===
    if (config.accessory === 'halo') {
      haloMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.026, 10, 36),
        new THREE.MeshBasicMaterial({ color: accentMat.color })
      );
      haloMesh.rotation.x = Math.PI / 2.2;
      haloMesh.position.y = 0.44;
      headGroup.add(haloMesh);
    } else if (config.accessory === 'wings') {
      wingsGroup = new THREE.Group();
      wingsGroup.position.set(0, 0.4, -0.26);
      const wingMat = new THREE.MeshBasicMaterial({
        color: accentMat.color,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.95, 0.55, -0.25, 0.72, -0.42, -0.18]), 3)
      );
      const wingR = new THREE.Mesh(geo, wingMat);
      const wingL = new THREE.Mesh(geo, wingMat);
      wingL.scale.x = -1;
      wingsGroup.add(wingR, wingL);
      torsoGroup.add(wingsGroup);
    } else if (config.accessory === 'drone') {
      companionDrone = new THREE.Group();
      const dBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), suitMat);
      const dEye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), visorMat);
      dEye.position.z = 0.12;
      const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 24), accentMat);
      dRing.rotation.x = Math.PI / 2;
      companionDrone.add(dBody, dEye, dRing);
      bodyRig.add(companionDrone);
    }
  }

  buildGeometry();

  // Floating nameplate sprite
  const nameMat = new THREE.SpriteMaterial({
    map: createNameplateTexture(config.name, config.accentColor),
    transparent: true,
    depthWrite: false,
  });
  const nameplate = new THREE.Sprite(nameMat);
  nameplate.position.y = 2.68;
  nameplate.scale.set(2.35, 0.44, 1);
  root.add(nameplate);

  // Floating emote / speech bubble sprite
  const bubbleMat = new THREE.SpriteMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const bubble = new THREE.Sprite(bubbleMat);
  bubble.position.y = 3.22;
  bubble.scale.set(2.55, 0.52, 1);
  bubble.visible = false;
  root.add(bubble);

  // State
  let emote = null;
  let emoteTimer = 0;
  let bubbleTimer = 0;
  let pulseTimer = 0;
  let walkPhase = 0;

  function showBubble(text, duration = 2.6) {
    if (bubbleMat.map) bubbleMat.map.dispose();
    bubbleMat.map = createBubbleTexture(text, config.accentColor);
    bubbleMat.needsUpdate = true;
    bubble.visible = true;
    bubbleTimer = duration;
  }

  function triggerEmote(emoteId, bubbleText = null) {
    emote = emoteId;
    emoteTimer = emoteId === 'dance' ? 3.8 : 2.3;
    if (bubbleText) showBubble(bubbleText, emoteTimer);
    if (emoteId === 'pulse' || emoteId === 'cheer') {
      pulseTimer = 1.0;
    }
  }

  function triggerPulse() {
    pulseTimer = 1.0;
  }

  function updateConfig(patch) {
    const rebuild =
      (patch.archetype && patch.archetype !== config.archetype) ||
      (patch.accessory !== undefined && patch.accessory !== config.accessory);
    Object.assign(config, patch);

    suitMat.color.set(config.suitColor);
    accentMat.color.set(config.accentColor);
    accentMat.emissive.set(config.accentColor);
    visorMat.color.set(config.accentColor);
    pulseRingMat.color.set(config.accentColor);

    if (rebuild) buildGeometry();

    if (nameMat.map) nameMat.map.dispose();
    nameMat.map = createNameplateTexture(config.name, config.accentColor);
    nameMat.needsUpdate = true;
  }

  function update(dt, elapsed, { speed = 0, isGrounded = true, jumpVel = 0, sitting = false } = {}) {
    // Base idle reset lerps
    const moving = !sitting && speed > 0.25 && isGrounded;
    if (moving) walkPhase += dt * Math.min(speed * 1.9, 14);

    // Subtle body bob / hover / seated cushion lowering
    if (sitting) {
      if (config.archetype === 'synth') {
        bodyRig.position.y = -0.1 + Math.sin(elapsed * 2.0) * 0.04;
      } else {
        bodyRig.position.y = -0.38;
      }
      torsoGroup.rotation.x = -0.08 + Math.sin(elapsed * 1.2) * 0.03;
    } else if (config.archetype === 'synth') {
      bodyRig.position.y = Math.sin(elapsed * 2.8) * 0.12 + (moving ? 0.08 : 0);
      torsoGroup.rotation.x = Math.min(speed * 0.03, 0.22);
    } else {
      bodyRig.position.y = moving ? Math.abs(Math.sin(walkPhase)) * 0.08 : Math.sin(elapsed * 2.1) * 0.02;
      torsoGroup.rotation.x = moving ? 0.06 : 0;
    }

    // Default locomotion or seated limb pose
    const swing = moving ? Math.sin(walkPhase) * Math.min(speed * 0.12, 0.72) : 0;
    if (sitting && config.archetype !== 'synth') {
      leftLeg.rotation.x = -Math.PI * 0.48;
      rightLeg.rotation.x = -Math.PI * 0.48;
      leftArm.rotation.x = -0.58;
      rightArm.rotation.x = -0.58;
      leftArm.rotation.z = -0.18;
      rightArm.rotation.z = 0.18;
    } else {
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.85;
      rightArm.rotation.x = swing * 0.85;
      leftArm.rotation.z = moving ? -0.1 : Math.sin(elapsed * 1.6) * 0.04 - 0.1;
      rightArm.rotation.z = moving ? 0.1 : -Math.sin(elapsed * 1.6) * 0.04 + 0.1;
    }
    torsoGroup.rotation.y = 0;
    torsoGroup.rotation.z = 0;
    headGroup.rotation.set(sitting ? -0.14 : 0, 0, 0);
    if (scanCone) scanCone.material.opacity = 0;

    // Airborne stretch
    if (!isGrounded) {
      const stretch = 1 + Math.min(Math.abs(jumpVel) * 0.02, 0.12);
      bodyRig.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      leftArm.rotation.x = -0.6;
      rightArm.rotation.x = -0.6;
    } else {
      bodyRig.scale.lerp(new THREE.Vector3(1, 1, 1), 0.18);
    }

    // === EMOTE ANIMATIONS ===
    if (emote && emoteTimer > 0) {
      emoteTimer -= dt;
      const t = elapsed;
      if (emote === 'wave') {
        rightArm.rotation.x = -2.45;
        rightArm.rotation.z = 0.55 + Math.sin(t * 14) * 0.48;
        headGroup.rotation.z = Math.sin(t * 4) * 0.1;
      } else if (emote === 'dance') {
        torsoGroup.rotation.y = Math.sin(t * 7) * 0.28;
        torsoGroup.rotation.z = Math.sin(t * 3.5) * 0.1;
        if (!sitting) bodyRig.position.y = Math.abs(Math.sin(t * 7)) * 0.24;
        leftArm.rotation.x = -1.6 + Math.sin(t * 7) * 0.85;
        rightArm.rotation.x = -1.6 - Math.sin(t * 7) * 0.85;
        leftArm.rotation.z = -0.55;
        rightArm.rotation.z = 0.55;
        headGroup.rotation.y = Math.sin(t * 3.5) * 0.25;
      } else if (emote === 'cheer') {
        leftArm.rotation.x = -2.75;
        rightArm.rotation.x = -2.75;
        leftArm.rotation.z = -0.45 + Math.sin(t * 10) * 0.12;
        rightArm.rotation.z = 0.45 - Math.sin(t * 10) * 0.12;
        if (!sitting) bodyRig.position.y = Math.abs(Math.sin(t * 8.5)) * 0.36;
      } else if (emote === 'salute') {
        torsoGroup.rotation.x = 0.32;
        headGroup.rotation.x = 0.16;
        rightArm.rotation.x = -1.25;
        rightArm.rotation.z = -0.35;
      } else if (emote === 'scan') {
        rightArm.rotation.x = -1.85;
        rightArm.rotation.z = -0.35;
        headGroup.rotation.y = Math.sin(t * 4.5) * 0.45;
        if (scanCone) scanCone.material.opacity = 0.32 + Math.sin(t * 12) * 0.1;
      } else if (emote === 'pulse') {
        if (!sitting) bodyRig.position.y = 0.42 + Math.sin(t * 8) * 0.1;
        leftArm.rotation.z = -1.2;
        rightArm.rotation.z = 1.2;
        if (!sitting) torsoGroup.rotation.y = t * 5.2;
      }
      if (emoteTimer <= 0) emote = null;
    }

    // Accessories motion
    if (haloMesh) {
      haloMesh.rotation.z = elapsed * 1.4;
      haloMesh.position.y = 0.45 + Math.sin(elapsed * 2.5) * 0.04;
    }
    if (wingsGroup) {
      const flap = Math.sin(elapsed * 3.2) * 0.18;
      wingsGroup.children[0].rotation.y = -0.25 + flap;
      wingsGroup.children[1].rotation.y = 0.25 - flap;
    }
    if (companionDrone) {
      const a = elapsed * 1.45;
      companionDrone.position.set(
        Math.cos(a) * 0.92,
        2.1 + Math.sin(elapsed * 3.0) * 0.14,
        Math.sin(a) * 0.72
      );
      companionDrone.rotation.y = -a;
    }

    // Speech bubble fade
    if (bubbleTimer > 0) {
      bubbleTimer -= dt;
      const alpha = bubbleTimer < 0.45 ? bubbleTimer / 0.45 : 1;
      bubbleMat.opacity = Math.max(0, alpha);
      bubble.position.y = 3.22 + (1 - alpha) * 0.14;
      if (bubbleTimer <= 0) bubble.visible = false;
    }

    // Pulse shockwave ring
    if (pulseTimer > 0) {
      pulseTimer = Math.max(0, pulseTimer - dt * 1.15);
      const p = 1 - pulseTimer;
      pulseRing.scale.setScalar(1 + p * 4.2);
      pulseRingMat.opacity = pulseTimer * 0.85;
    }
  }

  return {
    root,
    config,
    update,
    updateConfig,
    triggerEmote,
    triggerPulse,
    showBubble,
    getActiveEmote: () => emote,
  };
}
