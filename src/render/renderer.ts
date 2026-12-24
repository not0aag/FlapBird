import type { GameEngine, LetterOrb } from "../game/engine";
import { dayNightAmount, lerpColor, type Biome } from "./biomes";

export interface RenderAssets {
  bird: HTMLImageElement | null;
  pictures: Map<string, HTMLImageElement>;
}

const SKIN_TINT: Record<string, string | null> = {
  classic: null,
  peacock: "#1fa2a6",
  parrot: "#3cb44b",
  owl: "#c4a574",
  sparrow: "#b07a4a",
  golden: "#f0c14a",
  holi: "#e85d75",
};

export class Renderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  assets: RenderAssets;
  dpr = 1;
  logicalW = 480;
  logicalH = 800;
  skin = "classic";
  highContrast = false;
  colorBlind = false;
  reducedMotion = false;

  constructor(canvas: HTMLCanvasElement, assets: RenderAssets) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");
    this.ctx = ctx;
    this.assets = assets;
  }

  resize(cssW: number, cssH: number, logicalW: number, logicalH: number): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.logicalW = logicalW;
    this.logicalH = logicalH;
    this.canvas.width = Math.floor(cssW * this.dpr);
    this.canvas.height = Math.floor(cssH * this.dpr);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
  }

  draw(engine: GameEngine, alpha: number): void {
    const { ctx } = this;
    const scaleX = this.canvas.width / engine.width;
    const scaleY = this.canvas.height / engine.height;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const shake = this.reducedMotion ? 0 : engine.shake;
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * shake, (Math.random() - 0.5) * 10 * shake);
    }

    const night = dayNightAmount(engine.time);
    this.drawSky(engine.biome, night);
    this.drawParallax(engine, night);
    this.drawWeather(engine);
    this.drawGround(engine, night);
    if (engine.phase !== "celebrating") {
      for (const gate of engine.gates) this.drawGate(engine, gate.x, gate);
      for (const power of engine.powers) this.drawPower(power.x, power.y, power.kind, power.r);
    }
    this.drawBird(engine, alpha);
    this.drawParticles(engine);
    this.drawFloats(engine);
    this.drawHud(engine);
    if (engine.phase === "ready") this.drawReady(engine);
    if (engine.phase === "paused") this.drawBanner("Paused", "Press P or Esc");
    if (engine.phase === "celebrating") this.drawCelebration(engine);
    if (engine.flashTimer > 0 && engine.flashCorrect) {
      this.drawHint(engine.flashCorrect);
    }
  }

  private drawSky(biome: Biome, night: number): void {
    const { ctx } = this;
    const top = lerpColor(biome.skyDay[0], biome.skyNight[0], night);
    const bot = lerpColor(biome.skyDay[1], biome.skyNight[1], night);
    const g = ctx.createLinearGradient(0, 0, 0, this.logicalH);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.logicalW, this.logicalH);

    ctx.fillStyle = night > 0.55 ? "#f4f0d8" : "#ffe9a8";
    ctx.beginPath();
    ctx.arc(this.logicalW * 0.78, 90 + night * 40, night > 0.55 ? 18 : 28, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawParallax(engine: GameEngine, night: number): void {
    const biome = engine.biome;
    this.hills(engine.scroll * 0.15, biome.far, this.logicalH * 0.52, 70, night);
    this.hills(engine.scroll * 0.35, biome.mid, this.logicalH * 0.62, 90, night);
    this.hills(engine.scroll * 0.55, biome.near, this.logicalH * 0.72, 60, night);
    if (biome.id === "ghats" || biome.id === "diwali") this.temples(engine.scroll * 0.4, biome);
    if (biome.id === "himalaya") this.peaks(engine.scroll * 0.2);
    if (biome.id === "desert") this.dunes(engine.scroll * 0.3);
  }

  private hills(scroll: number, color: string, base: number, amp: number, night: number): void {
    const { ctx } = this;
    ctx.fillStyle = night > 0.5 ? shade(color, -30) : color;
    ctx.beginPath();
    ctx.moveTo(0, this.logicalH);
    for (let x = 0; x <= this.logicalW; x += 8) {
      const y =
        base + Math.sin((x + scroll) * 0.012) * amp * 0.35 + Math.sin((x + scroll) * 0.03) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.logicalW, this.logicalH);
    ctx.closePath();
    ctx.fill();
  }

  private temples(scroll: number, biome: Biome): void {
    const { ctx } = this;
    ctx.fillStyle = shade(biome.near, -10);
    for (let i = 0; i < 6; i += 1) {
      const x = ((i * 140 - (scroll % 140) + this.logicalW) % (this.logicalW + 140)) - 40;
      ctx.fillRect(x, this.logicalH * 0.58, 36, 70);
      ctx.beginPath();
      ctx.moveTo(x - 6, this.logicalH * 0.58);
      ctx.lineTo(x + 18, this.logicalH * 0.52);
      ctx.lineTo(x + 42, this.logicalH * 0.58);
      ctx.fill();
    }
  }

  private peaks(scroll: number): void {
    const { ctx } = this;
    ctx.fillStyle = "#eef5fb";
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 160 - (scroll % 160) + this.logicalW) % (this.logicalW + 160)) - 50;
      ctx.beginPath();
      ctx.moveTo(x, this.logicalH * 0.62);
      ctx.lineTo(x + 50, this.logicalH * 0.38);
      ctx.lineTo(x + 110, this.logicalH * 0.62);
      ctx.fill();
    }
  }

  private dunes(scroll: number): void {
    const { ctx } = this;
    ctx.fillStyle = "#d4a066";
    ctx.beginPath();
    ctx.moveTo(0, this.logicalH);
    for (let x = 0; x <= this.logicalW; x += 10) {
      ctx.lineTo(x, this.logicalH * 0.7 + Math.sin((x + scroll) * 0.01) * 18);
    }
    ctx.lineTo(this.logicalW, this.logicalH);
    ctx.fill();
  }

  private drawWeather(engine: GameEngine): void {
    const { ctx } = this;
    const weather = engine.biome.weather;
    for (const p of engine.particles) {
      if (p.kind !== "weather") continue;
      if (weather === "rain") {
        ctx.strokeStyle = "rgba(200,220,255,0.55)";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 3, p.y + 10);
        ctx.stroke();
      } else if (weather === "snow") {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (weather === "petals") {
        ctx.fillStyle = ["#ff6b9a", "#ffd166", "#7bdff2", "#c77dff"][Math.floor(p.x) % 4] as string;
        ctx.fillRect(p.x, p.y, 5, 3);
      } else if (weather === "fireflies") {
        ctx.fillStyle = `rgba(255, 220, 120, ${0.4 + 0.4 * Math.sin(engine.time * 4 + p.x)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (weather === "dust") {
        ctx.fillStyle = "rgba(255, 220, 160, 0.35)";
        ctx.fillRect(p.x, p.y, 3, 2);
      }
    }
    if (weather === "rain" && Math.sin(engine.time * 0.7) > 0.985) {
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(0, 0, this.logicalW, this.logicalH);
    }
  }

  private drawGround(engine: GameEngine, night: number): void {
    const { ctx } = this;
    ctx.fillStyle = night > 0.5 ? shade(engine.biome.ground, -25) : engine.biome.ground;
    ctx.fillRect(0, engine.groundY, engine.width, engine.height - engine.groundY);
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    const offset = engine.scroll % 28;
    for (let x = -offset; x < engine.width; x += 28) {
      ctx.fillRect(x, engine.groundY, 16, 8);
    }
  }

  private drawGate(engine: GameEngine, _x: number, gate: GameEngine["gates"][number]): void {
    const { ctx } = this;
    const biome = engine.biome;
    this.pipe(gate.x, 0, gate.width, gate.gapTop, biome, true);
    this.pipe(gate.x, gate.gapBottom, gate.width, engine.groundY - gate.gapBottom, biome, false);
    if (gate.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${gate.flash})`;
      ctx.fillRect(gate.x, gate.gapTop, gate.width, gate.gapBottom - gate.gapTop);
    }
    for (const letter of gate.letters) this.drawLetter(engine, letter);
  }

  private pipe(x: number, y: number, w: number, h: number, biome: Biome, top: boolean): void {
    if (h <= 0) return;
    const { ctx } = this;
    ctx.fillStyle = this.highContrast ? "#111" : biome.pipeDark;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = this.highContrast ? "#f4f4f4" : biome.pipe;
    ctx.fillRect(x + 6, y, w - 12, h);
    ctx.fillStyle = this.highContrast ? "#111" : biome.pipeDark;
    const lipY = top ? y + h - 16 : y;
    ctx.fillRect(x - 6, lipY, w + 12, 16);
    ctx.fillStyle = this.highContrast ? "#fff" : shade(biome.pipe, 20);
    ctx.fillRect(x - 2, lipY + 3, w + 4, 10);
  }

  private drawLetter(engine: GameEngine, letter: LetterOrb): void {
    if (letter.collected) return;
    const { ctx } = this;
    const hint = engine.hasPower("hint") && letter.correct;
    const pulse = 1 + Math.sin(letter.pulse) * 0.06;
    ctx.save();
    ctx.translate(letter.x, letter.y);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.arc(0, 0, letter.r, 0, Math.PI * 2);
    ctx.fillStyle = hint ? "#ffe08a" : this.highContrast ? "#ffffff" : "#fff6e8";
    ctx.fill();
    ctx.lineWidth = hint ? 4 : 3;
    ctx.strokeStyle = hint ? "#d4891a" : letter.correct && this.colorBlind ? "#1d4e89" : "#c46a2d";
    ctx.stroke();
    if (this.colorBlind) {
      ctx.fillStyle = "#1d4e89";
      ctx.font = "10px 'Noto Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(letter.correct ? "●" : "▲", 0, letter.r - 4);
    }
    ctx.fillStyle = "#2a1a12";
    ctx.font = "700 22px 'Noto Sans Devanagari', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letter.akshara, 0, 1);
    ctx.restore();
  }

  private drawPower(x: number, y: number, kind: string, r: number): void {
    const { ctx } = this;
    const colors: Record<string, string> = {
      shield: "#7ec8ff",
      slowmo: "#c3a6ff",
      magnet: "#ff8fab",
      hint: "#ffe08a",
      double: "#9dffb0",
    };
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = colors[kind] ?? "#fff";
    ctx.fill();
    ctx.fillStyle = "#1b1b1b";
    ctx.font = "700 9px 'Noto Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(kind.slice(0, 2).toUpperCase(), x, y);
  }

  private drawBird(engine: GameEngine, _alpha: number): void {
    const { ctx } = this;
    const bird = engine.bird;
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.rotate(bird.rotation);
    ctx.scale(1 / bird.squash, bird.squash);
    const img = this.assets.bird;
    const w = 52;
    const h = 40;
    if (img && img.complete) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      const tint = SKIN_TINT[this.skin];
      if (tint) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = tint;
        ctx.globalAlpha = 0.38;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
    } else {
      ctx.fillStyle = "#f4efe4";
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (engine.hasPower("shield")) {
      ctx.strokeStyle = "rgba(126,200,255,0.9)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(engine: GameEngine): void {
    const { ctx } = this;
    for (const p of engine.particles) {
      if (p.kind === "weather") continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawFloats(engine: GameEngine): void {
    const { ctx } = this;
    ctx.textAlign = "center";
    ctx.font = "700 16px 'Noto Sans Devanagari', sans-serif";
    for (const item of engine.floats) {
      ctx.globalAlpha = Math.max(0, item.life);
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, item.x, item.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawHud(engine: GameEngine): void {
    const { ctx } = this;
    ctx.fillStyle = "rgba(10,16,24,0.82)";
    roundRect(ctx, 10, 10, engine.width - 20, 78, 12);
    ctx.fill();
    ctx.fillStyle = "#fff8ea";
    ctx.font = "700 18px 'Noto Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Score ${engine.score.score}`, 22, 34);
    ctx.textAlign = "right";
    ctx.fillText(`×${engine.score.multiplier}  ${engine.score.coins}◎`, engine.width - 22, 34);
    ctx.textAlign = "center";
    ctx.font = "700 22px 'Noto Sans Devanagari', sans-serif";
    const built = engine.collected.join("") + "·".repeat(0);
    const remaining = engine.currentWord.aksharas
      .map((ak, i) => (i < engine.aksharaIndex ? ak : "＿"))
      .join(" ");
    ctx.fillText(remaining, engine.width / 2, 58);
    ctx.font = "13px 'Noto Sans', sans-serif";
    ctx.fillStyle = "#f0d9b0";
    ctx.fillText(
      `${engine.currentWord.english} · ${engine.currentWord.transliteration} · ${engine.biome.name}`,
      engine.width / 2,
      78,
    );
    void built;
    if (engine.mode !== "learning") {
      ctx.textAlign = "left";
      ctx.fillStyle = "#fff";
      ctx.fillText(`Lives ${"♥".repeat(Math.max(0, engine.lives))}`, 22, 104);
    }
  }

  private drawReady(engine: GameEngine): void {
    this.drawBanner("Tap or Space to fly", `Spell ${engine.currentWord.hindi}`);
  }

  private drawBanner(title: string, subtitle: string): void {
    const { ctx } = this;
    ctx.fillStyle = "rgba(8,12,18,0.45)";
    roundRect(ctx, 40, this.logicalH * 0.38, this.logicalW - 80, 90, 16);
    ctx.fill();
    ctx.fillStyle = "#fff8ea";
    ctx.textAlign = "center";
    ctx.font = "700 22px 'Noto Sans Devanagari', sans-serif";
    ctx.fillText(title, this.logicalW / 2, this.logicalH * 0.38 + 38);
    ctx.font = "16px 'Noto Sans Devanagari', sans-serif";
    ctx.fillText(subtitle, this.logicalW / 2, this.logicalH * 0.38 + 66);
  }

  private drawCelebration(engine: GameEngine): void {
    const { ctx } = this;
    const word = engine.currentWord;
    ctx.fillStyle = "rgba(8,12,18,0.55)";
    roundRect(ctx, 36, this.logicalH * 0.28, this.logicalW - 72, 250, 18);
    ctx.fill();
    const pic = word.image ? this.assets.pictures.get(word.image) : undefined;
    if (pic && pic.complete) {
      ctx.drawImage(pic, this.logicalW / 2 - 48, this.logicalH * 0.28 + 16, 96, 96);
    } else {
      ctx.fillStyle = "#f6efe0";
      roundRect(ctx, this.logicalW / 2 - 48, this.logicalH * 0.28 + 16, 96, 96, 16);
      ctx.fill();
      ctx.fillStyle = "#2a1a12";
      ctx.font = "700 42px 'Noto Sans Devanagari', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(word.aksharas[0] ?? word.hindi, this.logicalW / 2, this.logicalH * 0.28 + 64);
      ctx.textBaseline = "alphabetic";
    }
    ctx.fillStyle = "#fff8ea";
    ctx.textAlign = "center";
    ctx.font = "700 32px 'Noto Sans Devanagari', sans-serif";
    ctx.fillText(word.hindi, this.logicalW / 2, this.logicalH * 0.28 + 140);
    ctx.font = "16px 'Noto Sans', sans-serif";
    ctx.fillText(
      `${word.transliteration} · ${word.english}`,
      this.logicalW / 2,
      this.logicalH * 0.28 + 168,
    );
    ctx.fillStyle = "#f0d9b0";
    ctx.fillText(
      word.audioStatus === "recorded"
        ? "Recorded pronunciation"
        : "Akshara audio / transliteration",
      this.logicalW / 2,
      this.logicalH * 0.28 + 196,
    );
    ctx.fillText("Next word…", this.logicalW / 2, this.logicalH * 0.28 + 224);
  }

  private drawHint(akshara: string): void {
    const { ctx } = this;
    ctx.fillStyle = "rgba(20,10,10,0.55)";
    roundRect(ctx, this.logicalW / 2 - 70, 100, 140, 44, 10);
    ctx.fill();
    ctx.fillStyle = "#ffe08a";
    ctx.font = "700 22px 'Noto Sans Devanagari', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Next: ${akshara}`, this.logicalW / 2, 130);
  }
}

function shade(hex: string, amount: number): string {
  const h = hex.replace("#", "");
  const n = (i: number) => Math.max(0, Math.min(255, parseInt(h.slice(i, i + 2), 16) + amount));
  return `rgb(${n(0)}, ${n(2)}, ${n(4)})`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
