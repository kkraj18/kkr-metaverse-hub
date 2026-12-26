import './styles/main.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { EMOTES } from './data/projects.js';
import { buildAtrium, ATRIUM_RADIUS, CORE_COLLISION_RADIUS } from './scene/atrium.js';
import { buildPortals } from './scene/portals.js';
import { buildCinemaLounge } from './scene/cinema.js';
import { createAvatar } from './avatars/avatarFactory.js';
import { createNpcManager } from './avatars/npcManager.js';
import { createHUD } from './ui/hud.js';
import { createMinimap } from './ui/minimap.js';
import { sound } from './audio/sound.js';

const STORAGE_KEY = 'kkr_nexus_avatar_v1';

function loadAvatarConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        name: parsed.name || 'EXPLORER',
        archetype: parsed.archetype || 'runner',
        suitColor: parsed.suitColor || '#141724',
        accentColor: parsed.accentColor || '#22d3ee',
        accessory: parsed.accessory || 'halo',
      };
    }
  } catch {}
  return {
    name: 'EXPLORER',
    archetype: 'runner',
    suitColor: '#141724',
    accentColor: '#22d3ee',
    accessory: 'halo',
  };
}

function saveAvatarConfig(cfg) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {}
}

// === RENDERER, SCENE & POST-PROCESSING ===
const canvas = document.getElementById('metaverse-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 220);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.42, // tasteful crisp neon bloom strength
  0.55,
  0.86
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// === BUILD WORLD ===
const atrium = buildAtrium(scene);
const portalSystem = buildPortals(scene);
const cinema = buildCinemaLounge(scene);
const npcManager = createNpcManager(scene, portalSystem.portals, cinema);

// === PLAYER AVATAR ===
const avatarConfig = loadAvatarConfig();
const player = createAvatar(avatarConfig);
player.root.position.set(0, 0, 9.2);
player.root.rotation.y = Math.PI;
scene.add(player.root);

// Click-to-move glowing floor waypoint ring
const waypointRing = new THREE.Mesh(
  new THREE.RingGeometry(0.32, 0.48, 32),
  new THREE.MeshBasicMaterial({
    color: '#22d3ee',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
waypointRing.rotation.x = -Math.PI / 2;
waypointRing.position.y = 0.06;
scene.add(waypointRing);

// Player physics state
const playerState = {
  velY: 0,
  isGrounded: true,
  yaw: Math.PI,
  speed: 0,
  moveTarget: null,
  waypointFade: 0,
};

// Camera orbit state
const camState = {
  orbitYaw: 0, // behind player looking toward -Z (Center Cinema Screen)
  orbitPitch: 0.28,
  distance: 7.4,
  customizing: false,
  currentPos: new THREE.Vector3(-1.55, 2.35, 13.7),
  currentLook: new THREE.Vector3(-0.7, 2.05, 1.5),
};

// Input state
const keys = new Set();
const joystick = { x: 0, y: 0 };
let isDragging = false;
let dragMoved = 0;
let lastPointer = { x: 0, y: 0 };

// === EMOTE HANDLER ===
function triggerPlayerEmote(emoteId) {
  const def = EMOTES.find((e) => e.id === emoteId);
  if (!def) return;
  const idx = EMOTES.indexOf(def);
  player.triggerEmote(emoteId, def.bubble);
  sound.playEmote(idx);
}

// === CINEMA LOUNGE SEATING ===
let playerSeat = null;

function sitAtCinema(preferredSeatIdx = null) {
  // Release previous seat if moving
  if (playerSeat && playerSeat.occupant === 'player') {
    playerSeat.occupant = null;
  }

  let seat = null;
  if (preferredSeatIdx !== null && cinema.seats[preferredSeatIdx]) {
    const candidate = cinema.seats[preferredSeatIdx];
    if (!candidate.occupant || candidate.occupant === 'player') {
      seat = candidate;
    }
  }
  if (!seat) {
    seat = cinema.seats.find((s) => !s.occupant) || cinema.seats[1];
  }

  seat.occupant = 'player';
  playerSeat = seat;
  playerState.moveTarget = null;
  playerState.velY = 0;
  playerState.isGrounded = true;
  playerState.speed = 0;
  player.root.position.copy(seat.worldPos);
  playerState.yaw = seat.yaw;
  player.root.rotation.y = seat.yaw;
  player.triggerPulse();
  player.showBubble('Taking a seat 🎬', 2.4);
  sound.playPortalOpen();
  hud.openCinemaOverlay();
}

function standUpFromCinema() {
  if (!playerSeat) {
    hud.closeCinemaOverlay();
    return;
  }
  const seat = playerSeat;
  if (seat.occupant === 'player') seat.occupant = null;
  playerSeat = null;
  hud.closeCinemaOverlay();
  // Step cleanly just in front of the center theater deck facing the giant screen
  player.root.position.set(seat.worldPos.x * 0.65, 0, 5.2);
  playerState.yaw = Math.PI;
  player.root.rotation.y = Math.PI;
  player.triggerPulse();
  sound.playStepClick();
}

function handleCinemaReaction(reaction) {
  player.triggerEmote(reaction.emote, reaction.bubble);
  cinema.spawnEmojiBurst(reaction.emoji, player.root.position, 4);
  npcManager.onPlayerCinemaReaction(reaction);
}

// === TELEPORT HANDLER ===
function teleportTo(target) {
  if (playerSeat) standUpFromCinema();
  sound.playTeleport();
  playerState.moveTarget = null;
  playerState.velY = 0;
  playerState.isGrounded = true;

  if (target === 'center') {
    player.root.position.set(0, 0, 6.2);
    playerState.yaw = Math.PI;
    camState.orbitYaw = 0;
  } else {
    const portal = portalSystem.portals[target];
    if (!portal) return;
    player.root.position.copy(portal.standPos);
    const faceYaw = Math.atan2(
      portal.position.x - portal.standPos.x,
      portal.position.z - portal.standPos.z
    );
    playerState.yaw = faceYaw;
    camState.orbitYaw = faceYaw + Math.PI;
  }
  player.root.rotation.y = playerState.yaw;
  player.triggerPulse();
}

// === HUD ===
const hud = createHUD({
  portals: portalSystem.portals,
  initialAvatar: avatarConfig,
  onEnterAtrium: () => {
    player.triggerPulse();
    player.triggerEmote('wave', `Welcome, ${player.config.name}!`);
    sound.playPortalOpen();
  },
  onAvatarChange: (patch) => {
    player.updateConfig(patch);
    saveAvatarConfig(player.config);
    waypointRing.material.color.set(player.config.accentColor);
  },
  onEmote: triggerPlayerEmote,
  onTeleport: teleportTo,
  onCustomizeOpenChange: (open) => {
    camState.customizing = open;
    if (open) {
      player.triggerEmote('salute');
    }
  },
  onJoystickMove: (x, y) => {
    joystick.x = x;
    joystick.y = y;
    if (Math.abs(x) > 0.1 || Math.abs(y) > 0.1) {
      if (playerSeat) standUpFromCinema();
      playerState.moveTarget = null;
    }
  },
  onSitCinema: () => sitAtCinema(),
  onStandCinema: standUpFromCinema,
  onCinemaReaction: handleCinemaReaction,
});

const minimap = createMinimap(hud.minimapCanvas, ATRIUM_RADIUS);

// === KEYBOARD CONTROLS ===
window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

  const code = e.code;
  keys.add(code);

  if (code === 'Escape') {
    if (hud.isModalOpen()) hud.closeModal();
    else if (playerSeat || hud.isCinemaOpen()) standUpFromCinema();
    else hud.closeDrawers();
    return;
  }

  if (hud.isLobbyOpen() || hud.isModalOpen()) return;

  // Stand up automatically if pressing Space or WASD/Arrows while seated
  if (playerSeat && (code === 'Space' || code === 'KeyW' || code === 'KeyS' || code === 'KeyA' || code === 'KeyD')) {
    standUpFromCinema();
    return;
  }

  if (code === 'Space' && playerState.isGrounded) {
    playerState.velY = 7.8;
    playerState.isGrounded = false;
    sound.playChime(320, 0.12);
  }

  if (code === 'KeyE' && activeTarget) {
    if (activeTarget.type === 'cinema') {
      sitAtCinema();
    } else if (activeTarget.portal) {
      hud.openModal(activeTarget.portal.project);
    }
  }

  // Emotes 1–6
  if (code.startsWith('Digit')) {
    const num = Number(code.replace('Digit', ''));
    if (num >= 1 && num <= EMOTES.length) {
      triggerPlayerEmote(EMOTES[num - 1].id);
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

// === POINTER ORBIT, CLICK-TO-MOVE & RAYCAST ===
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

canvas.addEventListener('pointerdown', (e) => {
  if (hud.isLobbyOpen() || hud.isModalOpen()) return;
  isDragging = true;
  dragMoved = 0;
  lastPointer = { x: e.clientX, y: e.clientY };
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;
  dragMoved += Math.abs(dx) + Math.abs(dy);
  lastPointer = { x: e.clientX, y: e.clientY };

  camState.orbitYaw -= dx * 0.0058;
  camState.orbitPitch = THREE.MathUtils.clamp(camState.orbitPitch + dy * 0.0046, 0.06, 0.92);
});

window.addEventListener('pointerup', (e) => {
  if (!isDragging) return;
  isDragging = false;
  if (dragMoved > 8 || hud.isLobbyOpen() || hud.isModalOpen()) return;

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  // 1. Check Executive Cinema Lounge seat / screen clicks
  const cinemaHits = raycaster.intersectObjects(cinema.clickTargets, false);
  if (cinemaHits.length > 0) {
    const hitData = cinemaHits[0].object.userData;
    if (hitData.cinemaSeatIndex !== undefined) {
      sitAtCinema(hitData.cinemaSeatIndex);
    } else {
      sitAtCinema();
    }
    return;
  }

  // 2. Check NPC clicks (wave back!)
  const npcHits = raycaster.intersectObjects(npcManager.clickTargets, false);
  if (npcHits.length > 0) {
    const idx = npcHits[0].object.userData.npcIndex;
    npcManager.greetNpc(idx);
    player.triggerEmote('wave', 'Hey!');
    sound.playChime(660, 0.14);
    return;
  }

  // 3. Check Portal clicks (open XR preview!)
  const portalHits = raycaster.intersectObjects(portalSystem.clickTargets, false);
  if (portalHits.length > 0) {
    const idx = portalHits[0].object.userData.portalIndex;
    const p = portalSystem.portals[idx];
    if (p) {
      hud.openModal(p.project);
      return;
    }
  }

  // 4. Click on floor to walk (stands up if seated)
  const floorHits = raycaster.intersectObject(atrium.floor, false);
  if (floorHits.length > 0) {
    const pt = floorHits[0].point;
    const r = Math.hypot(pt.x, pt.z);
    if (r < ATRIUM_RADIUS - 0.8 && r > CORE_COLLISION_RADIUS + 0.5) {
      if (playerSeat) standUpFromCinema();
      playerState.moveTarget = new THREE.Vector3(pt.x, 0, pt.z);
      waypointRing.position.set(pt.x, 0.07, pt.z);
      playerState.waypointFade = 1.0;
      sound.playStepClick();
    }
  }
});

canvas.addEventListener(
  'wheel',
  (e) => {
    if (hud.isLobbyOpen() || hud.isModalOpen()) return;
    camState.distance = THREE.MathUtils.clamp(camState.distance + e.deltaY * 0.0045, 3.8, 13.5);
  },
  { passive: true }
);

// === RESIZE HANDLER ===
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
});

// === MAIN ANIMATION LOOP ===
let activePortal = null;
let activeTarget = null;
let lastTime = performance.now();
let elapsed = 0;
let firstFrame = true;

const moveVec = new THREE.Vector3();
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const desiredCamPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;

  // Player movement (paused while seated, customizing, or in lobby/modal)
  const canMove = !playerSeat && !hud.isLobbyOpen() && !hud.isModalOpen() && !camState.customizing;
  moveVec.set(0, 0, 0);

  if (canMove) {
    let inputX = joystick.x;
    let inputZ = joystick.y;
    if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;

    if (Math.abs(inputX) > 0.05 || Math.abs(inputZ) > 0.05) {
      playerState.moveTarget = null;
      camForward.set(-Math.sin(camState.orbitYaw), 0, -Math.cos(camState.orbitYaw));
      camRight.set(Math.cos(camState.orbitYaw), 0, -Math.sin(camState.orbitYaw));
      moveVec.addScaledVector(camForward, -inputZ);
      moveVec.addScaledVector(camRight, inputX);
      if (moveVec.lengthSq() > 1) moveVec.normalize();
    } else if (playerState.moveTarget) {
      moveVec.subVectors(playerState.moveTarget, player.root.position);
      moveVec.y = 0;
      if (moveVec.length() < 0.35) {
        playerState.moveTarget = null;
        moveVec.set(0, 0, 0);
      } else {
        moveVec.normalize();
      }
    }
  }

  const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const maxSpeed = sprinting ? 9.6 : 6.0;
  const moveSpeed = moveVec.length() * maxSpeed;

  if (playerSeat) {
    player.root.position.copy(playerSeat.worldPos);
    player.root.rotation.y = playerSeat.yaw;
    playerState.speed = 0;
  } else {
    player.root.position.x += moveVec.x * maxSpeed * dt;
    player.root.position.z += moveVec.z * maxSpeed * dt;
    playerState.speed = moveSpeed;

    // Smooth avatar facing toward movement
    if (moveSpeed > 0.25) {
      const targetYaw = Math.atan2(moveVec.x, moveVec.z);
      let diff = targetYaw - playerState.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerState.yaw += diff * Math.min(dt * 12, 1);
      player.root.rotation.y = playerState.yaw;
    }

    // Gravity & jump
    if (!playerState.isGrounded || playerState.velY > 0) {
      player.root.position.y += playerState.velY * dt;
      playerState.velY -= 21 * dt;
      if (player.root.position.y <= 0) {
        player.root.position.y = 0;
        playerState.velY = 0;
        playerState.isGrounded = true;
      }
    }

    // Collisions: keep player inside Atrium & prevent walking straight through the screen panel
    const distFromCenter = Math.hypot(player.root.position.x, player.root.position.z);
    if (CORE_COLLISION_RADIUS > 0 && distFromCenter < CORE_COLLISION_RADIUS) {
      const nx = player.root.position.x / Math.max(distFromCenter, 0.001);
      const nz = player.root.position.z / Math.max(distFromCenter, 0.001);
      player.root.position.x = nx * CORE_COLLISION_RADIUS;
      player.root.position.z = nz * CORE_COLLISION_RADIUS;
    } else if (distFromCenter > ATRIUM_RADIUS - 0.6) {
      const nx = player.root.position.x / distFromCenter;
      const nz = player.root.position.z / distFromCenter;
      player.root.position.x = nx * (ATRIUM_RADIUS - 0.6);
      player.root.position.z = nz * (ATRIUM_RADIUS - 0.6);
    }
    if (Math.abs(player.root.position.x) < 4.0 && player.root.position.z > -2.95 && player.root.position.z < -2.05) {
      player.root.position.z = player.root.position.z > -2.5 ? -2.05 : -2.95;
    }
  }

  // Waypoint ring pulse
  if (playerState.waypointFade > 0) {
    playerState.waypointFade = Math.max(0, playerState.waypointFade - dt * 1.4);
    waypointRing.material.opacity = playerState.waypointFade * 0.85;
    waypointRing.scale.setScalar(1 + (1 - playerState.waypointFade) * 1.3);
  }

  // Detect nearest interactive target (XR portal or Center Executive Cinema Lounge)
  let nextTarget = null;
  let nearestPortal = null;
  const cinemaDist = player.root.position.distanceTo(cinema.centerWorld);
  if (!playerSeat && cinemaDist < 6.4) {
    nextTarget = { type: 'cinema' };
  } else {
    let nearestDist = 5.4;
    for (const p of portalSystem.portals) {
      const d = player.root.position.distanceTo(p.position);
      if (d < nearestDist) {
        nearestDist = d;
        nearestPortal = p;
      }
    }
    if (nearestPortal) {
      nextTarget = { type: 'portal', portal: nearestPortal };
    }
  }
  activePortal = nearestPortal;
  const targetKey = nextTarget ? (nextTarget.type === 'cinema' ? 'cinema' : nextTarget.portal.project.id) : null;
  const prevKey = activeTarget ? (activeTarget.type === 'cinema' ? 'cinema' : activeTarget.portal.project.id) : null;
  if (targetKey !== prevKey) {
    activeTarget = nextTarget;
    hud.setProximityTarget(activeTarget);
  }

  // === CAMERA MODES ===
  if (hud.isLobbyOpen()) {
    // Cinematic hero framing: Avatar on right, Center Cinema Screen + seated audience + soaring Nexus Crown behind!
    player.root.rotation.y = Math.sin(elapsed * 0.55) * 0.35 - 0.18;
    desiredCamPos.set(
      player.root.position.x - 1.55 + Math.sin(elapsed * 0.22) * 0.35,
      2.35 + Math.sin(elapsed * 0.35) * 0.08,
      player.root.position.z + 4.5
    );
    desiredLook.set(player.root.position.x - 0.7, 2.05, 1.5);
  } else if (playerSeat) {
    // Cozy Cinema Theater framing looking over seated avatars toward the giant glowing center screen
    const toScreen = new THREE.Vector3().subVectors(cinema.screenWorld, playerSeat.worldPos);
    toScreen.y = 0;
    toScreen.normalize();
    desiredCamPos
      .copy(playerSeat.worldPos)
      .addScaledVector(toScreen, -5.2)
      .add(new THREE.Vector3(0, 3.1, 0));
    desiredLook.copy(cinema.screenWorld).add(new THREE.Vector3(0, -0.35, 0));
  } else if (camState.customizing) {
    // Close-up Studio framing shifted slightly right so left side stays open for world view
    const fwdX = Math.sin(playerState.yaw);
    const fwdZ = Math.cos(playerState.yaw);
    const rightX = Math.cos(playerState.yaw);
    const rightZ = -Math.sin(playerState.yaw);
    desiredCamPos.set(
      player.root.position.x + fwdX * 3.8 + rightX * 0.9,
      2.05,
      player.root.position.z + fwdZ * 3.8 + rightZ * 0.9
    );
    desiredLook.set(
      player.root.position.x + rightX * 0.65,
      1.35,
      player.root.position.z + rightZ * 0.65
    );
  } else {
    // Smooth Third-Person Orbit Camera
    const horiz = Math.cos(camState.orbitPitch) * camState.distance;
    const vert = Math.sin(camState.orbitPitch) * camState.distance;
    desiredCamPos.set(
      player.root.position.x + Math.sin(camState.orbitYaw) * horiz,
      player.root.position.y + 1.9 + vert,
      player.root.position.z + Math.cos(camState.orbitYaw) * horiz
    );
    const camR = Math.hypot(desiredCamPos.x, desiredCamPos.z);
    if (camR > ATRIUM_RADIUS + 0.4) {
      const clampScale = (ATRIUM_RADIUS + 0.4) / camR;
      desiredCamPos.x *= clampScale;
      desiredCamPos.z *= clampScale;
    }
    desiredLook.set(player.root.position.x, player.root.position.y + 1.65, player.root.position.z);
  }

  camState.currentPos.lerp(desiredCamPos, Math.min(dt * 6.5, 1));
  camState.currentLook.lerp(desiredLook, Math.min(dt * 8.0, 1));
  camera.position.copy(camState.currentPos);
  camera.lookAt(camState.currentLook);

  // Update world systems
  atrium.update(elapsed);
  portalSystem.update(elapsed, activePortal?.project.id || null);
  cinema.update(dt, elapsed, targetKey === 'cinema' || !!playerSeat);
  player.update(dt, elapsed, {
    speed: playerState.speed,
    isGrounded: playerState.isGrounded,
    jumpVel: playerState.velY,
    sitting: !!playerSeat,
  });
  npcManager.update(dt, elapsed, player.root.position);

  // Update minimap radar
  if (!hud.isLobbyOpen()) {
    minimap.render({
      playerPos: player.root.position,
      playerYaw: playerState.yaw,
      portals: portalSystem.portals,
      npcs: npcManager.npcs,
      activePortalId: activePortal?.project.id || null,
      cinemaPos: cinema.centerWorld,
      elapsed,
    });
  }

  composer.render();

  if (firstFrame) {
    firstFrame = false;
    const loader = document.getElementById('loading-screen');
    if (loader) {
      setTimeout(() => loader.classList.add('hidden'), 320);
    }
  }
}

requestAnimationFrame(animate);
