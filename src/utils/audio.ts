export type MusicScene =
  | 'title'
  | 'pallet'
  | 'city'
  | 'nature'
  | 'forest'
  | 'ocean'
  | 'mystic'
  | 'battle'
  | 'boss';

export const MUSIC_SCENE_LABELS: Record<MusicScene, string> = {
  title: 'Abertura Heróica',
  pallet: 'Vila Natal',
  city: 'Metrópole',
  nature: 'Rota de Aventura',
  forest: 'Floresta Mística',
  ocean: 'Costa Tropical',
  mystic: 'Caverna & Montanha',
  battle: 'Batalha Selvagem',
  boss: 'Duelo de Campeão',
};

export const MUSIC_SCENE_LABELS_EN: Record<MusicScene, string> = {
  title: 'Heroic Overture',
  pallet: 'Hometown',
  city: 'Metropolis',
  nature: 'Adventure Route',
  forest: 'Mystic Forest',
  ocean: 'Tropical Coast',
  mystic: 'Cave & Mountain',
  battle: 'Wild Battle',
  boss: 'Champion Duel',
};

type LeadTimbre = 'hero_brass' | 'flute' | 'synth_lead' | 'marimba' | 'steel_pan' | 'crystal' | 'battle_lead';
type DrumStyle = 'none' | 'light' | 'march' | 'groove' | 'tropical' | 'rock';

interface SceneTrack {
  stepMs: number;
  leadTimbre: LeadTimbre;
  drumStyle: DrumStyle;
  bassOctave: number;
  padVol: number;
  leadVol: number;
  bassVol: number;
  reverbSend: number;
  /** 32-step pattern (4 bars of 8 eighth-note steps). null = rest, -1 = sustain previous */
  melody: (number | null)[];
  /** 32-step counter/arp layer */
  arp: (number | null)[];
  /** 32-step bassline in MIDI */
  bass: (number | null)[];
  /** 4 chords (one per 8-step bar) in MIDI */
  chords: number[][];
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI constants for clean, exact pitch composition
const C2 = 36, D2 = 38, Eb2 = 39, E2 = 40, F2 = 41, Fs2 = 42, G2 = 43, Ab2 = 44, A2 = 45, Bb2 = 46, B2 = 47;
const C3 = 48, Cs3 = 49, D3 = 50, Eb3 = 51, E3 = 52, F3 = 53, Fs3 = 54, G3 = 55, Ab3 = 56, A3 = 57, Bb3 = 58, B3 = 59;
const C4 = 60, Cs4 = 61, D4 = 62, Eb4 = 63, E4 = 64, F4 = 65, Fs4 = 66, G4 = 67, Ab4 = 68, A4 = 69, Bb4 = 70, B4 = 71;
const C5 = 72, Cs5 = 73, D5 = 74, Eb5 = 75, E5 = 76, F5 = 77, Fs5 = 78, G5 = 79, Ab5 = 80, A5 = 81, Bb5 = 82, B5 = 83;
const C6 = 84, D6 = 86, E6 = 88;
const _ = null;

const SCENE_TRACKS: Record<MusicScene, SceneTrack> = {
  // 1. Title Screen: Grand Heroic Adventure Overture (D Major, ~118 BPM)
  title: {
    stepMs: 254,
    leadTimbre: 'hero_brass',
    drumStyle: 'march',
    bassOctave: 0,
    padVol: 0.13,
    leadVol: 0.15,
    bassVol: 0.14,
    reverbSend: 0.42,
    chords: [
      [D4, Fs4, A4],
      [B3, D4, Fs4, A4],
      [G3, B3, D4, Fs4],
      [A3, Cs4, E4, G4],
    ],
    bass: [
      D3, _, D3, A2, D3, _, A2, D3,
      B2, _, B2, Fs2, B2, _, Fs2, B2,
      G2, _, G2, D3, G2, _, B2, G2,
      A2, _, E3, A2, A2, B2, Cs3, E3,
    ],
    arp: [
      A4, D5, Fs5, D5, A4, D5, Fs5, A5,
      Fs4, B4, D5, B4, Fs4, B4, D5, Fs5,
      G4, B4, D5, B4, G4, B4, D5, G5,
      E4, A4, Cs5, A4, E4, A4, Cs5, E5,
    ],
    melody: [
      A4, _, D5, E5, Fs5, _, A5, _,
      Fs5, E5, D5, B4, D5, _, _, _,
      G5, _, Fs5, E5, D5, B4, G4, A4,
      E5, _, Cs5, A4, A4, _, _, _,
    ],
  },

  // 2. Hometown / PokéCenter / Cozy Village (G Major, ~108 BPM)
  pallet: {
    stepMs: 278,
    leadTimbre: 'flute',
    drumStyle: 'light',
    bassOctave: 0,
    padVol: 0.1,
    leadVol: 0.14,
    bassVol: 0.11,
    reverbSend: 0.34,
    chords: [
      [G3, B3, D4],
      [E3, G3, B3, D4],
      [C4, E4, G4],
      [D4, Fs4, A4],
    ],
    bass: [
      G2, _, D3, _, G2, _, B2, D3,
      E2, _, B2, _, E2, _, G2, B2,
      C3, _, G2, _, C3, _, E3, G3,
      D3, _, A2, _, D3, _, Fs3, A2,
    ],
    arp: [
      B4, D5, G5, D5, B4, D5, G5, _,
      G4, B4, E5, B4, G4, B4, E5, _,
      E4, G4, C5, G4, E4, G4, C5, _,
      Fs4, A4, D5, A4, Fs4, A4, D5, _,
    ],
    melody: [
      D5, B4, G4, A4, B4, _, D5, _,
      E5, D5, B4, G4, A4, _, _, _,
      C5, E5, G5, E5, D5, C5, B4, G4,
      A4, B4, A4, Fs4, G4, _, _, _,
    ],
  },

  // 3. Vibrant City / Dept. Store / Casino Hub (F Major, ~122 BPM)
  city: {
    stepMs: 245,
    leadTimbre: 'synth_lead',
    drumStyle: 'groove',
    bassOctave: 0,
    padVol: 0.09,
    leadVol: 0.14,
    bassVol: 0.15,
    reverbSend: 0.25,
    chords: [
      [F4, A4, C5],
      [D4, F4, A4, C5],
      [Bb3, D4, F4, A4],
      [C4, E4, G4, Bb4],
    ],
    bass: [
      F2, F3, _, F2, F3, _, C3, E3,
      D3, D3, _, A2, D3, _, F3, D3,
      Bb2, Bb2, _, F2, Bb2, _, D3, F3,
      C3, C3, _, G2, C3, D3, E3, G3,
    ],
    arp: [
      A4, _, C5, F5, _, C5, A4, _,
      F4, _, A4, D5, _, A4, F4, _,
      D4, _, F4, Bb4, _, F4, D4, _,
      E4, _, G4, C5, _, Bb4, G4, _,
    ],
    melody: [
      C5, A4, F4, A4, C5, D5, C5, _,
      A4, F4, D4, F4, A4, _, G4, _,
      Bb4, A4, G4, F4, D4, F4, Bb4, _,
      G4, A4, Bb4, C5, E5, C5, G4, _,
    ],
  },

  // 4. Open Adventure Routes & Meadows (C Major, ~132 BPM)
  nature: {
    stepMs: 226,
    leadTimbre: 'hero_brass',
    drumStyle: 'march',
    bassOctave: 0,
    padVol: 0.11,
    leadVol: 0.15,
    bassVol: 0.14,
    reverbSend: 0.28,
    chords: [
      [C4, E4, G4],
      [G3, B3, D4],
      [A3, C4, E4],
      [F3, A3, C4],
    ],
    bass: [
      C3, _, C3, G2, C3, _, G2, C3,
      G2, _, G2, D3, G2, _, D3, B2,
      A2, _, A2, E3, A2, _, E3, C3,
      F2, _, F2, C3, G2, _, D3, G2,
    ],
    arp: [
      E4, G4, C5, G4, E4, G4, C5, E5,
      D4, G4, B4, G4, D4, G4, B4, D5,
      C4, E4, A4, E4, C4, E4, A4, C5,
      A3, C4, F4, C4, B3, D4, G4, D4,
    ],
    melody: [
      G4, C5, E5, G5, _, E5, D5, C5,
      D5, B4, G4, _, D5, E5, D5, B4,
      C5, A4, E4, A4, C5, E5, D5, C5,
      A4, C5, F5, E5, D5, _, G5, _,
    ],
  },

  // 5. Forests & Woods (E Dorian / Minor, ~114 BPM)
  forest: {
    stepMs: 263,
    leadTimbre: 'marimba',
    drumStyle: 'light',
    bassOctave: 0,
    padVol: 0.1,
    leadVol: 0.15,
    bassVol: 0.12,
    reverbSend: 0.45,
    chords: [
      [E3, G3, B3, D4],
      [D3, Fs3, A3, Cs4],
      [C4, E4, G4, B4],
      [B3, D4, Fs4],
    ],
    bass: [
      E2, _, B2, _, E2, G2, B2, _,
      D2, _, A2, _, D2, Fs2, A2, _,
      C3, _, G2, _, C3, E3, G3, _,
      B2, _, Fs2, _, B2, D3, Fs3, _,
    ],
    arp: [
      E4, G4, B4, E5, B4, G4, E4, B4,
      D4, Fs4, A4, D5, A4, Fs4, D4, A4,
      C4, E4, G4, C5, G4, E4, C4, G4,
      B3, D4, Fs4, B4, Fs4, D4, B3, Fs4,
    ],
    melody: [
      B4, _, E5, Fs5, G5, _, Fs5, E5,
      D5, _, A4, B4, Cs5, _, D5, _,
      E5, _, G5, E5, D5, C5, B4, A4,
      B4, _, Fs4, _, B4, _, _, _,
    ],
  },

  // 6. Ocean, Beaches & Tropical Islands (F Major, ~126 BPM)
  ocean: {
    stepMs: 238,
    leadTimbre: 'steel_pan',
    drumStyle: 'tropical',
    bassOctave: 0,
    padVol: 0.1,
    leadVol: 0.15,
    bassVol: 0.14,
    reverbSend: 0.35,
    chords: [
      [F4, A4, C5],
      [C4, E4, G4],
      [D4, F4, A4],
      [Bb3, D4, F4],
    ],
    bass: [
      F2, _, _, C3, _, F2, C3, _,
      C3, _, _, G2, _, C3, G2, _,
      D3, _, _, A2, _, D3, A2, _,
      Bb2, _, _, F2, _, C3, G2, _,
    ],
    arp: [
      A4, C5, F5, C5, A4, C5, F5, _,
      G4, C5, E5, C5, G4, C5, E5, _,
      F4, A4, D5, A4, F4, A4, D5, _,
      D4, F4, Bb4, F4, E4, G4, C5, _,
    ],
    melody: [
      C5, _, F5, _, E5, D5, C5, _,
      G4, C5, E5, G5, _, E5, C5, _,
      A4, _, D5, _, C5, Bb4, A4, _,
      Bb4, C5, D5, F5, E5, _, C5, _,
    ],
  },

  // 7. Caverns, Victory Road, Snow & Towers (C Minor, ~120 BPM)
  mystic: {
    stepMs: 250,
    leadTimbre: 'crystal',
    drumStyle: 'light',
    bassOctave: 0,
    padVol: 0.12,
    leadVol: 0.14,
    bassVol: 0.14,
    reverbSend: 0.52,
    chords: [
      [C4, Eb4, G4],
      [Ab3, C4, Eb4, G4],
      [F3, Ab3, C4, Eb4],
      [G3, B3, D4, F4],
    ],
    bass: [
      C2, C3, G2, C3, C2, C3, Eb3, G2,
      Ab2, Ab2, Eb3, Ab2, Ab2, Eb3, C3, Ab2,
      F2, F2, C3, F2, F2, C3, Ab2, F2,
      G2, G2, D3, G2, G2, B2, D3, G2,
    ],
    arp: [
      G4, Eb4, C4, G4, Eb5, C5, G4, Eb4,
      Ab4, Eb4, C4, Ab4, Eb5, C5, Ab4, Eb4,
      F4, C4, Ab3, F4, C5, Ab4, F4, C4,
      G4, D4, B3, G4, F5, D5, B4, G4,
    ],
    melody: [
      G5, _, Eb5, _, C5, D5, Eb5, _,
      C5, _, Ab4, _, Eb5, _, D5, C5,
      F5, _, Eb5, D5, C5, _, Ab4, _,
      B4, D5, G5, F5, D5, _, _, _,
    ],
  },

  // 8. Wild & Trainer Battle Theme (E Minor, ~165 BPM 8th-step punch!)
  battle: {
    stepMs: 180,
    leadTimbre: 'battle_lead',
    drumStyle: 'rock',
    bassOctave: 0,
    padVol: 0.08,
    leadVol: 0.15,
    bassVol: 0.16,
    reverbSend: 0.18,
    chords: [
      [E3, G3, B3],
      [C4, E4, G4],
      [D4, Fs4, A4],
      [B3, Eb4, Fs4],
    ],
    bass: [
      E2, E2, E3, E2, E2, E3, D3, B2,
      C3, C3, C2, C3, C3, G2, A2, B2,
      D3, D3, A2, D3, D3, A2, C3, D3,
      B2, B2, Fs2, B2, B2, Cs3, Eb3, Fs3,
    ],
    arp: [
      E4, B4, G4, B4, E5, B4, G4, B4,
      C4, G4, E4, G4, C5, G4, E4, G4,
      D4, A4, Fs4, A4, D5, A4, Fs4, A4,
      B3, Fs4, Eb4, Fs4, B4, Fs4, Eb4, Fs4,
    ],
    melody: [
      E5, _, B4, E5, G5, Fs5, E5, D5,
      E5, _, C5, G4, C5, D5, E5, _,
      Fs5, _, D5, A4, D5, E5, Fs5, A5,
      Fs5, Eb5, B4, _, B4, Cs5, Eb5, Fs5,
    ],
  },

  // 9. Gym Leader, Champion, Raid Boss & PvP Arena (D Minor, ~182 BPM high-stakes!)
  boss: {
    stepMs: 162,
    leadTimbre: 'battle_lead',
    drumStyle: 'rock',
    bassOctave: 0,
    padVol: 0.1,
    leadVol: 0.16,
    bassVol: 0.17,
    reverbSend: 0.22,
    chords: [
      [D4, F4, A4],
      [Bb3, D4, F4],
      [C4, E4, G4],
      [A3, Cs4, E4, G4],
    ],
    bass: [
      D2, D3, D2, D3, D2, D3, F2, A2,
      Bb2, Bb2, F2, Bb2, Bb2, F2, G2, A2,
      C3, C3, G2, C3, C3, G2, A2, Bb2,
      A2, A2, E2, A2, A2, Bb2, Cs3, E3,
    ],
    arp: [
      D4, A4, F4, A4, D5, A4, F4, A4,
      Bb3, F4, D4, F4, Bb4, F4, D4, F4,
      C4, G4, E4, G4, C5, G4, E4, G4,
      A3, E4, Cs4, E4, A4, E4, Cs4, E4,
    ],
    melody: [
      D5, _, A4, D5, F5, E5, D5, C5,
      D5, _, Bb4, F4, Bb4, C5, D5, F5,
      E5, _, C5, G4, C5, D5, E5, G5,
      A5, G5, E5, Cs5, A4, Cs5, E5, A5,
    ],
  },
};

class SoundManager {
  private ctx: AudioContext | null = null;
  private masterComp: DynamicsCompressorNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicDryBus: GainNode | null = null;
  private musicWetBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Tight Web Audio look-ahead scheduler state
  private timerId: number | null = null;
  private nextStepTime = 0;
  private stepCount = 0;
  private currentScene: MusicScene = 'title';

  // Volume & Enable state
  private _enabled = true;
  private _musicEnabled = true;
  private _musicVolume = 0.65; // 0..1
  private _sfxVolume = 0.85; // 0..1
  private listeners: Set<() => void> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const savedMusic = window.localStorage.getItem('pkm_music_enabled_v1');
        if (savedMusic === 'false') this._musicEnabled = false;
        const savedSfx = window.localStorage.getItem('pkm_sfx_enabled_v1');
        if (savedSfx === 'false') this._enabled = false;

        const savedMVol = Number(window.localStorage.getItem('pkm_music_vol_v1'));
        if (Number.isFinite(savedMVol) && savedMVol >= 0 && savedMVol <= 1) {
          this._musicVolume = savedMVol;
        }
        const savedSVol = Number(window.localStorage.getItem('pkm_sfx_vol_v1'));
        if (Number.isFinite(savedSVol) && savedSVol >= 0 && savedSVol <= 1) {
          this._sfxVolume = savedSVol;
        }
      } catch {
        // ignore storage errors
      }

      const handleFirstGesture = () => {
        this.unlock();
      };
      window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
      window.addEventListener('keydown', handleFirstGesture, { passive: true });
      window.addEventListener('touchstart', handleFirstGesture, { passive: true });
    }
  }

  get enabled(): boolean {
    return this._enabled;
  }

  set enabled(val: boolean) {
    this._enabled = val;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('pkm_sfx_enabled_v1', String(val));
      }
    } catch {
      // ignore
    }
    this.syncOutputGains();
    this.notify();
  }

  get musicEnabled(): boolean {
    return this._musicEnabled;
  }

  get musicVolume(): number {
    return this._musicVolume;
  }

  get sfxVolume(): number {
    return this._sfxVolume;
  }

  setMusicEnabled(val: boolean) {
    this._musicEnabled = val;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('pkm_music_enabled_v1', String(val));
      }
    } catch {
      // ignore
    }
    if (val) {
      this.init();
      this.ensureMusicLoop();
    }
    this.syncOutputGains();
    this.notify();
  }

  setMusicVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.65));
    this._musicVolume = clamped;
    if (clamped > 0 && !this._musicEnabled) {
      this._musicEnabled = true;
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('pkm_music_enabled_v1', 'true');
        }
      } catch {}
    }
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('pkm_music_vol_v1', String(clamped));
      }
    } catch {}
    this.init();
    this.ensureMusicLoop();
    this.syncOutputGains();
    this.notify();
  }

  setSfxVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.85));
    this._sfxVolume = clamped;
    if (clamped > 0 && !this._enabled) {
      this._enabled = true;
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('pkm_sfx_enabled_v1', 'true');
        }
      } catch {}
    }
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('pkm_sfx_vol_v1', String(clamped));
      }
    } catch {}
    this.syncOutputGains();
    this.notify();
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  getScene(): MusicScene {
    return this.currentScene;
  }

  setScene(scene: MusicScene) {
    if (this.currentScene === scene) return;
    this.currentScene = scene;
    this.stepCount = 0;
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
    }
    this.notify();
  }

  unlock() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          this.ensureMusicLoop();
          this.syncOutputGains();
        })
        .catch(() => {});
    } else if (this.ctx.state === 'running') {
      this.ensureMusicLoop();
      this.syncOutputGains();
    }
  }

  private createImpulseResponse(ctx: AudioContext, seconds = 1.65, decay = 3.0): AudioBuffer {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const white = Math.random() * 2 - 1;
        prev = prev * 0.45 + white * 0.55;
        data[i] = prev * env;
      }
    }
    return impulse;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 1.2): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private effectiveMusicGain(): number {
    if (!this._musicEnabled || this._musicVolume <= 0) return 0;
    return Math.pow(this._musicVolume, 1.55) * 0.72;
  }

  private effectiveSfxGain(): number {
    if (!this._enabled || this._sfxVolume <= 0) return 0;
    return Math.pow(this._sfxVolume, 1.4) * 0.95;
  }

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 14;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.008;
      comp.release.value = 0.18;
      comp.connect(ctx.destination);
      this.masterComp = comp;

      const sfx = ctx.createGain();
      sfx.gain.value = this.effectiveSfxGain();
      sfx.connect(comp);
      this.sfxGain = sfx;

      const mMaster = ctx.createGain();
      mMaster.gain.value = this.effectiveMusicGain();
      mMaster.connect(comp);
      this.musicMasterGain = mMaster;

      const dry = ctx.createGain();
      dry.gain.value = 0.84;
      dry.connect(mMaster);
      this.musicDryBus = dry;

      // Clean concert hall reverb (no muddy delay wash)
      const reverb = ctx.createConvolver();
      reverb.buffer = this.createImpulseResponse(ctx, 1.55, 3.1);
      const revTone = ctx.createBiquadFilter();
      revTone.type = 'lowpass';
      revTone.frequency.value = 3600;
      const wet = ctx.createGain();
      wet.gain.value = 0.34;
      wet.connect(reverb);
      reverb.connect(revTone);
      revTone.connect(mMaster);
      this.musicWetBus = wet;

      this.noiseBuffer = this.createNoiseBuffer(ctx, 1.2);
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private syncOutputGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxGain) {
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(this.effectiveSfxGain(), now, 0.02);
    }
    if (this.musicMasterGain) {
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setTargetAtTime(this.effectiveMusicGain(), now, 0.04);
    }
  }

  private ensureMusicLoop() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (!this._musicEnabled || this._musicVolume <= 0) return;
    if (this.timerId === null) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
      this.timerId = window.setInterval(() => this.schedulerTick(), 30);
    }
  }

  private schedulerTick() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (!this._musicEnabled || this._musicVolume <= 0) return;

    const lookAheadSec = 0.14;
    // Prevent catch-up burst if tab was backgrounded
    if (this.nextStepTime < this.ctx.currentTime - 0.35) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextStepTime < this.ctx.currentTime + lookAheadSec) {
      const cfg = SCENE_TRACKS[this.currentScene];
      this.scheduleStep(this.nextStepTime, this.stepCount, cfg);
      this.nextStepTime += cfg.stepMs / 1000;
      this.stepCount = (this.stepCount + 1) % 32;
    }
  }

  private scheduleStep(time: number, step: number, cfg: SceneTrack) {
    const stepSec = cfg.stepMs / 1000;
    const barIdx = Math.floor(step / 8) % cfg.chords.length;
    const stepInBar = step % 8;

    // 1. Supportive harmonic string/pad chord at start of every bar
    if (stepInBar === 0) {
      this.scheduleBarStrings(time, cfg.chords[barIdx], stepSec * 8, cfg.padVol, cfg.reverbSend);
    }

    // 2. Crisp rhythmic bassline
    const bassMidi = cfg.bass[step % cfg.bass.length];
    if (bassMidi !== null) {
      this.scheduleBass(time, midiToFreq(bassMidi + cfg.bassOctave * 12), stepSec * 0.92, cfg.bassVol, cfg.drumStyle === 'rock');
    }

    // 3. Harmonic arpeggio / pluck accompaniment
    const arpMidi = cfg.arp[step % cfg.arp.length];
    if (arpMidi !== null) {
      this.scheduleArp(time, midiToFreq(arpMidi), stepSec * 0.85, cfg.leadVol * 0.42, cfg.reverbSend);
    }

    // 4. Expressive main melody hook (count how many steps it holds across nulls!)
    const melMidi = cfg.melody[step % cfg.melody.length];
    if (melMidi !== null) {
      let holdSteps = 1;
      for (let k = 1; k < 4; k++) {
        const nextVal = cfg.melody[(step + k) % cfg.melody.length];
        if (nextVal === null) holdSteps += 1;
        else break;
      }
      const dur = Math.min(stepSec * 3.2, stepSec * (holdSteps * 0.72 + 0.28));
      this.scheduleLead(time, midiToFreq(melMidi), dur, cfg.leadVol, cfg.leadTimbre, cfg.reverbSend);
    }

    // 5. Tight musical drum kit
    this.scheduleDrums(time, stepInBar, cfg.drumStyle);
  }

  private scheduleBarStrings(time: number, chordMidi: number[], durSec: number, vol: number, rev: number) {
    if (!this.ctx || !this.musicDryBus || !this.musicWetBus) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1650, time);

    const gain = this.ctx.createGain();
    const perVoice = vol / Math.max(2, chordMidi.length);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(perVoice, time + 0.08);
    gain.gain.setValueAtTime(perVoice * 0.8, time + durSec * 0.75);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.08);

    const wetSend = this.ctx.createGain();
    wetSend.gain.value = rev;

    filter.connect(gain);
    gain.connect(this.musicDryBus);
    gain.connect(wetSend);
    wetSend.connect(this.musicWetBus);

    chordMidi.forEach((m, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(m), time);
      osc.detune.setValueAtTime(i % 2 === 0 ? -4 : 4, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + durSec + 0.12);
    });
  }

  private scheduleBass(time: number, freq: number, durSec: number, vol: number, punchy: boolean) {
    if (!this.ctx || !this.musicDryBus) return;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = punchy ? 'sawtooth' : 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    sub.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(punchy ? 1200 : 750, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + durSec);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicDryBus);

    osc.start(time);
    sub.start(time);
    osc.stop(time + durSec + 0.03);
    sub.stop(time + durSec + 0.03);
  }

  private scheduleArp(time: number, freq: number, durSec: number, vol: number, rev: number) {
    if (!this.ctx || !this.musicDryBus || !this.musicWetBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const wetSend = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, time);
    filter.frequency.exponentialRampToValueAtTime(750, time + durSec);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec);

    wetSend.gain.value = rev * 0.7;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicDryBus);
    gain.connect(wetSend);
    wetSend.connect(this.musicWetBus);

    osc.start(time);
    osc.stop(time + durSec + 0.03);
  }

  private scheduleLead(
    time: number,
    freq: number,
    durSec: number,
    vol: number,
    timbre: LeadTimbre,
    rev: number
  ) {
    if (!this.ctx || !this.musicDryBus || !this.musicWetBus) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc2Gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const wetSend = this.ctx.createGain();

    filter.type = 'lowpass';

    if (timbre === 'hero_brass' || timbre === 'battle_lead') {
      osc1.type = 'sawtooth';
      osc2.type = timbre === 'battle_lead' ? 'square' : 'sawtooth';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time);
      osc2.detune.setValueAtTime(timbre === 'battle_lead' ? 7 : 5, time);
      osc2Gain.gain.setValueAtTime(0.45, time);

      filter.frequency.setValueAtTime(timbre === 'battle_lead' ? 3800 : 2800, time);
      filter.frequency.exponentialRampToValueAtTime(1250, time + durSec);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.014);
      gain.gain.setValueAtTime(vol * 0.78, time + durSec * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec);
    } else if (timbre === 'flute') {
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time);
      osc2Gain.gain.setValueAtTime(0.32, time);
      filter.frequency.setValueAtTime(2400, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.045);
      gain.gain.setValueAtTime(vol * 0.8, time + durSec * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.05);
    } else if (timbre === 'marimba' || timbre === 'steel_pan') {
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * (timbre === 'steel_pan' ? 2 : 4), time);
      osc2Gain.gain.setValueAtTime(0.32, time);
      osc2Gain.gain.exponentialRampToValueAtTime(0.01, time + 0.09);
      filter.frequency.setValueAtTime(3400, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 1.15, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.28, durSec * 0.95));
    } else if (timbre === 'crystal') {
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 2, time);
      osc2Gain.gain.setValueAtTime(0.28, time);
      osc2Gain.gain.exponentialRampToValueAtTime(0.02, time + durSec * 0.6);
      filter.frequency.setValueAtTime(3200, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.15);
    } else {
      // synth_lead
      osc1.type = 'square';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time);
      osc2.detune.setValueAtTime(-5, time);
      osc2Gain.gain.setValueAtTime(0.6, time);
      filter.frequency.setValueAtTime(2600, time);
      filter.frequency.exponentialRampToValueAtTime(1100, time + durSec);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 0.85, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec);
    }

    // Subtle expressive vibrato on sustained hero/flute/battle notes
    if (durSec >= 0.28 && (timbre === 'hero_brass' || timbre === 'flute' || timbre === 'battle_lead')) {
      const vib = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      vib.frequency.setValueAtTime(5.4, time);
      vibGain.gain.setValueAtTime(0, time);
      vibGain.gain.linearRampToValueAtTime(4.5, time + 0.14);
      vib.connect(vibGain);
      vibGain.connect(osc1.detune);
      vibGain.connect(osc2.detune);
      vib.start(time);
      vib.stop(time + durSec + 0.12);
    }

    wetSend.gain.value = rev;

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicDryBus);
    gain.connect(wetSend);
    wetSend.connect(this.musicWetBus);

    const stopAt = time + durSec + 0.2;
    osc1.start(time);
    osc2.start(time);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  private scheduleDrums(time: number, stepInBar: number, style: DrumStyle) {
    if (style === 'none') return;

    if (style === 'light') {
      if (stepInBar === 0 || stepInBar === 4) this.triggerKick(time, 0.12);
      if (stepInBar === 2 || stepInBar === 6) this.triggerHat(time, 0.022);
      return;
    }

    if (style === 'march') {
      if (stepInBar === 0 || stepInBar === 4) this.triggerKick(time, 0.18);
      if (stepInBar === 2 || stepInBar === 6) this.triggerSnare(time, 0.08);
      if (stepInBar === 7) this.triggerSnare(time, 0.045);
      this.triggerHat(time, stepInBar % 2 === 0 ? 0.032 : 0.018);
      return;
    }

    if (style === 'groove') {
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) this.triggerKick(time, 0.19);
      if (stepInBar === 2 || stepInBar === 6) this.triggerSnare(time, 0.09);
      this.triggerHat(time, stepInBar % 2 === 1 ? 0.038 : 0.02);
      return;
    }

    if (style === 'tropical') {
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) this.triggerKick(time, 0.15);
      if (stepInBar === 2 || stepInBar === 5) this.triggerSnare(time, 0.055);
      this.triggerHat(time, 0.03);
      return;
    }

    // 'rock' (Battle & Boss)
    if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) this.triggerKick(time, 0.24);
    if (stepInBar === 2 || stepInBar === 6) this.triggerSnare(time, 0.13);
    if (stepInBar === 7) this.triggerSnare(time, 0.075);
    this.triggerHat(time, stepInBar % 2 === 0 ? 0.042 : 0.026);
  }

  private triggerKick(time: number, vol: number) {
    if (!this.ctx || !this.musicDryBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.11);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(gain);
    gain.connect(this.musicDryBus);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  private triggerSnare(time: number, vol: number) {
    if (!this.ctx || !this.musicDryBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, time);
    bp.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.musicDryBus);
    src.start(time, 0, 0.13);

    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, time);
    body.frequency.exponentialRampToValueAtTime(115, time + 0.07);
    bGain.gain.setValueAtTime(vol * 0.7, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    body.connect(bGain);
    bGain.connect(this.musicDryBus);
    body.start(time);
    body.stop(time + 0.09);
  }

  private triggerHat(time: number, vol: number) {
    if (!this.ctx || !this.musicDryBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.042);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicDryBus);
    src.start(time, Math.random() * 0.4, 0.05);
  }

  private tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType = 'sine',
    vol = 0.12,
    delay = 0
  ) {
    if (!this._enabled || this._sfxVolume <= 0) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur);
    } catch {}
  }

  playClick() {
    this.tone(580, 820, 0.05, 'sine', 0.08);
  }

  playStep() {
    this.tone(140, 90, 0.04, 'triangle', 0.04);
  }

  playEncounter() {
    [280, 420, 320, 520, 680].forEach((f, i) => {
      this.tone(f, f * 1.1, 0.08, 'sawtooth', 0.09, i * 0.055);
    });
  }

  playHit() {
    this.tone(170, 45, 0.14, 'square', 0.16);
  }

  playSuperEffective() {
    [340, 510, 680, 980].forEach((f, i) => {
      this.tone(f, f * 1.05, 0.1, 'triangle', 0.14, i * 0.05);
    });
  }

  playZMove() {
    this.tone(120, 40, 0.45, 'sawtooth', 0.2);
    [440, 554, 659, 880, 1108].forEach((f, i) => {
      this.tone(f, f * 1.2, 0.25, 'triangle', 0.14, i * 0.06);
    });
  }

  playHeal() {
    [523.25, 523.25, 523.25, 659.25, 783.99].forEach((f, i) => {
      this.tone(f, f, 0.14, 'sine', 0.14, i * 0.12);
    });
  }

  playMineStrike(hitNum = 1) {
    const pitchMult = hitNum >= 2 ? 1.14 : 1;
    this.tone(185 * pitchMult, 72, 0.075, 'square', 0.085);
    this.tone(1320 * pitchMult, 580 * pitchMult, 0.09, 'triangle', 0.11, 0.01);
    this.tone(2180 * pitchMult, 960 * pitchMult, 0.11, 'sine', 0.065, 0.015);
  }

  playMine() {
    this.tone(900, 320, 0.08, 'square', 0.12);
    this.tone(1200, 1600, 0.12, 'triangle', 0.1, 0.09);
  }

  playBadge() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, f, 0.22, 'triangle', 0.16, i * 0.1);
    });
  }

  playEvolutionStart() {
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach((f, i) => {
      this.tone(f, f, 0.16, 'triangle', 0.15, i * 0.09);
    });
    this.tone(1318.51, 1318.51, 0.4, 'sine', 0.14, 0.58);
  }

  playCatchSuccess() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f, 0.18, 'sine', 0.16, i * 0.1);
    });
  }

  playShiny() {
    [880, 1108.73, 1318.51, 1760].forEach((f, i) => {
      this.tone(f, f, 0.2, 'sine', 0.16, i * 0.07);
    });
  }

  playCast() {
    this.tone(240, 560, 0.14, 'sine', 0.08);
    this.tone(360, 180, 0.09, 'triangle', 0.09, 0.28);
  }

  playNibble() {
    this.tone(420, 290, 0.06, 'sine', 0.07);
  }

  playBite() {
    this.tone(784, 1046.5, 0.08, 'square', 0.12);
    this.tone(1174.66, 1567.98, 0.16, 'triangle', 0.15, 0.06);
  }

  playBallThrow() {
    this.tone(320, 640, 0.25, 'sine', 0.1);
  }

  playBallWobble() {
    this.tone(220, 180, 0.08, 'triangle', 0.12);
  }
}

export const sound = new SoundManager();
