/**
 * GothicAudioEngine.ts
 * 
 * High-fidelity, zero-latency Web Audio synthesis engine for gothic atmospheric cues,
 * contextual spell effects, monster death acoustics, UI navigation stingers,
 * and musical stingers (combat win fanfare and mournful party death theme).
 */

export class GothicAudioEngine {
  private static instance: GothicAudioEngine;
  private ctx: AudioContext | null = null;

  private constructor() {}

  public static getInstance(): GothicAudioEngine {
    if (!this.instance) {
      this.instance = new GothicAudioEngine();
    }
    return this.instance;
  }

  /**
   * Initializes or resumes the AudioContext on user gesture.
   */
  public getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch((err) => console.warn('[GothicAudioEngine] Resume failed:', err));
    }

    return this.ctx;
  }

  // =========================================================================
  // 1. UI FEEDBACK: QUICK SPOOKY KEYPRESS & EMPHATIC NAVIGATION GONG
  // =========================================================================

  /**
   * Quick, spooky gothic keypress:
   * A spectral keyclick featuring an eerie minor third overtone with rapid exponential decay (45ms).
   */
  public playQuickKeypress(volume: number = 0.35) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.45, now);
    masterGain.connect(ctx.destination);

    // Fundamental transient
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(520, now); // E5
    osc1.frequency.exponentialRampToValueAtTime(260, now + 0.045);
    gain1.gain.setValueAtTime(0.8, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc1.connect(gain1);
    gain1.connect(masterGain);

    // Minor third spectral overtone (eerie gothic resonance)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(622, now); // G5 (minor third)
    gain2.gain.setValueAtTime(0.5, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc2.connect(gain2);
    gain2.connect(masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.05);
    osc2.stop(now + 0.06);
  }

  /**
   * Emphatic screen transition / menu item stinger:
   * A resonant, deep gothic bronze cathedral bell / gong with a 1.8-second warm decay.
   * Distinctly longer and more emphatic than a standard keypress.
   */
  public playEmphaticNavigation(volume: number = 0.5) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.6, now);
    masterGain.connect(ctx.destination);

    // Cathedral bell partials (fundamental + bell overtone ratios)
    const partials = [
      { ratio: 1.0, gain: 0.85, decay: 1.8 },   // A2 ~110 Hz
      { ratio: 2.0, gain: 0.45, decay: 1.4 },   // Octave
      { ratio: 2.76, gain: 0.35, decay: 1.2 },  // Minor tierce
      { ratio: 4.07, gain: 0.25, decay: 0.9 },  // Quint
      { ratio: 5.43, gain: 0.15, decay: 0.6 },  // Decime
    ];

    const fundamental = 110.0; // A2 deep resonant bell

    partials.forEach(({ ratio, gain, decay }) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamental * ratio, now);

      oscGain.gain.setValueAtTime(gain, now);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(oscGain);
      oscGain.connect(masterGain);

      osc.start(now);
      osc.stop(now + decay);
    });

    // Subtle strike transient (iron clapper impact)
    const strikeNoise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.06), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.015));
    }
    strikeNoise.buffer = buffer;

    const strikeFilter = ctx.createBiquadFilter();
    strikeFilter.type = 'bandpass';
    strikeFilter.frequency.setValueAtTime(800, now);
    strikeFilter.Q.setValueAtTime(2.0, now);

    strikeNoise.connect(strikeFilter);
    strikeFilter.connect(masterGain);

    strikeNoise.start(now);
  }

  // =========================================================================
  // 2. CONTEXTUAL SPELL CASTING AUDIO EFFECTS
  // =========================================================================

  /**
   * Fire spell: Roaring flame whoosh with crackle (Fireball, Flame Strike, Dragon's Breath).
   */
  public playFireSpell(volume: number = 0.6) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.9;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.7, now);
    masterGain.connect(ctx.destination);

    // Roaring noise swept through lowpass
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.9, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    // Low fiery drone pitch
    const drone = ctx.createOscillator();
    const droneGain = ctx.createGain();
    drone.type = 'sawtooth';
    drone.frequency.setValueAtTime(140, now);
    drone.frequency.exponentialRampToValueAtTime(65, now + dur);
    droneGain.gain.setValueAtTime(0.4, now);
    droneGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    drone.connect(droneGain);
    droneGain.connect(filter);

    noise.start(now);
    drone.start(now);
    drone.stop(now + dur);
  }

  /**
   * Lightning / Thunder spell: High electric arc zap followed by explosive thunder clap.
   */
  public playLightningSpell(volume: number = 0.65) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.75, now);
    masterGain.connect(ctx.destination);

    // Initial electric zap (fast frequency modulation)
    const zapOsc = ctx.createOscillator();
    const zapGain = ctx.createGain();
    zapOsc.type = 'sawtooth';
    zapOsc.frequency.setValueAtTime(2200, now);
    zapOsc.frequency.exponentialRampToValueAtTime(320, now + 0.1);
    zapGain.gain.setValueAtTime(0.85, now);
    zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    zapOsc.connect(zapGain);
    zapGain.connect(masterGain);
    zapOsc.start(now);
    zapOsc.stop(now + 0.12);

    // Thunder boom (sub-bass boom with noise tail)
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(110, now + 0.04);
    boomOsc.frequency.exponentialRampToValueAtTime(35, now + 0.85);
    boomGain.gain.setValueAtTime(0.01, now);
    boomGain.gain.setValueAtTime(0.9, now + 0.06);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    boomOsc.connect(boomGain);
    boomGain.connect(masterGain);
    boomOsc.start(now + 0.04);
    boomOsc.stop(now + 0.85);
  }

  /**
   * Holy / Radiant / Healing spell: Shimmering celestial bell chord (Lance of Faith, Healing Word).
   */
  public playHolySpell(volume: number = 0.55) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.6, now);
    masterGain.connect(ctx.destination);

    // Radiant chord: D5 (587.3 Hz), A5 (880 Hz), D6 (1174.6 Hz), F#6 (1479.9 Hz)
    const freqs = [587.33, 880.0, 1174.66, 1479.98];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);

      gain.gain.setValueAtTime(0.01, now + idx * 0.05);
      gain.gain.linearRampToValueAtTime(0.45 / (idx + 1), now + idx * 0.05 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(now + idx * 0.05);
      osc.stop(now + 1.3);
    });
  }

  /**
   * Cold / Frost spell: Glassy crystalline freeze with biting icy wind.
   */
  public playColdSpell(volume: number = 0.55) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.6, now);
    masterGain.connect(ctx.destination);

    // Shimmering high crystalline frequencies
    const freqs = [1200, 1750, 2400, 3100];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.8);
    });
  }

  // =========================================================================
  // 3. COMBAT IMPACTS: CRASHING METAL WEAPON HITS
  // =========================================================================

  /**
   * Crashing metal-on-metal sword strike with resonant blade ring.
   */
  public playMetalWeaponHit(volume: number = 0.65) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.7, now);
    masterGain.connect(ctx.destination);

    // Sharp metallic ringing partials
    const ringFreqs = [1240, 1860, 2480];
    ringFreqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.55);
    });

    // Metallic impact crunch
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.025));
    }
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1400, now);

    noise.connect(filter);
    filter.connect(masterGain);
    noise.start(now);
  }

  // =========================================================================
  // 4. MONSTER DEATH SOUNDS BY SPECIES
  // =========================================================================

  /**
   * Skeletons: Rapid burst of clicking, clattering dry bones collapsing to the floor.
   */
  public playSkeletonDeath(volume: number = 0.6) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const clicks = 7;
    for (let i = 0; i < clicks; i++) {
      const clickTime = now + i * 0.045 + (Math.random() * 0.02);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800 + Math.random() * 600, clickTime);
      gain.gain.setValueAtTime(volume * (0.6 - i * 0.06), clickTime);
      gain.gain.exponentialRampToValueAtTime(0.001, clickTime + 0.035);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(clickTime);
      osc.stop(clickTime + 0.04);
    }
  }

  /**
   * Zombie / Golem: Agonizing low guttural undead groan pitching downward.
   */
  public playZombieDeath(volume: number = 0.6) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.75;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + dur);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(550, now);
    filter.frequency.linearRampToValueAtTime(320, now + dur);
    filter.Q.setValueAtTime(3.5, now);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(volume * 0.65, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + dur);
  }

  /**
   * Wolf / Beast: Fading pained whimpering yelp sliding downward.
   */
  public playWolfDeath(volume: number = 0.55) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.55;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(850, now);
    osc.frequency.linearRampToValueAtTime(980, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(280, now + dur);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(volume * 0.6, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + dur);
  }

  /**
   * Ghost / Wraith: Supernatural eerie fading howling wail.
   */
  public playGhostDeath(volume: number = 0.55) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.85;

    // Filtered noise howl
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(580, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(300, now + dur);
    filter.Q.setValueAtTime(5.0, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(volume * 0.7, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
  }

  /**
   * Spider / Swarm: Chitinous crunch and high skittering hiss.
   */
  public playSpiderDeath(volume: number = 0.55) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Crunch transient
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(350, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.08);
    gain.gain.setValueAtTime(volume * 0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);

    // Hiss decay
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.35), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.09));
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2800, now);
    noise.connect(filter);
    filter.connect(ctx.destination);
    noise.start(now);
  }

  /**
   * Gargoyle / Stone: Heavy crumbling stone fracture crash.
   */
  public playStoneCrumble(volume: number = 0.65) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.6;
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.15));
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume * 0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  // =========================================================================
  // 5. MUSICAL STINGERS: COMBAT WIN FANFARE & MOURNFUL PARTY DEATH THEME
  // =========================================================================

  /**
   * Combat win: Triumphant short heroic brass fanfare (approx. 2.8 seconds).
   * Uplifting ascending fifth (G4 -> C5) and major triad (E5, G5, high C6) with brass harmonics.
   */
  public playCombatWinFanfare(volume: number = 0.6) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.7, now);
    masterGain.connect(ctx.destination);

    // Heroic brass progression notes: [timeOffset, freq, duration]
    const notes = [
      { t: 0.00, f: 392.00, d: 0.22 }, // G4
      { t: 0.24, f: 523.25, d: 0.24 }, // C5
      { t: 0.50, f: 659.25, d: 0.24 }, // E5
      { t: 0.76, f: 783.99, d: 0.35 }, // G5
      { t: 1.15, f: 1046.50, d: 1.40 }, // High C6 triumphant chord sustain
    ];

    notes.forEach(({ t, f, d }) => {
      const osc = ctx.createOscillator();
      const oscHarmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      // Brass-like mix of sawtooth and triangle
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + t);
      oscHarmonic.type = 'triangle';
      oscHarmonic.frequency.setValueAtTime(f * 2, now + t);

      gain.gain.setValueAtTime(0.01, now + t);
      gain.gain.linearRampToValueAtTime(0.35, now + t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + d);

      osc.connect(gain);
      oscHarmonic.connect(gain);
      gain.connect(masterGain);

      osc.start(now + t);
      oscHarmonic.start(now + t);
      osc.stop(now + t + d);
      oscHarmonic.stop(now + t + d);
    });
  }

  /**
   * Party death: Sad, mournful gothic funeral theme (approx. 4.0 seconds).
   * Low tolling funeral bell (A2 ~110Hz) + solemn descending minor progression (D minor -> Bb -> A).
   */
  public playPartyDeathTheme(volume: number = 0.65) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.75, now);
    masterGain.connect(ctx.destination);

    // Low tolling funeral gong
    const gong = ctx.createOscillator();
    const gongGain = ctx.createGain();
    gong.type = 'sine';
    gong.frequency.setValueAtTime(92.5, now); // F#2 deep toll
    gongGain.gain.setValueAtTime(0.85, now);
    gongGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
    gong.connect(gongGain);
    gongGain.connect(masterGain);
    gong.start(now);
    gong.stop(now + 3.8);

    // Mournful minor chords: D minor (D3, F3, A3) -> Bb (Bb2, D3, F3) -> A minor (A2, C3, E3)
    const chords = [
      { t: 0.15, notes: [146.83, 174.61, 220.00], d: 1.3 }, // D minor
      { t: 1.45, notes: [116.54, 146.83, 174.61], d: 1.3 }, // Bb major
      { t: 2.75, notes: [110.00, 130.81, 164.81], d: 1.8 }, // A minor solemn resolution
    ];

    chords.forEach(({ t, notes, d }) => {
      notes.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + t);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(380, now + t);

        gain.gain.setValueAtTime(0.01, now + t);
        gain.gain.linearRampToValueAtTime(0.22, now + t + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + t + d);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);

        osc.start(now + t);
        osc.stop(now + t + d);
      });
    });
  }
}
