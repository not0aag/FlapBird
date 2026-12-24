import { planAksharaAudio } from "../lang/audio";
import type { Settings } from "../progress/save";
import type { Biome } from "../render/biomes";

type Bus = "music" | "sfx" | "voice";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buses: Record<Bus, GainNode> | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private voiceQueue: Promise<void> = Promise.resolve();
  private musicTimer: number | null = null;
  private musicStep = 0;
  private intensity = 0.3;
  private biome: Biome | null = null;
  private settings: Settings;
  unlocked = false;

  constructor(settings: Settings) {
    this.settings = settings;
  }

  applySettings(settings: Settings): void {
    this.settings = settings;
    if (!this.buses || !this.master) return;
    this.master.gain.value = settings.muted ? 0 : 1;
    this.buses.music.gain.value = settings.musicVolume;
    this.buses.sfx.gain.value = settings.sfxVolume;
    this.buses.voice.gain.value = settings.voiceVolume;
  }

  async unlock(): Promise<void> {
    if (!this.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.buses = {
        music: this.ctx.createGain(),
        sfx: this.ctx.createGain(),
        voice: this.ctx.createGain(),
      };
      this.buses.music.connect(this.master);
      this.buses.sfx.connect(this.master);
      this.buses.voice.connect(this.master);
      this.applySettings(this.settings);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.unlocked = true;
  }

  setIntensity(value: number): void {
    this.intensity = Math.max(0.15, Math.min(1, value));
  }

  startMusic(biome: Biome): void {
    this.biome = biome;
    if (this.musicTimer !== null) return;
    this.scheduleMusic();
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  flap(): void {
    this.noiseBurst(0.08, 900, 0.18);
    this.tone(420, 0.07, "sfx", "triangle", 0.08);
  }

  correct(): void {
    this.tone(660, 0.09, "sfx", "sine", 0.12);
    this.tone(880, 0.12, "sfx", "sine", 0.1, 0.06);
  }

  wrong(): void {
    this.tone(180, 0.16, "sfx", "sawtooth", 0.1);
    this.tone(140, 0.18, "sfx", "square", 0.06, 0.05);
  }

  coin(): void {
    this.tone(980, 0.06, "sfx", "square", 0.07);
    this.tone(1320, 0.08, "sfx", "square", 0.06, 0.05);
  }

  power(): void {
    this.tone(520, 0.1, "sfx", "triangle", 0.1);
    this.tone(780, 0.14, "sfx", "triangle", 0.1, 0.08);
    this.tone(1040, 0.16, "sfx", "sine", 0.08, 0.16);
  }

  crash(): void {
    this.noiseBurst(0.28, 240, 0.28);
    this.tone(90, 0.3, "sfx", "sawtooth", 0.16);
  }

  word(): void {
    this.tone(523, 0.12, "sfx", "sine", 0.1);
    this.tone(659, 0.12, "sfx", "sine", 0.1, 0.1);
    this.tone(784, 0.18, "sfx", "sine", 0.12, 0.2);
  }

  async playAkshara(akshara: string): Promise<void> {
    const plan = planAksharaAudio(akshara);
    this.voiceQueue = this.voiceQueue.then(async () => {
      this.duck(true);
      for (const clip of plan.clips) {
        await this.playClip(clip);
      }
      this.duck(false);
    });
    await this.voiceQueue;
  }

  async playUrl(url: string): Promise<void> {
    this.voiceQueue = this.voiceQueue.then(async () => {
      this.duck(true);
      await this.playClip(url);
      this.duck(false);
    });
    await this.voiceQueue;
  }

  async preload(urls: string[]): Promise<void> {
    await this.unlock();
    await Promise.all(urls.map((url) => this.load(url).catch(() => undefined)));
  }

  private duck(on: boolean): void {
    if (!this.buses) return;
    this.buses.music.gain.value = on ? this.settings.musicVolume * 0.28 : this.settings.musicVolume;
  }

  private scheduleMusic(): void {
    if (!this.ctx || !this.buses || !this.biome) {
      this.musicTimer = window.setTimeout(() => this.scheduleMusic(), 400);
      return;
    }
    const scale = this.biome.scale;
    const root = scale[this.musicStep % scale.length] ?? 261;
    this.drone(root / 2);
    if (this.intensity > 0.35) this.tabla(this.musicStep % 4 === 0);
    if (this.intensity > 0.55) this.tone(root, 0.18, "music", "triangle", 0.05);
    if (this.intensity > 0.75 && this.musicStep % 2 === 0) {
      this.tone(root * 1.5, 0.12, "music", "sine", 0.04);
    }
    this.musicStep += 1;
    const tempo = 420 - this.intensity * 140;
    this.musicTimer = window.setTimeout(() => this.scheduleMusic(), tempo);
  }

  private drone(freq: number): void {
    if (!this.ctx || !this.buses) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(this.buses.music);
    const now = this.ctx.currentTime;
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  private tabla(accent: boolean): void {
    this.noiseBurst(accent ? 0.08 : 0.04, accent ? 180 : 320, accent ? 0.12 : 0.06, "music");
  }

  private tone(
    freq: number,
    dur: number,
    bus: Bus,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (!this.ctx || !this.buses || this.settings.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(this.buses[bus]);
    const now = this.ctx.currentTime + delay;
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noiseBurst(dur: number, cutoff: number, volume: number, bus: Bus = "sfx"): void {
    if (!this.ctx || !this.buses || this.settings.muted) return;
    const buffer = this.ctx.createBuffer(
      1,
      Math.floor(this.ctx.sampleRate * dur),
      this.ctx.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.buses[bus]);
    src.start();
  }

  private async load(url: string): Promise<AudioBuffer> {
    const cached = this.buffers.get(url);
    if (cached) return cached;
    if (!this.ctx) await this.unlock();
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Audio missing: ${url}`);
    const raw = await response.arrayBuffer();
    const decoded = await this.ctx!.decodeAudioData(raw.slice(0));
    this.buffers.set(url, decoded);
    return decoded;
  }

  private async playClip(url: string): Promise<void> {
    if (!this.ctx || !this.buses) return;
    try {
      const buffer = await this.load(url);
      await new Promise<void>((resolve) => {
        const src = this.ctx!.createBufferSource();
        src.buffer = buffer;
        src.connect(this.buses!.voice);
        src.onended = () => resolve();
        src.start();
      });
    } catch {
      // Missing recordings stay silent; the HUD still shows transliteration.
    }
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
