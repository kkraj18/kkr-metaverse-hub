/**
 * Procedural Web Audio API sci-fi ambience & crisp interaction SFX
 * Zero external audio assets required.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.ambientGain = null;
    this.ambientNodes = [];
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this._startAmbience();
      this.playChime(660, 0.16);
    } else {
      this._stopAmbience();
    }
    return this.enabled;
  }

  _startAmbience() {
    const ctx = this._ensureCtx();
    if (!ctx || this.ambientNodes.length > 0) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 1.8);
    master.connect(ctx.destination);
    this.ambientGain = master;

    // Warm futuristic D-minor9 drone pad
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.8;
    filter.connect(master);

    const freqs = [73.42, 110.0, 146.83, 220.0];
    const oscs = freqs.map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.35 : 0.18;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return osc;
    });

    // Subtle slow LFO sweeping filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.ambientNodes = [...oscs, lfo];
  }

  _stopAmbience() {
    if (this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(Math.max(this.ambientGain.gain.value, 0.001), now);
      this.ambientGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    }
    const nodes = this.ambientNodes;
    this.ambientNodes = [];
    setTimeout(() => {
      nodes.forEach((n) => {
        try {
          n.stop();
          n.disconnect();
        } catch {}
      });
    }, 550);
  }

  playChime(freq = 587.33, duration = 0.22) {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  playPortalOpen() {
    if (!this.enabled) return;
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => this.playChime(n, 0.34), i * 55);
    });
  }

  playTeleport() {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  playEmote(index = 0) {
    if (!this.enabled) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = scale[index % scale.length];
    this.playChime(base, 0.16);
    setTimeout(() => this.playChime(base * 1.25, 0.22), 75);
  }

  playStepClick() {
    if (!this.enabled) return;
    this.playChime(420, 0.09);
  }
}

export const sound = new SoundEngine();
