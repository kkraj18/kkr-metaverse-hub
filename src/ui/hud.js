import {
  AVATAR_ARCHETYPES,
  ACCENT_SWATCHES,
  SUIT_SWATCHES,
  ACCESSORIES,
  EMOTES,
  INTRO_VIDEO,
  REACTIONS,
} from '../data/projects.js';
import { sound } from '../audio/sound.js';

const REACTIONS_STORAGE_KEY = 'kkk_nexus_cinema_reactions_v1';

function loadReactionCounts() {
  const defaults = {};
  REACTIONS.forEach((r) => {
    defaults[r.id] = 0;
  });
  try {
    const raw = localStorage.getItem(REACTIONS_STORAGE_KEY);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {}
  return defaults;
}

function saveReactionCounts(counts) {
  try {
    localStorage.setItem(REACTIONS_STORAGE_KEY, JSON.stringify(counts));
  } catch {}
}

function escapeAttr(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );
}

/**
 * Builds and manages the entire interactive HUD, Lobby, Avatar Studio,
 * Portal Directory, Proximity Prompt, Cinema Screening Overlay, and Live XR Preview Modal.
 */
export function createHUD({
  portals,
  initialAvatar,
  onEnterAtrium,
  onAvatarChange,
  onEmote,
  onTeleport,
  onCustomizeOpenChange,
  onJoystickMove,
  onSitCinema,
  onStandCinema,
  onCinemaReaction,
}) {
  const root = document.getElementById('hud-root');
  const safeName = escapeAttr(initialAvatar.name);
  const reactionCounts = loadReactionCounts();

  root.innerHTML = `
    <!-- Top-Left Brand & Quick Links -->
    <div class="hud-top-left hud-inworld hidden">
      <div class="brand-card glass">
        <div class="brand-logo">KKK</div>
        <div>
          <div class="brand-title">KKK NEXUS</div>
          <div class="brand-status"><span class="live-dot"></span>7 XR PORTALS · INTRO CINEMA</div>
        </div>
      </div>
      <div class="quick-links">
        <a class="pill-link" href="https://kkraj18.github.io/kkr-portfolio/" target="_blank" rel="noopener noreferrer">← Portfolio</a>
        <a class="pill-link" href="https://kkraj18.github.io/kkr-portfolio/webxr-projects.html" target="_blank" rel="noopener noreferrer">XR Lab ↗</a>
      </div>
    </div>

    <!-- Top-Right Radar Minimap & Controls -->
    <div class="hud-top-right hud-inworld hidden">
      <div class="minimap-wrap">
        <canvas id="minimap-canvas" width="244" height="244"></canvas>
      </div>
      <div class="hud-actions">
        <button id="btn-cinema-quick" class="icon-btn" type="button" title="Watch Intro Video">🎬 Intro</button>
        <button id="btn-avatar" class="icon-btn" type="button" title="Customize Avatar">✦ Avatar</button>
        <button id="btn-sound" class="icon-btn" type="button" title="Toggle Ambient Audio">🔇 Audio</button>
      </div>
    </div>

    <!-- Proximity Prompt (Portals or Cinema Seats) -->
    <div id="proximity-prompt" class="proximity-prompt">
      <span class="prompt-key">E</span>
      <div class="prompt-info">
        <strong id="prompt-title">Portal</strong>
        <small id="prompt-badge">WEBXR</small>
      </div>
      <button id="prompt-launch" class="prompt-launch" type="button">Launch ↗</button>
    </div>

    <!-- Desktop Controls Hint -->
    <div class="controls-hint glass hud-inworld hidden">
      <b>WASD / Arrows</b> Move · <b>Shift</b> Sprint · <b>Space</b> Jump<br/>
      <b>Drag</b> Orbit · <b>Click seat/floor</b> · <b>1–6</b> Emotes · <b>E</b> Interact
    </div>

    <!-- Mobile Virtual Joystick -->
    <div id="joystick-zone" class="joystick-zone hud-inworld hidden">
      <div id="joystick-knob" class="joystick-knob"></div>
    </div>

    <!-- Bottom Emote & Portal Dock -->
    <div class="hud-bottom glass hud-inworld hidden">
      ${EMOTES.map(
        (e) =>
          `<button class="emote-btn" data-emote="${e.id}" type="button" title="${e.label} (${e.key})">
            <span class="key">${e.key}</span>
            <span>${e.icon}</span>
            <span class="label">${e.label}</span>
          </button>`
      ).join('')}
      <div class="dock-divider"></div>
      <button id="btn-portals" class="dock-btn" type="button">◈ Portals (9)</button>
    </div>

    <!-- Entry Lobby Overlay (floating over live 3D atrium!) -->
    <div id="lobby-overlay" class="lobby-overlay">
      <div class="lobby-card">
        <div class="lobby-eyebrow"><span class="live-dot"></span>KARTHIKEYAN // METAVERSE HUB</div>
        <h1>Enter KKK Nexus</h1>
        <p class="lead">
          Explore a cyberpunk sci-fi atrium linking all 7 live WebXR &amp; Three.js projects plus an Executive Cinema Lounge where avatars sit, watch the intro video, and react live.
        </p>

        <div>
          <label class="field-label" for="lobby-name">DISPLAY NAME</label>
          <input id="lobby-name" class="text-input" maxlength="16" placeholder="EXPLORER" value="${safeName}" />
        </div>

        <div>
          <span class="field-label">AVATAR ARCHETYPE</span>
          <div class="arch-grid" id="lobby-arch-grid">
            ${AVATAR_ARCHETYPES.map(
              (a) => `
              <button class="arch-btn ${a.id === initialAvatar.archetype ? 'active' : ''}" data-arch="${a.id}" type="button">
                <strong>${a.name}</strong>
                <small>${a.tagline}</small>
              </button>`
            ).join('')}
          </div>
        </div>

        <div>
          <span class="field-label">NEON ACCENT</span>
          <div class="swatch-row" id="lobby-accent-row">
            ${ACCENT_SWATCHES.map(
              (s) => `
              <button class="swatch-btn ${s.hex.toLowerCase() === initialAvatar.accentColor.toLowerCase() ? 'active' : ''}"
                data-accent="${s.hex}"
                title="${s.label}"
                style="background:${s.hex};color:${s.hex}"
                type="button"></button>`
            ).join('')}
          </div>
        </div>

        <button id="btn-enter" class="enter-btn" type="button">ENTER ATRIUM →</button>
      </div>
    </div>

    <!-- Slide-out Avatar Studio Drawer (Right) -->
    <aside id="avatar-drawer" class="drawer right glass">
      <div class="drawer-header">
        <h2>✦ AVATAR STUDIO</h2>
        <button id="avatar-drawer-close" class="drawer-close" type="button">×</button>
      </div>

      <div>
        <label class="field-label" for="studio-name">DISPLAY NAME</label>
        <input id="studio-name" class="text-input" maxlength="16" value="${safeName}" />
      </div>

      <div>
        <span class="field-label">ARCHETYPE</span>
        <div class="arch-grid" id="studio-arch-grid">
          ${AVATAR_ARCHETYPES.map(
            (a) => `
            <button class="arch-btn ${a.id === initialAvatar.archetype ? 'active' : ''}" data-arch="${a.id}" type="button">
              <strong>${a.name.split(' ')[1] || a.name}</strong>
              <small>${a.name.split(' ')[0]}</small>
            </button>`
          ).join('')}
        </div>
      </div>

      <div>
        <span class="field-label">SUIT FINISH</span>
        <div class="swatch-row" id="studio-suit-row">
          ${SUIT_SWATCHES.map(
            (s) => `
            <button class="swatch-btn ${s.hex.toLowerCase() === initialAvatar.suitColor.toLowerCase() ? 'active' : ''}"
              data-suit="${s.hex}" title="${s.label}" style="background:${s.hex};color:${s.hex}" type="button"></button>`
          ).join('')}
          <input id="studio-suit-picker" class="color-picker" type="color" value="${initialAvatar.suitColor}" title="Custom suit color" />
        </div>
      </div>

      <div>
        <span class="field-label">NEON GLOW</span>
        <div class="swatch-row" id="studio-accent-row">
          ${ACCENT_SWATCHES.map(
            (s) => `
            <button class="swatch-btn ${s.hex.toLowerCase() === initialAvatar.accentColor.toLowerCase() ? 'active' : ''}"
              data-accent="${s.hex}" title="${s.label}" style="background:${s.hex};color:${s.hex}" type="button"></button>`
          ).join('')}
          <input id="studio-accent-picker" class="color-picker" type="color" value="${initialAvatar.accentColor}" title="Custom neon accent" />
        </div>
      </div>

      <div>
        <span class="field-label">ACCESSORY</span>
        <div class="acc-grid" id="studio-acc-grid">
          ${ACCESSORIES.map(
            (a) => `
            <button class="acc-btn ${a.id === initialAvatar.accessory ? 'active' : ''}" data-acc="${a.id}" type="button">${a.label}</button>`
          ).join('')}
        </div>
      </div>

      <div>
        <span class="field-label">TEST EMOTE</span>
        <div class="acc-grid">
          ${EMOTES.map(
            (e) => `<button class="acc-btn" data-emote="${e.id}" type="button">${e.icon} ${e.label}</button>`
          ).join('')}
        </div>
      </div>
    </aside>

    <!-- Slide-out Portals & Quick Jump Drawer (Left) -->
    <aside id="portals-drawer" class="drawer left glass">
      <div class="drawer-header">
        <h2>◈ NEXUS DIRECTORY</h2>
        <button id="portals-drawer-close" class="drawer-close" type="button">×</button>
      </div>
      <div class="portal-list">
        <div class="portal-item" style="border-color:rgba(245,158,11,0.5)">
          <div class="portal-item-top">
            <span class="portal-dot" style="background:#f59e0b;box-shadow:0 0 8px #f59e0b"></span>
            <strong>Executive Intro Cinema</strong>
            <span class="portal-badge" style="color:#fde68a">VIDEO</span>
          </div>
          <div class="portal-item-btns">
            <button id="btn-dir-cinema" class="primary" type="button">🎬 Sit &amp; Watch Intro</button>
          </div>
        </div>
        <div class="portal-item">
          <div class="portal-item-top">
            <span class="portal-dot" style="background:#22d3ee"></span>
            <strong>Central Nexus Core</strong>
            <span class="portal-badge">SPAWN</span>
          </div>
          <div class="portal-item-btns">
            <button data-teleport="center" type="button">Teleport to Center</button>
          </div>
        </div>
        ${portals
          .map(
            (p, idx) => `
          <div class="portal-item">
            <div class="portal-item-top">
              <span class="portal-dot" style="background:${p.project.accent};box-shadow:0 0 8px ${p.project.accent}"></span>
              <strong>${p.project.title}</strong>
              <span class="portal-badge">${p.project.badge}</span>
            </div>
            <div class="portal-item-btns">
              <button data-teleport="${idx}" type="button">Warp</button>
              <button data-preview="${idx}" class="primary" type="button">Launch XR ↗</button>
            </div>
          </div>`
          )
          .join('')}
      </div>
    </aside>

    <!-- Executive Cinema Screening Overlay (Wix Intro Video + Express Feelings!) -->
    <div id="cinema-overlay" class="cinema-overlay hidden" role="dialog" aria-label="Executive Video Intro Cinema">
      <div class="cinema-header">
        <div class="cinema-header-title">
          <span class="cinema-live-dot"></span>
          <div>
            <h3>${INTRO_VIDEO.title}</h3>
            <small>${INTRO_VIDEO.subtitle}</small>
          </div>
        </div>
        <div class="cinema-actions">
          <a class="cinema-btn" href="${INTRO_VIDEO.openUrl}" target="_blank" rel="noopener noreferrer">Open Wix ↗</a>
          <button id="cinema-min-btn" class="cinema-btn" type="button">Minimize</button>
          <button id="cinema-stand-btn" class="cinema-btn stand" type="button">Stand Up</button>
        </div>
      </div>
      <div class="cinema-video-wrap">
        <iframe
          id="cinema-iframe"
          src=""
          title="Karthikeyan Executive Video Intro"
          scrolling="no"
          allow="autoplay; fullscreen; accelerometer; gyroscope"
        ></iframe>
      </div>
      <div class="cinema-reactions">
        <div class="cinema-reactions-label">
          <span>EXPRESS YOUR FEELINGS</span>
          <span id="cinema-total-reactions">Click an emoji to react live in the atrium!</span>
        </div>
        <div class="reaction-row">
          ${REACTIONS.map(
            (r) => `
            <button class="reaction-pill" data-reaction="${r.id}" type="button">
              <span>${r.emoji}</span>
              <span class="rlabel">${r.label}</span>
              <span class="reaction-count" id="rcount-${r.id}">${reactionCounts[r.id] || 0}</span>
            </button>`
          ).join('')}
        </div>
      </div>
    </div>

    <!-- Floating Emoji Reaction Layer -->
    <div id="cinema-emoji-layer" class="cinema-emoji-layer"></div>

    <!-- Live XR Project Preview Modal -->
    <div id="xr-modal" class="xr-modal hidden" role="dialog" aria-modal="true">
      <div class="xr-modal-shell">
        <div class="xr-modal-header">
          <div>
            <h3 id="xr-modal-title">Project</h3>
            <small id="xr-modal-badge">WEBXR</small>
          </div>
          <div class="xr-modal-actions">
            <a id="xr-modal-external" href="#" target="_blank" rel="noopener noreferrer">Open Fullscreen ↗</a>
            <button id="xr-modal-close" class="drawer-close" type="button" aria-label="Close">×</button>
          </div>
        </div>
        <iframe
          id="xr-modal-iframe"
          class="xr-modal-iframe"
          src=""
          title="Live WebXR Experience Preview"
          allow="xr-spatial-tracking; camera; microphone; gyroscope; accelerometer; fullscreen"
        ></iframe>
      </div>
    </div>
  `;

  const lobbyOverlay = document.getElementById('lobby-overlay');
  const inworldNodes = root.querySelectorAll('.hud-inworld');
  const avatarDrawer = document.getElementById('avatar-drawer');
  const portalsDrawer = document.getElementById('portals-drawer');
  const btnAvatar = document.getElementById('btn-avatar');
  const btnPortals = document.getElementById('btn-portals');
  const btnSound = document.getElementById('btn-sound');
  const btnCinemaQuick = document.getElementById('btn-cinema-quick');
  const btnDirCinema = document.getElementById('btn-dir-cinema');
  const proximityPrompt = document.getElementById('proximity-prompt');
  const promptTitle = document.getElementById('prompt-title');
  const promptBadge = document.getElementById('prompt-badge');
  const promptLaunch = document.getElementById('prompt-launch');
  const modal = document.getElementById('xr-modal');
  const modalTitle = document.getElementById('xr-modal-title');
  const modalBadge = document.getElementById('xr-modal-badge');
  const modalExternal = document.getElementById('xr-modal-external');
  const modalIframe = document.getElementById('xr-modal-iframe');

  const cinemaOverlay = document.getElementById('cinema-overlay');
  const cinemaIframe = document.getElementById('cinema-iframe');
  const cinemaMinBtn = document.getElementById('cinema-min-btn');
  const cinemaStandBtn = document.getElementById('cinema-stand-btn');
  const emojiLayer = document.getElementById('cinema-emoji-layer');
  const totalReactionsEl = document.getElementById('cinema-total-reactions');

  const minimapCanvas = document.getElementById('minimap-canvas');

  let currentProximityTarget = null; // { type: 'portal', portal } | { type: 'cinema' }
  let avatarState = { ...initialAvatar };

  function updateTotalLabel() {
    const sum = Object.values(reactionCounts).reduce((a, b) => a + b, 0);
    totalReactionsEl.textContent = sum > 0 ? `${sum} total reaction${sum === 1 ? '' : 's'} shared!` : 'Click an emoji to react live!';
  }
  updateTotalLabel();

  function spawnOverlayEmoji(emoji) {
    for (let i = 0; i < 4; i++) {
      const el = document.createElement('span');
      el.className = 'float-emoji';
      el.textContent = emoji;
      el.style.left = `${22 + Math.random() * 56}%`;
      el.style.animationDelay = `${i * 0.08}s`;
      emojiLayer.appendChild(el);
      setTimeout(() => el.remove(), 2500);
    }
  }

  function syncAvatarUI() {
    document.getElementById('lobby-name').value = avatarState.name;
    document.getElementById('studio-name').value = avatarState.name;
    document.getElementById('studio-suit-picker').value = avatarState.suitColor;
    document.getElementById('studio-accent-picker').value = avatarState.accentColor;

    root.querySelectorAll('[data-arch]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.arch === avatarState.archetype);
    });
    root.querySelectorAll('[data-accent]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.accent.toLowerCase() === avatarState.accentColor.toLowerCase());
    });
    root.querySelectorAll('[data-suit]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.suit.toLowerCase() === avatarState.suitColor.toLowerCase());
    });
    root.querySelectorAll('[data-acc]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.acc === avatarState.accessory);
    });
  }

  function applyPatch(patch) {
    avatarState = { ...avatarState, ...patch };
    syncAvatarUI();
    onAvatarChange(avatarState);
  }

  ['lobby-name', 'studio-name'].forEach((id) => {
    document.getElementById(id).addEventListener('input', (e) => {
      const val = e.target.value.trim().toUpperCase() || 'EXPLORER';
      avatarState.name = val;
      onAvatarChange({ name: val });
      const other = id === 'lobby-name' ? 'studio-name' : 'lobby-name';
      document.getElementById(other).value = e.target.value;
    });
  });

  root.querySelectorAll('[data-arch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playChime(620, 0.14);
      applyPatch({ archetype: btn.dataset.arch });
    });
  });

  root.querySelectorAll('[data-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playChime(740, 0.12);
      applyPatch({ accentColor: btn.dataset.accent });
    });
  });

  root.querySelectorAll('[data-suit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playChime(500, 0.12);
      applyPatch({ suitColor: btn.dataset.suit });
    });
  });

  document.getElementById('studio-suit-picker').addEventListener('input', (e) => {
    applyPatch({ suitColor: e.target.value });
  });
  document.getElementById('studio-accent-picker').addEventListener('input', (e) => {
    applyPatch({ accentColor: e.target.value });
  });

  root.querySelectorAll('[data-acc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playChime(680, 0.14);
      applyPatch({ accessory: btn.dataset.acc });
    });
  });

  root.querySelectorAll('[data-emote]').forEach((btn) => {
    btn.addEventListener('click', () => onEmote(btn.dataset.emote));
  });

  document.getElementById('btn-enter').addEventListener('click', () => {
    lobbyOverlay.classList.add('hidden');
    inworldNodes.forEach((n) => n.classList.remove('hidden'));
    onEnterAtrium();
  });

  function setAvatarDrawer(open) {
    avatarDrawer.classList.toggle('open', open);
    btnAvatar.classList.toggle('active', open);
    onCustomizeOpenChange(open);
    if (open) setPortalsDrawer(false);
  }
  function setPortalsDrawer(open) {
    portalsDrawer.classList.toggle('open', open);
    btnPortals.classList.toggle('active', open);
    if (open) setAvatarDrawer(false);
  }

  btnAvatar.addEventListener('click', () => {
    sound.playStepClick();
    setAvatarDrawer(!avatarDrawer.classList.contains('open'));
  });
  document.getElementById('avatar-drawer-close').addEventListener('click', () => setAvatarDrawer(false));

  btnPortals.addEventListener('click', () => {
    sound.playStepClick();
    setPortalsDrawer(!portalsDrawer.classList.contains('open'));
  });
  document.getElementById('portals-drawer-close').addEventListener('click', () => setPortalsDrawer(false));

  btnSound.addEventListener('click', () => {
    const enabled = sound.toggle();
    btnSound.textContent = enabled ? '🔊 Audio' : '🔇 Audio';
    btnSound.classList.toggle('active', enabled);
  });

  btnCinemaQuick.addEventListener('click', () => {
    setAvatarDrawer(false);
    setPortalsDrawer(false);
    if (onSitCinema) onSitCinema();
  });

  btnDirCinema.addEventListener('click', () => {
    setPortalsDrawer(false);
    if (onSitCinema) onSitCinema();
  });

  // Cinema overlay controls
  cinemaMinBtn.addEventListener('click', () => {
    const minimized = cinemaOverlay.classList.toggle('minimized');
    cinemaMinBtn.textContent = minimized ? 'Show Video' : 'Minimize';
  });

  cinemaStandBtn.addEventListener('click', () => {
    if (onStandCinema) onStandCinema();
  });

  // Express Your Feelings reactions
  root.querySelectorAll('[data-reaction]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = REACTIONS.find((item) => item.id === btn.dataset.reaction);
      if (!r) return;
      reactionCounts[r.id] = (reactionCounts[r.id] || 0) + 1;
      saveReactionCounts(reactionCounts);
      const countEl = document.getElementById(`rcount-${r.id}`);
      if (countEl) countEl.textContent = String(reactionCounts[r.id]);
      updateTotalLabel();
      spawnOverlayEmoji(r.emoji);
      sound.playChime(780, 0.16);
      if (onCinemaReaction) onCinemaReaction(r);
    });
  });

  root.querySelectorAll('[data-teleport]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.teleport;
      onTeleport(target === 'center' ? 'center' : Number(target));
      if (window.innerWidth <= 820) setPortalsDrawer(false);
    });
  });

  root.querySelectorAll('[data-preview]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = portals[Number(btn.dataset.preview)];
      if (p) openModal(p.project);
    });
  });

  promptLaunch.addEventListener('click', () => {
    if (!currentProximityTarget) return;
    if (currentProximityTarget.type === 'cinema') {
      if (onSitCinema) onSitCinema();
    } else if (currentProximityTarget.portal) {
      openModal(currentProximityTarget.portal.project);
    }
  });

  function openModal(project) {
    sound.playPortalOpen();
    modalTitle.textContent = project.title;
    modalBadge.textContent = project.badge;
    modalExternal.href = project.url;
    modalIframe.src = project.url;
    modal.classList.remove('hidden');
  }

  function closeModal() {
    modal.classList.add('hidden');
    modalIframe.src = '';
  }

  function openCinemaOverlay() {
    cinemaOverlay.classList.remove('minimized');
    cinemaMinBtn.textContent = 'Minimize';
    if (!cinemaIframe.src || cinemaIframe.src === window.location.href) {
      cinemaIframe.src = INTRO_VIDEO.url;
    }
    cinemaOverlay.classList.remove('hidden');
    btnCinemaQuick.classList.add('active');
    proximityPrompt.classList.remove('visible');
  }

  function closeCinemaOverlay() {
    cinemaOverlay.classList.add('hidden');
    cinemaIframe.src = '';
    btnCinemaQuick.classList.remove('active');
  }

  document.getElementById('xr-modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  function setProximityTarget(target) {
    currentProximityTarget = target;
    if (target && lobbyOverlay.classList.contains('hidden') && cinemaOverlay.classList.contains('hidden')) {
      if (target.type === 'cinema') {
        promptTitle.textContent = INTRO_VIDEO.title;
        promptBadge.textContent = 'SIT & WATCH INTRO';
        promptLaunch.textContent = 'Sit & Watch 🎬';
        proximityPrompt.style.borderColor = 'rgba(245, 158, 11, 0.75)';
      } else {
        promptTitle.textContent = target.portal.project.title;
        promptBadge.textContent = target.portal.project.badge;
        promptLaunch.textContent = 'Launch ↗';
        proximityPrompt.style.borderColor = `${target.portal.project.accent}aa`;
      }
      proximityPrompt.classList.add('visible');
    } else {
      proximityPrompt.classList.remove('visible');
    }
  }

  // Mobile Virtual Joystick
  const joyZone = document.getElementById('joystick-zone');
  const joyKnob = document.getElementById('joystick-knob');
  let joyActive = false;
  let joyOrigin = { x: 0, y: 0 };

  const resetJoy = () => {
    joyActive = false;
    joyKnob.style.transform = 'translate(0px, 0px)';
    onJoystickMove(0, 0);
  };

  joyZone.addEventListener('pointerdown', (e) => {
    joyActive = true;
    const rect = joyZone.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    joyZone.setPointerCapture(e.pointerId);
  });
  joyZone.addEventListener('pointermove', (e) => {
    if (!joyActive) return;
    const maxR = 32;
    const dx = e.clientX - joyOrigin.x;
    const dy = e.clientY - joyOrigin.y;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, maxR);
    const nx = d > 0 ? (dx / d) * clamped : 0;
    const ny = d > 0 ? (dy / d) * clamped : 0;
    joyKnob.style.transform = `translate(${nx}px, ${ny}px)`;
    onJoystickMove(nx / maxR, ny / maxR);
  });
  joyZone.addEventListener('pointerup', resetJoy);
  joyZone.addEventListener('pointercancel', resetJoy);

  return {
    minimapCanvas,
    openModal,
    closeModal,
    isModalOpen: () => !modal.classList.contains('hidden'),
    openCinemaOverlay,
    closeCinemaOverlay,
    isCinemaOpen: () => !cinemaOverlay.classList.contains('hidden'),
    setProximityTarget,
    isLobbyOpen: () => !lobbyOverlay.classList.contains('hidden'),
    closeDrawers: () => {
      setAvatarDrawer(false);
      setPortalsDrawer(false);
    },
  };
}
