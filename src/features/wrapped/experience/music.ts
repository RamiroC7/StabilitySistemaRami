/**
 * Música del Wrapped: pista épica cinematográfica ORIGINAL generada en vivo con
 * Web Audio (sin archivos de audio: 0 kB extra de descarga, sin licencias).
 * Vive en el chunk diferido del Wrapped.
 *
 * Arreglo a 90 BPM, 32 compases (~85 s, lo que dura el recorrido):
 *   0-3  intro: cuerdas graves y un tambor suelto
 *   4-7  entran los tambores suaves y los bronces
 *   8-15 completo
 *   16-19 respiro (cuerdas y pulso) con platillo que crece
 *   20-27 pico: cuerdas en octava, melodía de bronces, redobles
 *   28-31 cierre con golpes grandes → vuelve al compás 8 si sigue abierto
 *
 * El navegador solo deja sonar audio después de un toque: `start()` se llama
 * desde el gesto. Si se llama sin gesto (iPhone) y queda bloqueado, arranca
 * solo con el próximo toque.
 */

const BPM = 90;
const SX = 60 / BPM / 4; // una semicorchea (s)
const BARS = 32;
const LOOP_FROM_BAR = 8;
const LOOKAHEAD_S = 0.15;
const TICK_MS = 25;
const MUSIC_VOL = 0.75;
const SFX_VOL = 0.55;

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// Dm – Bb – F – C (una vuelta cada 4 compases)
const CHORDS = [
  [62, 65, 69],
  [58, 62, 65],
  [65, 69, 72],
  [60, 64, 67],
];
const LOW = [38, 34, 41, 36];
// Melodía de bronces para el pico (un compás por acorde: [semicorchea, nota, duración en semicorcheas])
const MELODY: [number, number, number][][] = [
  [[0, 74, 6], [6, 72, 2], [8, 69, 8]],
  [[0, 70, 6], [6, 69, 2], [8, 65, 8]],
  [[0, 72, 4], [4, 74, 4], [8, 77, 8]],
  [[0, 76, 6], [6, 74, 2], [8, 72, 8]],
];

type Ctx = AudioContext;

/**
 * iPhone: el audio de Web Audio respeta el botón de silencio. Para que suene
 * como contenido (igual que un video):
 *  - iOS 17+ (Safari): Audio Session API → `navigator.audioSession.type = "playback"`.
 *  - iOS anteriores: un <audio> mudo en loop (los elementos multimedia usan la
 *    categoría "reproducción", y Web Audio pasa a esa categoría con él).
 * Se pide al arrancar o reactivar el sonido (dentro del toque) y se suelta al
 * silenciar o cerrar.
 */
type AudioSessionNav = Navigator & { audioSession?: { type: string } };
let keepAlive: HTMLAudioElement | null = null;
let silentUrl: string | null = null;

export function isIOS(nav: Navigator = navigator): boolean {
  return /iP(hone|ad|od)/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
}

/** WAV mudo de 0,25 s (8 kHz, 16 bits), generado una vez. */
function silentWav(): string {
  if (silentUrl) return silentUrl;
  const samples = 2000;
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((ch, k) => v.setUint8(o + k, ch.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + samples * 2, true);
  w(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 16000, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, samples * 2, true);
  silentUrl = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  return silentUrl;
}

export function claimPlaybackSession(nav: AudioSessionNav = navigator) {
  if (nav.audioSession) {
    try {
      nav.audioSession.type = "playback";
    } catch {
      // navegador que no lo permite: sigue como antes
    }
    return;
  }
  if (!isIOS(nav)) return;
  try {
    if (!keepAlive) {
      keepAlive = new Audio(silentWav());
      keepAlive.loop = true;
      keepAlive.setAttribute("playsinline", "");
    }
    void keepAlive.play().catch(() => undefined);
  } catch {
    // sin <audio>: sigue como antes
  }
}

export function releasePlaybackSession(nav: AudioSessionNav = navigator) {
  if (nav.audioSession) {
    try {
      nav.audioSession.type = "auto";
    } catch {
      // nada
    }
  }
  keepAlive?.pause();
}

export class WrappedMusic {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfx: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer = 0;
  private step = 0;
  private nextT = 0;
  private wantPlay = false;
  private paused = false;
  private muted = false;
  private disposed = false;
  private unlockArmed = false;

  constructor(muted = false) {
    this.muted = muted;
  }

  get started() {
    return this.wantPlay;
  }

  /** Arranca la música (idempotente). Llamar desde un toque o tecla. */
  start() {
    if (this.disposed || this.wantPlay) return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.wantPlay = true;
    const ctx = new AC();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(comp);
    this.music = ctx.createGain();
    this.music.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.music.gain.exponentialRampToValueAtTime(MUSIC_VOL, ctx.currentTime + 1.2);
    this.music.connect(this.master);
    this.sfx = ctx.createGain();
    this.sfx.gain.value = SFX_VOL;
    this.sfx.connect(this.master);
    if (!this.muted) claimPlaybackSession();
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.step = 0;
    this.nextT = ctx.currentTime + 0.1;
    void ctx.resume().catch(() => undefined);
    this.armUnlock();
    if (!this.paused) this.runScheduler();
  }

  /** iPhone: si el contexto quedó bloqueado, se destraba con el próximo toque. */
  private armUnlock() {
    if (this.unlockArmed || !this.ctx || this.ctx.state === "running") return;
    this.unlockArmed = true;
    const unlock = () => {
      if (this.ctx && !this.paused && !this.disposed) void this.ctx.resume().catch(() => undefined);
      if (!this.ctx || this.ctx.state === "running" || this.disposed) {
        window.removeEventListener("pointerdown", unlock, true);
        window.removeEventListener("keydown", unlock, true);
        this.unlockArmed = false;
      }
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
  }

  /** Pausa (dedo apoyado, compartir, app en segundo plano) sin perder el lugar. */
  setPaused(p: boolean) {
    if (this.paused === p) return;
    this.paused = p;
    if (!this.ctx || this.disposed) return;
    if (p) {
      this.stopScheduler();
      void this.ctx.suspend().catch(() => undefined);
    } else {
      void this.ctx.resume().catch(() => undefined);
      if (!this.muted) claimPlaybackSession();
      this.nextT = Math.max(this.nextT, this.ctx.currentTime + 0.05);
      this.runScheduler();
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx && !this.disposed) {
      if (m) releasePlaybackSession();
      else claimPlaybackSession();
    }
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(m ? 0 : 1, t, 0.08);
  }

  /** Baja de a poco (al llegar al final). */
  fadeOut(seconds = 4) {
    if (!this.ctx || !this.music) return;
    const t = this.ctx.currentTime;
    this.music.gain.cancelScheduledValues(t);
    this.music.gain.setValueAtTime(Math.max(0.0001, this.music.gain.value), t);
    this.music.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    window.setTimeout(() => this.stopScheduler(), seconds * 1000 + 200);
  }

  /** Cierra: fundido corto y libera el audio. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopScheduler();
    if (this.ctx) releasePlaybackSession();
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(0, t, 0.12);
    window.setTimeout(() => void ctx.close().catch(() => undefined), 600);
  }

  /** Transición entre slides. */
  whoosh() {
    const ctx = this.ready();
    if (!ctx || !this.noise || !this.sfx) return;
    const t = ctx.currentTime + 0.01;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(4500, t + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(t, Math.random());
    s.stop(t + 0.55);
  }

  /** Golpe cuando cae un número grande (suave: grave redondo, poco ruido). */
  hit(delayS = 0) {
    const ctx = this.ready();
    if (!ctx || !this.sfx) return;
    const t = ctx.currentTime + 0.01 + delayS;
    this.kick(t, 0.45, 40, this.sfx);
    this.noiseHit(t, "lowpass", 1100, 0.6, 0.1, 0.18, this.sfx);
    this.sub(t, midi(26), 0.7, 0.18, this.sfx);
  }

  // ---------------------------------------------------------------- interno

  private ready(): Ctx | null {
    if (!this.ctx || this.disposed || this.paused || this.muted || this.ctx.state !== "running") return null;
    return this.ctx;
  }

  private runScheduler() {
    if (this.timer || !this.ctx) return;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
  }

  private stopScheduler() {
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  private tick() {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    // Si el contexto todavía está bloqueado, no se acumulan notas atrasadas.
    if (ctx.state !== "running") {
      this.nextT = ctx.currentTime + 0.05;
      return;
    }
    while (this.nextT < ctx.currentTime + LOOKAHEAD_S) {
      this.playStep(this.step, this.nextT);
      this.step++;
      if (this.step >= BARS * 16) this.step = LOOP_FROM_BAR * 16;
      this.nextT += SX;
    }
  }

  private playStep(s: number, t: number) {
    const bar = Math.floor(s / 16);
    const i = s % 16;
    const c = bar % 4;
    const out = this.music!;
    const intro = bar < 4;
    const build = bar >= 4 && bar < 8;
    const breath = bar >= 16 && bar < 20;
    const peak = bar >= 20 && bar < 28;
    const outro = bar >= 28;

    // Cuerdas (pad) al comienzo de cada compás.
    if (i === 0) {
      const v = intro ? 0.016 : breath ? 0.018 : 0.024;
      this.pad(t, CHORDS[c], SX * 16, intro || breath ? 1400 : 1700, v, intro ? 1.2 : 0.5, out);
      this.pad(t, [LOW[c]], SX * 16, 500, intro ? 0.03 : 0.04, 0.3, out);
      if (peak) this.pad(t, CHORDS[c].map((n) => n + 12), SX * 16, 2400, 0.012, 0.4, out);
    }

    // Tambores.
    if (intro) {
      if (i === 0 && bar % 2 === 0) this.taiko(t, 0.55, out);
    } else if (build) {
      if ([0, 8].includes(i)) this.taiko(t, i === 0 ? 0.65 : 0.45, out);
      if (bar === 7 && i >= 12) this.taiko(t, 0.4 + (i - 12) * 0.08, out);
    } else if (breath) {
      if (i % 4 === 0) this.taiko(t, 0.22, out);
    } else {
      const fill = (peak && c === 3) || outro;
      const pattern = fill ? [0, 3, 6, 8, 10, 12, 13, 14, 15] : [0, 3, 6, 8, 11];
      if (pattern.includes(i)) this.taiko(t, i % 8 === 0 ? 0.95 : 0.55, out);
    }

    // Bronces graves en 1 y 3.
    if (!intro && !breath && (i === 0 || i === 8)) {
      this.tone(t, midi(LOW[c] + 12), SX * 7, "sawtooth", peak || outro ? 0.07 : 0.055, 900, 0.08, out);
    }

    // Melodía del pico.
    if (peak) {
      for (const [at, note, len] of MELODY[c]) {
        if (at === i) this.tone(t, midi(note), SX * len, "sawtooth", 0.035, 2200, 0.06, out);
      }
    }

    // Platillo que crece antes del pico y antes del cierre.
    if ((bar === 19 || bar === 27) && i === 0) this.noiseHit(t, "highpass", 3000, 0.5, 0.06, SX * 16, out, true);
  }

  private pad(t: number, notes: number[], dur: number, cut: number, v: number, attack: number, dest: AudioNode) {
    const ctx = this.ctx!;
    for (const m of notes) {
      for (const dt of [-6, 6]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const f = ctx.createBiquadFilter();
        o.type = "sawtooth";
        o.frequency.value = midi(m);
        o.detune.value = dt;
        f.type = "lowpass";
        f.frequency.value = cut;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v, t + attack);
        g.gain.setValueAtTime(v, t + dur - 0.15);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(f).connect(g).connect(dest);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  }

  private tone(t: number, freq: number, dur: number, type: OscillatorType, v: number, cut: number, attack: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = type;
    o.frequency.value = freq;
    f.type = "lowpass";
    f.frequency.value = cut;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private taiko(t: number, v: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.25);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.8);
    this.noiseHit(t, "lowpass", 900, 0.5, v * 0.35, 0.12, dest);
  }

  private kick(t: number, v: number, lo: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(lo, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.5);
  }

  private sub(t: number, freq: number, dur: number, v: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(freq * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, q: number, v: number, dur: number, dest: AudioNode, swell = false) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    if (swell) {
      g.gain.exponentialRampToValueAtTime(v, t + dur * 0.95);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else {
      g.gain.exponentialRampToValueAtTime(v, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    s.connect(f).connect(g).connect(dest);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }
}

/** Preferencia de silencio, recordada en el dispositivo. */
const MUTE_KEY = "stability-wrapped-muted";
export function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}
export function saveMuted(m: boolean) {
  try {
    if (m) localStorage.setItem(MUTE_KEY, "1");
    else localStorage.removeItem(MUTE_KEY);
  } catch {
    // sin localStorage: vale solo para esta vez
  }
}

/** Slides donde cae un número grande: suena el golpe. */
export const HIT_SLIDES = new Set([2, 3, 5, 8, 9]);
