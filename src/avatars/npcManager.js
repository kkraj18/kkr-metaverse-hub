import * as THREE from 'three';
import { createAvatar } from './avatarFactory.js';
import { NPC_PROFILES, EMOTES, REACTIONS } from '../data/projects.js';

/**
 * Manages autonomous ambient AI / NPC visitors strolling the sci-fi atrium
 * and sitting together inside the Executive Cinema Lounge!
 */
export function createNpcManager(scene, portals, cinema = null) {
  const npcs = [];
  const clickTargets = [];

  NPC_PROFILES.forEach((profile, i) => {
    const avatar = createAvatar({
      name: profile.name,
      archetype: profile.archetype,
      suitColor: profile.suitColor,
      accentColor: profile.accentColor,
      accessory: profile.accessory,
    });

    // Spawn evenly around mid walkway ring
    const startAngle = (i / NPC_PROFILES.length) * Math.PI * 2 + 0.4;
    const startR = 10.5 + (i % 2) * 2.2;
    avatar.root.position.set(Math.cos(startAngle) * startR, 0, Math.sin(startAngle) * startR);
    avatar.root.rotation.y = startAngle + Math.PI;
    scene.add(avatar.root);

    // Clickable hitbox to wave at NPCs
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 2.5, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.25;
    hit.userData.npcIndex = i;
    avatar.root.add(hit);
    clickTargets.push(hit);

    const npc = {
      profile,
      avatar,
      state: 'idle',
      timer: 1.5 + Math.random() * 3.5,
      target: avatar.root.position.clone(),
      targetPortal: portals[i % portals.length],
      seat: null,
      reactTimer: 3 + Math.random() * 4,
      speed: 2.3 + Math.random() * 0.9,
      greetCooldown: 0,
    };
    npcs.push(npc);
  });

  // Start 2 ambient visitors right inside the Cinema Lounge seats so it looks alive on arrival!
  if (cinema && cinema.seats.length >= 6) {
    const initialSeats = [cinema.seats[0], cinema.seats[4]];
    initialSeats.forEach((seat, idx) => {
      const npc = npcs[idx];
      if (!npc) return;
      seat.occupant = npc.profile.name;
      npc.seat = seat;
      npc.state = 'seated';
      npc.timer = 18 + Math.random() * 14;
      npc.avatar.root.position.copy(seat.worldPos);
      npc.avatar.root.rotation.y = seat.yaw;
    });
  }

  function releaseSeat(npc) {
    if (npc.seat && npc.seat.occupant === npc.profile.name) {
      npc.seat.occupant = null;
    }
    npc.seat = null;
  }

  function pickNextDestination(npc) {
    releaseSeat(npc);

    // 30% chance to stroll over and watch the Executive Intro Video inside the Cinema Lounge
    if (cinema && Math.random() < 0.32) {
      const freeSeat = cinema.seats.find((s) => !s.occupant);
      const seatedCount = cinema.seats.filter((s) => s.occupant && s.occupant !== 'player').length;
      if (freeSeat && seatedCount < 3) {
        freeSeat.occupant = npc.profile.name;
        npc.seat = freeSeat;
        npc.targetPortal = null;
        npc.target.copy(freeSeat.worldPos);
        npc.state = 'to_seat';
        return;
      }
    }

    // 55% visit a portal, 45% stroll near mid ring
    if (Math.random() < 0.65) {
      const p = portals[Math.floor(Math.random() * portals.length)];
      npc.targetPortal = p;
      const jitterX = (Math.random() - 0.5) * 2.4;
      const jitterZ = (Math.random() - 0.5) * 2.4;
      npc.target.set(p.standPos.x + jitterX, 0, p.standPos.z + jitterZ);
    } else {
      const a = Math.random() * Math.PI * 2;
      const r = 7.2 + Math.random() * 7.2;
      npc.targetPortal = null;
      npc.target.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    npc.state = 'walk';
  }

  function greetNpc(index) {
    const npc = npcs[index];
    if (!npc) return;
    const thought = npc.profile.thoughts[Math.floor(Math.random() * npc.profile.thoughts.length)];
    npc.avatar.triggerEmote('wave', thought);
    if (npc.state !== 'seated') {
      npc.state = 'idle';
      npc.timer = 4.0;
    }
  }

  // Trigger cheers from seated NPCs when the player expresses a feeling!
  function onPlayerCinemaReaction(reaction) {
    if (!cinema) return;
    npcs.forEach((npc) => {
      if (npc.state === 'seated' && Math.random() < 0.72) {
        setTimeout(() => {
          if (npc.state !== 'seated') return;
          const r = Math.random() < 0.5 ? reaction : REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
          npc.avatar.triggerEmote(r.emote, r.bubble);
          cinema.spawnEmojiBurst(r.emoji, npc.avatar.root.position, 2);
        }, 350 + Math.random() * 700);
      }
    });
  }

  function update(dt, elapsed, playerPos) {
    const tmpDir = new THREE.Vector3();

    npcs.forEach((npc) => {
      npc.greetCooldown = Math.max(0, npc.greetCooldown - dt);
      let currentSpeed = 0;

      if (npc.state === 'seated' && npc.seat) {
        npc.avatar.root.position.copy(npc.seat.worldPos);
        npc.avatar.root.rotation.y = npc.seat.yaw;
        npc.timer -= dt;
        npc.reactTimer -= dt;
        if (npc.reactTimer <= 0) {
          npc.reactTimer = 6 + Math.random() * 7;
          const r = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
          npc.avatar.triggerEmote(r.emote, r.bubble);
          if (cinema) cinema.spawnEmojiBurst(r.emoji, npc.avatar.root.position, 2);
        }
        if (npc.timer <= 0) {
          releaseSeat(npc);
          pickNextDestination(npc);
        }
        npc.avatar.update(dt, elapsed, { speed: 0, isGrounded: true, sitting: true });
        return;
      }

      if (npc.state === 'walk' || npc.state === 'to_seat') {
        tmpDir.subVectors(npc.target, npc.avatar.root.position);
        tmpDir.y = 0;
        const dist = tmpDir.length();

        if (dist < 0.65 || (npc.walkTime || 0) > 16) {
          npc.walkTime = 0;
          if (npc.state === 'to_seat' && npc.seat && dist < 1.2) {
            npc.state = 'seated';
            npc.timer = 16 + Math.random() * 14;
            npc.reactTimer = 2 + Math.random() * 3;
            npc.avatar.root.position.copy(npc.seat.worldPos);
            npc.avatar.root.rotation.y = npc.seat.yaw;
            npc.avatar.showBubble('Watching Intro Video 🎬', 2.8);
          } else {
            if (npc.state === 'to_seat') releaseSeat(npc);
            npc.state = 'idle';
            npc.timer = 3.5 + Math.random() * 5.0;
            if (Math.random() < 0.55) {
              const choices = ['scan', 'wave', 'cheer', 'dance'];
              const pick = choices[Math.floor(Math.random() * choices.length)];
              const emoteObj = EMOTES.find((e) => e.id === pick);
              const msg =
                Math.random() < 0.65
                  ? npc.profile.thoughts[Math.floor(Math.random() * npc.profile.thoughts.length)]
                  : emoteObj?.bubble;
              npc.avatar.triggerEmote(pick, msg);
            }
          }
        } else {
          npc.walkTime = (npc.walkTime || 0) + dt;
          tmpDir.normalize();

          // Gently steer around the thin center cinema screen backplate (never blocking seats!)
          const px = npc.avatar.root.position.x;
          const pz = npc.avatar.root.position.z;
          if (Math.abs(px) < 4.3 && pz > -3.1 && pz < -1.9) {
            const steerSide = px >= 0 ? 1 : -1;
            tmpDir.x += steerSide * 1.4;
            tmpDir.normalize();
          }

          npc.avatar.root.position.x += tmpDir.x * npc.speed * dt;
          npc.avatar.root.position.z += tmpDir.z * npc.speed * dt;
          currentSpeed = npc.speed;

          const targetYaw = Math.atan2(tmpDir.x, tmpDir.z);
          let diff = targetYaw - npc.avatar.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          npc.avatar.root.rotation.y += diff * Math.min(dt * 7, 1);
        }
      } else {
        npc.timer -= dt;
        if (npc.targetPortal) {
          const lookYaw = Math.atan2(
            npc.targetPortal.position.x - npc.avatar.root.position.x,
            npc.targetPortal.position.z - npc.avatar.root.position.z
          );
          let diff = lookYaw - npc.avatar.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          npc.avatar.root.rotation.y += diff * Math.min(dt * 3, 1);
        }

        const playerDist = npc.avatar.root.position.distanceTo(playerPos);
        if (playerDist < 3.4 && npc.greetCooldown <= 0) {
          npc.greetCooldown = 14;
          const lookYaw = Math.atan2(
            playerPos.x - npc.avatar.root.position.x,
            playerPos.z - npc.avatar.root.position.z
          );
          npc.avatar.root.rotation.y = lookYaw;
          npc.avatar.triggerEmote('wave', npc.profile.thoughts[Math.floor(Math.random() * npc.profile.thoughts.length)]);
          npc.timer = Math.max(npc.timer, 3.0);
        }

        if (npc.timer <= 0) pickNextDestination(npc);
      }

      npc.avatar.update(dt, elapsed, { speed: currentSpeed, isGrounded: true, sitting: false });
    });
  }

  return { npcs, clickTargets, greetNpc, onPlayerCinemaReaction, update };
}
