import { SeededRng } from "../core/rng";
import { pickDistractors } from "../lang/distractors";
import type { VocabEntry } from "../lang/vocabulary";
import type { GameMode } from "../progress/save";
import { biomeForProgress, type Biome } from "../render/biomes";
import { circleHitsAabb, circleHitsCircle, gapDistance } from "./collision";
import {
  DEFAULT_PHYSICS,
  createBird,
  flapBird,
  stepBird,
  type BirdBody,
  type PhysicsConfig,
} from "./physics";
import {
  applyCorrectLetter,
  applyGatePass,
  applyWordComplete,
  applyWrongLetter,
  createScoreState,
  type ScoreState,
} from "./scoring";

export type PlayPhase = "ready" | "playing" | "paused" | "celebrating" | "dead";
export type PowerKind = "shield" | "slowmo" | "magnet" | "hint" | "double";

export interface LetterOrb {
  akshara: string;
  x: number;
  y: number;
  r: number;
  correct: boolean;
  collected: boolean;
  pulse: number;
}

export interface Gate {
  x: number;
  width: number;
  gapTop: number;
  gapBottom: number;
  letters: LetterOrb[];
  passed: boolean;
  resolved: boolean;
  flash: number;
}

export interface PowerOrb {
  kind: PowerKind;
  x: number;
  y: number;
  r: number;
  taken: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: "spark" | "trail" | "weather" | "text";
  text?: string;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

export interface ActivePower {
  kind: PowerKind;
  remaining: number;
}

export interface GameEvent {
  type:
    "flap" | "correct" | "wrong" | "crash" | "word" | "power" | "coin" | "close" | "hint" | "gate";
  akshara?: string;
  word?: VocabEntry;
  power?: PowerKind;
}

export interface EngineOptions {
  width: number;
  height: number;
  mode: GameMode;
  words: VocabEntry[];
  seed: number;
  reducedMotion?: boolean;
}

export class GameEngine {
  width: number;
  height: number;
  mode: GameMode;
  words: VocabEntry[];
  rng: SeededRng;
  reducedMotion: boolean;
  bird: BirdBody;
  gates: Gate[] = [];
  powers: PowerOrb[] = [];
  particles: Particle[] = [];
  floats: FloatText[] = [];
  score: ScoreState = createScoreState();
  phase: PlayPhase = "ready";
  wordIndex = 0;
  currentWord: VocabEntry;
  aksharaIndex = 0;
  collected: string[] = [];
  wordMistakes = 0;
  lives: number;
  scroll = 0;
  speed: number;
  spawnX: number;
  time = 0;
  shake = 0;
  hitStop = 0;
  celebrateTimer = 0;
  flashCorrect: string | null = null;
  flashTimer = 0;
  active: ActivePower[] = [];
  events: GameEvent[] = [];
  groundY: number;
  ceilingY = 0;
  physics: PhysicsConfig;
  queue: VocabEntry[];
  perfectRunWords = 0;

  constructor(options: EngineOptions) {
    this.width = options.width;
    this.height = options.height;
    this.mode = options.mode;
    this.words = options.words;
    this.rng = new SeededRng(options.seed);
    this.reducedMotion = options.reducedMotion ?? false;
    this.groundY = options.height - 78;
    this.ceilingY = 96;
    this.physics = {
      ...DEFAULT_PHYSICS,
      width: options.width,
      height: options.height,
      groundY: this.groundY,
      ceilingY: this.ceilingY,
    };
    this.bird = createBird(options.width * 0.28, options.height * 0.45);
    this.speed = options.mode === "learning" ? 150 : 190;
    this.lives = options.mode === "learning" ? 99 : 3;
    this.queue = this.rng.shuffle(options.words);
    this.currentWord = this.queue[0] as VocabEntry;
    this.spawnX = options.width + 80;
    this.seedWeather();
  }

  get biome(): Biome {
    return biomeForProgress(this.score.gatesPassed);
  }

  get nextAkshara(): string {
    return this.currentWord.aksharas[this.aksharaIndex] ?? "";
  }

  get timeScale(): number {
    return this.hasPower("slowmo") ? 0.48 : 1;
  }

  hasPower(kind: PowerKind): boolean {
    return this.active.some((item) => item.kind === kind && item.remaining > 0);
  }

  flap(): void {
    if (this.phase === "ready") {
      this.phase = "playing";
      this.spawnGate();
    }
    if (this.phase !== "playing") return;
    flapBird(this.bird);
    this.events.push({ type: "flap" });
    this.burst(this.bird.x - 8, this.bird.y + 8, "#fff6d8", 6, "trail");
  }

  pause(): void {
    if (this.phase === "playing") this.phase = "paused";
    else if (this.phase === "paused") this.phase = "playing";
  }

  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  update(dt: number): void {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 8);
    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      this.stepParticles(dt);
      return;
    }

    if (this.phase === "ready") {
      stepBird(this.bird, dt, this.physics, true);
      this.bird.y = this.height * 0.45 + Math.sin(this.time * 3) * 8;
      this.stepParticles(dt);
      this.stepWeather(dt);
      return;
    }

    if (this.phase === "celebrating") {
      this.celebrateTimer -= dt;
      this.stepParticles(dt);
      if (this.celebrateTimer <= 0) {
        this.advanceWord();
        this.phase = "playing";
      }
      return;
    }

    if (this.phase !== "playing") {
      this.stepParticles(dt);
      return;
    }

    const scaled = dt * this.timeScale;
    this.tickPowers(scaled);
    stepBird(this.bird, scaled, this.physics, false);
    this.scroll += this.speed * scaled;
    this.speed = Math.min(this.mode === "learning" ? 230 : 310, this.speed + scaled * 1.6);

    for (const gate of this.gates) {
      gate.x -= this.speed * scaled;
      gate.flash = Math.max(0, gate.flash - scaled);
      for (const letter of gate.letters) {
        letter.x = gate.x + gate.width / 2;
        letter.pulse += scaled * 4;
        if (this.hasPower("magnet") && letter.correct && !letter.collected) {
          letter.y += (this.bird.y - letter.y) * Math.min(1, scaled * 3);
        }
      }
    }
    for (const power of this.powers) power.x -= this.speed * scaled;

    this.collide();
    this.gates = this.gates.filter((gate) => gate.x + gate.width > -40);
    this.powers = this.powers.filter((power) => power.x > -40 && !power.taken);

    const last = this.gates[this.gates.length - 1];
    if (!last || last.x < this.width - this.gateSpacing()) {
      this.spawnGate();
    }

    if (this.bird.y - this.bird.radius <= this.ceilingY) {
      if (this.mode === "learning") {
        this.bird.y = this.ceilingY + this.bird.radius;
        this.bird.vy = Math.abs(this.bird.vy) * 0.25;
      } else {
        this.crash();
      }
    } else if (this.bird.y + this.bird.radius >= this.groundY) {
      this.crash();
    }

    this.stepParticles(scaled);
    this.stepWeather(dt);
    this.floats = this.floats.filter((item) => {
      item.life -= dt;
      item.y -= 28 * dt;
      return item.life > 0;
    });
  }

  private gateSpacing(): number {
    return this.mode === "learning" ? 280 : 250;
  }

  private gapSize(): number {
    const base = this.mode === "learning" ? 210 : 176;
    return Math.max(this.mode === "learning" ? 168 : 138, base - this.score.wordsCompleted * 3);
  }

  private spawnGate(): void {
    const gap = this.gapSize();
    const margin = 112;
    const gapTop = this.rng.float(margin, this.groundY - margin - gap);
    const gapBottom = gapTop + gap;
    const target = this.nextAkshara;
    const distractorCount = this.mode === "learning" ? 1 : this.score.wordsCompleted > 4 ? 2 : 1;
    const pool = this.currentWord.aksharas;
    const distractors = pickDistractors(target, distractorCount, this.rng, pool);
    const labels = this.rng.shuffle([target, ...distractors]);
    const letters: LetterOrb[] = labels.map((akshara, i) => {
      const slot = (i + 1) / (labels.length + 1);
      return {
        akshara,
        x: this.spawnX + 36,
        y: gapTop + gap * slot,
        r: 22,
        correct: akshara === target,
        collected: false,
        pulse: this.rng.float(0, Math.PI * 2),
      };
    });
    this.gates.push({
      x: this.spawnX,
      width: 72,
      gapTop,
      gapBottom,
      letters,
      passed: false,
      resolved: false,
      flash: 0,
    });
    if (this.rng.chance(this.mode === "learning" ? 0.28 : 0.18)) {
      const kinds: PowerKind[] = ["shield", "slowmo", "magnet", "hint", "double"];
      this.powers.push({
        kind: this.rng.pick(kinds),
        x: this.spawnX + 150,
        y: this.rng.float(90, this.groundY - 90),
        r: 16,
        taken: false,
      });
    }
  }

  private collide(): void {
    const body = { x: this.bird.x, y: this.bird.y, r: this.bird.radius };

    for (const power of this.powers) {
      if (!power.taken && circleHitsCircle(body, power)) {
        power.taken = true;
        this.activate(power.kind);
      }
    }

    for (const gate of this.gates) {
      const topPipe = { x: gate.x, y: 0, w: gate.width, h: gate.gapTop };
      const botPipe = {
        x: gate.x,
        y: gate.gapBottom,
        w: gate.width,
        h: this.groundY - gate.gapBottom,
      };
      if (circleHitsAabb(body, topPipe) || circleHitsAabb(body, botPipe)) {
        this.crash();
        return;
      }

      for (const letter of gate.letters) {
        if (letter.collected) continue;
        if (circleHitsCircle(body, letter)) {
          letter.collected = true;
          gate.resolved = true;
          if (letter.correct) this.collectCorrect(letter);
          else this.collectWrong(letter);
        }
      }

      if (!gate.passed && gate.x + gate.width < this.bird.x - this.bird.radius) {
        gate.passed = true;
        const close = gapDistance(this.bird.y, this.bird.radius, gate.gapTop, gate.gapBottom) < 14;
        this.score = applyGatePass(this.score, close);
        this.events.push({ type: close ? "close" : "gate" });
        if (close) this.addFloat(this.bird.x, this.bird.y - 24, "Close!", "#ffe08a");
        if (!gate.resolved) {
          this.collectWrong({
            akshara: "",
            x: gate.x,
            y: this.bird.y,
            r: 0,
            correct: false,
            collected: true,
            pulse: 0,
          });
        }
      }
    }
  }

  private collectCorrect(letter: LetterOrb): void {
    this.score = applyCorrectLetter(this.score, this.hasPower("double"));
    this.collected.push(letter.akshara);
    this.aksharaIndex += 1;
    this.events.push({ type: "correct", akshara: letter.akshara });
    this.burst(letter.x, letter.y, "#7dffb3", 14, "spark");
    this.addFloat(letter.x, letter.y - 10, `+${10 * this.score.multiplier}`, "#d8ffe8");
    if (this.aksharaIndex >= this.currentWord.aksharas.length) {
      this.completeWord();
    }
  }

  private collectWrong(letter: LetterOrb): void {
    this.wordMistakes += 1;
    this.score = applyWrongLetter(this.score);
    this.flashCorrect = this.nextAkshara;
    this.flashTimer = 1.4;
    this.events.push({ type: "wrong", akshara: letter.akshara });
    this.burst(letter.x || this.bird.x, letter.y || this.bird.y, "#ff8a8a", 10, "spark");
    this.addFloat(this.bird.x, this.bird.y - 28, this.nextAkshara || "miss", "#ffd0d0");
    if (this.mode !== "learning") {
      this.lives -= 1;
      if (this.lives <= 0) this.die();
    }
    if (!this.reducedMotion) this.shake = 0.45;
  }

  private completeWord(): void {
    const perfect = this.wordMistakes === 0;
    this.score = applyWordComplete(this.score, perfect, this.hasPower("double"));
    this.events.push({ type: "word", word: this.currentWord });
    this.phase = "celebrating";
    this.gates = [];
    this.powers = [];
    this.celebrateTimer = this.mode === "learning" ? 2.4 : 1.8;
    this.hitStop = this.reducedMotion ? 0 : 0.08;
    this.burst(this.bird.x, this.bird.y, "#ffe08a", 22, "spark");
    if (this.mode === "review" && this.score.wordsCompleted >= Math.min(6, this.queue.length)) {
      this.celebrateTimer = 1.2;
    }
  }

  private advanceWord(): void {
    if (this.mode === "review" && this.score.wordsCompleted >= Math.min(6, this.queue.length)) {
      this.die();
      return;
    }
    this.wordIndex = (this.wordIndex + 1) % this.queue.length;
    if (this.wordIndex === 0) this.queue = this.rng.shuffle(this.words);
    this.currentWord = this.queue[this.wordIndex] as VocabEntry;
    this.aksharaIndex = 0;
    this.collected = [];
    this.wordMistakes = 0;
    for (const gate of this.gates) {
      const target = this.nextAkshara;
      const distractors = pickDistractors(
        target,
        Math.max(1, gate.letters.length - 1),
        this.rng,
        this.currentWord.aksharas,
      );
      const labels = this.rng.shuffle([target, ...distractors]).slice(0, gate.letters.length);
      gate.letters.forEach((letter, i) => {
        letter.akshara = labels[i] ?? target;
        letter.correct = letter.akshara === target;
        letter.collected = false;
      });
      gate.resolved = false;
    }
  }

  private activate(kind: PowerKind): void {
    const duration = kind === "shield" ? 999 : kind === "hint" ? 5 : 6;
    this.active = this.active.filter((item) => item.kind !== kind);
    this.active.push({ kind, remaining: duration });
    this.events.push({ type: "power", power: kind });
    this.addFloat(this.bird.x, this.bird.y - 30, kind.toUpperCase(), "#ffe08a");
    if (kind === "hint") this.events.push({ type: "hint", akshara: this.nextAkshara });
  }

  private tickPowers(dt: number): void {
    this.active = this.active
      .map((item) => ({ ...item, remaining: item.remaining - dt }))
      .filter((item) => item.remaining > 0);
  }

  private crash(): void {
    if (this.phase !== "playing") return;
    if (this.hasPower("shield")) {
      this.active = this.active.filter((item) => item.kind !== "shield");
      this.bird.vy = DEFAULT_PHYSICS.flapImpulse * 0.6;
      this.events.push({ type: "power", power: "shield" });
      this.addFloat(this.bird.x, this.bird.y - 24, "Shield!", "#9ad7ff");
      if (!this.reducedMotion) this.shake = 0.5;
      return;
    }
    this.die();
  }

  private die(): void {
    this.phase = "dead";
    this.events.push({ type: "crash" });
    this.burst(this.bird.x, this.bird.y, "#ffb347", 20, "spark");
    if (!this.reducedMotion) this.shake = 1;
  }

  private burst(x: number, y: number, color: string, count: number, kind: Particle["kind"]): void {
    if (this.reducedMotion && kind !== "weather") count = Math.min(count, 4);
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng.float(0, Math.PI * 2);
      const speed = this.rng.float(30, 160);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: this.rng.float(0.3, 0.8),
        maxLife: 0.8,
        color,
        size: this.rng.float(2, 5),
        kind,
      });
    }
  }

  private addFloat(x: number, y: number, text: string, color: string): void {
    this.floats.push({ x, y, text, life: 0.9, color });
  }

  private seedWeather(): void {
    for (let i = 0; i < 40; i += 1) {
      this.particles.push(this.makeWeather());
    }
  }

  private makeWeather(): Particle {
    return {
      x: this.rng.float(0, this.width),
      y: this.rng.float(0, this.height),
      vx: this.rng.float(-20, 20),
      vy: this.rng.float(20, 80),
      life: 99,
      maxLife: 99,
      color: "#ffffff",
      size: this.rng.float(1.5, 3.5),
      kind: "weather",
    };
  }

  private stepWeather(dt: number): void {
    const weather = this.biome.weather;
    for (const p of this.particles) {
      if (p.kind !== "weather") continue;
      if (weather === "rain") {
        p.x += -40 * dt;
        p.y += 280 * dt;
      } else if (weather === "snow") {
        p.x += Math.sin(this.time + p.y) * 20 * dt;
        p.y += 40 * dt;
      } else if (weather === "petals") {
        p.x += Math.sin(this.time * 2 + p.y) * 30 * dt;
        p.y += 50 * dt;
      } else if (weather === "fireflies") {
        p.x += Math.sin(this.time + p.x) * 12 * dt;
        p.y += Math.cos(this.time * 0.7 + p.y) * 10 * dt;
      } else if (weather === "dust") {
        p.x += 30 * dt;
        p.y += 8 * dt;
      } else {
        p.y += 10 * dt;
      }
      if (p.y > this.height || p.x < -10 || p.x > this.width + 10) {
        p.x = this.rng.float(0, this.width);
        p.y = -8;
      }
    }
  }

  private stepParticles(dt: number): void {
    this.particles = this.particles.filter((p) => {
      if (p.kind === "weather") return true;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 80 * dt;
      return p.life > 0;
    });
    if (this.phase === "playing" && !this.reducedMotion) {
      this.particles.push({
        x: this.bird.x - 10,
        y: this.bird.y + 6,
        vx: -40,
        vy: this.rng.float(-10, 10),
        life: 0.35,
        maxLife: 0.35,
        color: "#fff4cc",
        size: 3,
        kind: "trail",
      });
    }
  }
}
