import { AudioManager } from "../audio/synth";
import { dailyKey, dailySeed, hashString } from "../core/rng";
import { startFixedLoop, type LoopHandles } from "../core/loop";
import { GameEngine } from "../game/engine";
import { accuracy } from "../game/scoring";
import { AKSHARA_CHART } from "../lang/chart";
import {
  loadVocabulary,
  wordsForCategory,
  type VocabEntry,
  type VocabularyFile,
} from "../lang/vocabulary";
import { createCard, dueCards, masteryLevel, reviewCard, weakestIds } from "../learning/srs";
import {
  ACHIEVEMENTS,
  SKINS,
  bumpDailyStreak,
  loadSave,
  recordLeaderboard,
  writeSave,
  type GameMode,
  type SaveData,
} from "../progress/save";
import { Renderer } from "../render/renderer";

type Screen =
  | "menu"
  | "play-setup"
  | "playing"
  | "results"
  | "dex"
  | "chart"
  | "settings"
  | "scores"
  | "skins"
  | "review";

export class App {
  private root: HTMLElement;
  private vocab!: VocabularyFile;
  private save: SaveData;
  private audio: AudioManager;
  private canvas!: HTMLCanvasElement;
  private renderer!: Renderer;
  private overlay!: HTMLElement;
  private engine: GameEngine | null = null;
  private loop: LoopHandles | null = null;
  private screen: Screen = "menu";
  private mode: GameMode = "learning";
  private category = "animals";
  private pictures = new Map<string, HTMLImageElement>();
  private birdImg: HTMLImageElement | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.save = loadSave();
    this.audio = new AudioManager(this.save.settings);
  }

  async start(): Promise<void> {
    this.vocab = await loadVocabulary();
    this.mount();
    this.applySettings();
    this.show("menu");
    this.bindGlobal();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => undefined);
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="shell">
        <header class="topbar">
          <div class="brand">अक्षर Quest <small>Hindi Flappy Bird</small></div>
          <div>◎ <span id="coin-count">${this.save.coins}</span></div>
        </header>
        <div class="stage">
          <canvas id="board" aria-label="Akshara Quest playfield"></canvas>
          <div class="overlay" id="overlay"></div>
        </div>
        <footer class="footer">
          <span>Designed and created by <a href="https://github.com/not0aag" target="_blank" rel="noreferrer">@not0aag</a></span>
          <span>Fly · spell · learn</span>
        </footer>
      </div>
    `;
    this.canvas = this.root.querySelector("#board") as HTMLCanvasElement;
    this.overlay = this.root.querySelector("#overlay") as HTMLElement;
    this.birdImg = loadImage("./imagefiles/flappybird.png");
    this.renderer = new Renderer(this.canvas, { bird: this.birdImg, pictures: this.pictures });
    this.layout();
    window.addEventListener("resize", () => this.layout());
  }

  private layout(): void {
    const portrait = window.innerHeight >= window.innerWidth;
    const logicalW = portrait ? 450 : 900;
    const logicalH = portrait ? 800 : 520;
    const maxW = Math.min(window.innerWidth - 32, portrait ? 450 : 900);
    const maxH = Math.min(window.innerHeight - 112, portrait ? 800 : 520);
    const scale = Math.min(maxW / logicalW, maxH / logicalH);
    const cssW = Math.floor(logicalW * scale);
    const cssH = Math.floor(logicalH * scale);
    this.renderer.resize(cssW, cssH, logicalW, logicalH);
    if (this.engine) {
      this.engine.width = logicalW;
      this.engine.height = logicalH;
    }
  }

  private bindGlobal(): void {
    const flap = (event: Event) => {
      if (this.screen !== "playing" || !this.engine) return;
      if (event.target instanceof HTMLElement && event.target.closest("button, a, input, .panel")) {
        return;
      }
      event.preventDefault();
      void this.audio.unlock();
      this.engine.flap();
    };
    this.canvas.addEventListener("pointerdown", flap);
    window.addEventListener("keydown", (event) => {
      if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") {
        if (this.screen === "playing") {
          event.preventDefault();
          void this.audio.unlock();
          this.engine?.flap();
        }
      }
      if (event.code === "Escape" || event.code === "KeyP") {
        if (this.screen === "playing") this.engine?.pause();
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.engine?.phase === "playing") this.engine.pause();
    });
  }

  private show(screen: Screen): void {
    this.screen = screen;
    this.overlay.classList.toggle("hidden", screen === "playing");
    this.canvas.style.visibility = screen === "playing" ? "visible" : "hidden";
    if (screen !== "playing") this.stopLoop();
    const coins = this.root.querySelector("#coin-count");
    if (coins) coins.textContent = String(this.save.coins);
    if (screen === "menu") this.renderMenu();
    if (screen === "play-setup") this.renderSetup();
    if (screen === "results") this.renderResults();
    if (screen === "dex") this.renderDex();
    if (screen === "chart") this.renderChart();
    if (screen === "settings") this.renderSettings();
    if (screen === "scores") this.renderScores();
    if (screen === "skins") this.renderSkins();
    if (screen === "review") this.renderReview();
  }

  private renderMenu(): void {
    this.overlay.innerHTML = `
      <section class="panel" role="dialog" aria-labelledby="title">
        <p class="hindi-title">हिन्दी फ़्लैपी बर्ड</p>
        <h1 id="title">Akshara Quest</h1>
        <p class="lede">Fly through letter gates, collect each Hindi akshara in order, and hear the word come alive. Learning mode is gentle. Arcade mode is the real sky race.</p>
        <div class="grid">
          <button class="primary" data-go="play-setup">Play</button>
          <button data-go="review">Review</button>
          <button data-act="daily">Daily Challenge</button>
          <button data-go="dex">Word Dex</button>
          <button data-go="chart">Akshara Chart</button>
          <button data-go="skins">Bird Skins</button>
          <button data-go="scores">Leaderboards</button>
          <button data-go="settings">Settings</button>
        </div>
        <p class="muted" style="margin-top:14px">Words learned: ${this.save.stats.wordsLearned} · Best combo: ${this.save.stats.bestCombo} · Daily streak: ${this.save.daily.streak}</p>
      </section>
    `;
    this.bindOverlay();
  }

  private renderSetup(): void {
    const cats = this.vocab.categories
      .map(
        (cat) =>
          `<button data-cat="${cat.id}" class="${this.category === cat.id ? "primary" : ""}">${cat.label}<br><span class="muted">${cat.hindi}</span></button>`,
      )
      .join("");
    this.overlay.innerHTML = `
      <section class="panel">
        <h2>Choose a flight</h2>
        <p class="lede">Pick a mode and a word pack. Mixed flies through every category.</p>
        <div class="row">
          <button data-mode="learning" class="${this.mode === "learning" ? "primary" : ""}">Learning</button>
          <button data-mode="arcade" class="${this.mode === "arcade" ? "primary" : ""}">Arcade</button>
        </div>
        <div class="grid" style="margin-top:12px">${cats}<button data-cat="all">Mixed<br><span class="muted">सभी</span></button></div>
        <div class="row">
          <button class="primary" data-act="start">Start flying</button>
          <button data-go="menu">Back</button>
        </div>
      </section>
    `;
    this.bindOverlay();
  }

  private renderReview(): void {
    const due = dueCards(this.save.mastery);
    const weak = weakestIds(this.save.mastery, 6);
    this.overlay.innerHTML = `
      <section class="panel">
        <h2>Spaced review</h2>
        <p class="lede">${due.length} words are due. Weak cards come back sooner so tricky aksharas stick.</p>
        <div class="row">
          <button class="primary" data-act="start-review">Review weak words</button>
          <button data-go="menu">Back</button>
        </div>
        <p class="muted">Focus: ${weak.join(", ") || "Play a round to seed your deck."}</p>
      </section>
    `;
    this.bindOverlay();
  }

  private renderDex(): void {
    const cards = this.vocab.words
      .map((word) => {
        const card = this.save.mastery[word.id];
        const level = masteryLevel(card);
        const thumb = word.image
          ? `<img src="${word.image}" alt="" />`
          : `<div class="dex-fallback" aria-hidden="true">${word.aksharas[0] ?? word.hindi}</div>`;
        return `<article>
          ${thumb}
          <div>
            <strong>${word.hindi}</strong> · ${word.transliteration}<br>
            <span class="muted">${word.english} · mastery ${level}/4 · seen ${card?.seen ?? 0}</span>
          </div>
          <button data-speak="${word.id}">Hear</button>
        </article>`;
      })
      .join("");
    this.overlay.innerHTML = `
      <section class="panel">
        <h2>Word Dex</h2>
        <p class="lede">Every word you meet is stored here with mastery and mistakes.</p>
        <div class="dex">${cards}</div>
        <div class="row"><button data-go="menu">Back</button></div>
      </section>
    `;
    this.bindOverlay();
  }

  private renderChart(): void {
    const cells = AKSHARA_CHART.map(
      (item) => `<button data-letter="${item.letter}" aria-label="Play ${item.letter}">
        <img src="${item.image}" alt="${item.letter}" />
        <span>${item.letter}</span>
      </button>`,
    ).join("");
    this.overlay.innerHTML = `
      <section class="panel">
        <h2>Akshara chart</h2>
        <p class="lede">The original 52 letter cards. Tap to hear the recording when one exists. ड़ and ढ़ have artwork only.</p>
        <div class="chart">${cells}</div>
        <div class="row"><button data-go="menu">Back</button></div>
      </section>
    `;
    this.bindOverlay();
  }

  private renderSettings(): void {
    const s = this.save.settings;
    this.overlay.innerHTML = `
      <section class="panel">
        <h2>Settings</h2>
        <label class="setting">Music <input id="music" type="range" min="0" max="1" step="0.05" value="${s.musicVolume}"></label>
        <label class="setting">Sound effects <input id="sfx" type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}"></label>
        <label class="setting">Voice <input id="voice" type="range" min="0" max="1" step="0.05" value="${s.voiceVolume}"></label>
        <label class="setting">Mute <input id="mute" type="checkbox" ${s.muted ? "checked" : ""}></label>
        <label class="setting">Reduced motion <input id="motion" type="checkbox" ${s.reducedMotion ? "checked" : ""}></label>
        <label class="setting">High contrast <input id="contrast" type="checkbox" ${s.highContrast ? "checked" : ""}></label>
        <label class="setting">Color-blind cues <input id="cues" type="checkbox" ${s.colorBlind ? "checked" : ""}></label>
        <div class="row"><button data-go="menu">Back</button></div>
      </section>
    `;
    const sync = () => {
      this.save.settings = {
        musicVolume: Number((this.overlay.querySelector("#music") as HTMLInputElement).value),
        sfxVolume: Number((this.overlay.querySelector("#sfx") as HTMLInputElement).value),
        voiceVolume: Number((this.overlay.querySelector("#voice") as HTMLInputElement).value),
        muted: (this.overlay.querySelector("#mute") as HTMLInputElement).checked,
        reducedMotion: (this.overlay.querySelector("#motion") as HTMLInputElement).checked,
        highContrast: (this.overlay.querySelector("#contrast") as HTMLInputElement).checked,
        colorBlind: (this.overlay.querySelector("#cues") as HTMLInputElement).checked,
      };
      this.persist();
      this.applySettings();
    };
    this.overlay
      .querySelectorAll("input")
      .forEach((input) => input.addEventListener("input", sync));
    this.bindOverlay();
  }

  private renderScores(): void {
    const rows = this.save.leaderboards
      .slice()
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((row) => `<li>${row.score} · ${row.mode} · ${row.category} · ${row.date}</li>`)
      .join("");
    this.overlay.innerHTML = `
      <section class="panel">
        <h2>Local leaderboards</h2>
        <p class="lede">Top flights stored on this device.</p>
        <ol>${rows || "<li>No flights yet.</li>"}</ol>
        <h3>Achievements</h3>
        <ul>${ACHIEVEMENTS.map((item) => `<li>${this.save.achievements.includes(item.id) ? "★" : "☆"} ${item.title} — ${item.hint}</li>`).join("")}</ul>
        <div class="row"><button data-go="menu">Back</button></div>
      </section>
    `;
    this.bindOverlay();
  }

  private renderSkins(): void {
    const cards = SKINS.map((skin) => {
      const owned = this.save.unlockedSkins.includes(skin.id);
      const selected = this.save.selectedSkin === skin.id;
      return `<button data-skin="${skin.id}">
        <strong>${skin.name}</strong> ${skin.hindi}<br>
        <span class="muted">${owned ? (selected ? "Equipped" : "Owned") : `${skin.cost} coins`}</span>
      </button>`;
    }).join("");
    this.overlay.innerHTML = `
      <section class="panel">
        <h2>Bird skins</h2>
        <p class="lede">Spend coins from finished runs. The classic sprite stays the original FlapBird artwork.</p>
        <div class="grid">${cards}</div>
        <div class="row"><button data-go="menu">Back</button></div>
      </section>
    `;
    this.bindOverlay();
  }

  private renderResults(): void {
    const engine = this.engine;
    if (!engine) {
      this.show("menu");
      return;
    }
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <section class="panel">
        <h2>Flight over</h2>
        <p class="lede">Score ${engine.score.score} · coins ${engine.score.coins} · words ${engine.score.wordsCompleted} · accuracy ${(accuracy(engine.score) * 100).toFixed(0)}%</p>
        <p>Best combo ×${engine.score.bestCombo} · close calls ${engine.score.closeCalls}</p>
        <div class="row">
          <button class="primary" data-act="retry">Fly again</button>
          <button data-go="menu">Menu</button>
        </div>
      </section>
    `;
    this.bindOverlay();
  }

  private bindOverlay(): void {
    this.overlay.querySelectorAll("[data-go]").forEach((el) => {
      el.addEventListener("click", () => this.show((el as HTMLElement).dataset.go as Screen));
    });
    this.overlay.querySelectorAll("[data-mode]").forEach((el) => {
      el.addEventListener("click", () => {
        this.mode = (el as HTMLElement).dataset.mode as GameMode;
        this.renderSetup();
      });
    });
    this.overlay.querySelectorAll("[data-cat]").forEach((el) => {
      el.addEventListener("click", () => {
        this.category = (el as HTMLElement).dataset.cat ?? "animals";
        this.renderSetup();
      });
    });
    this.overlay.querySelector("[data-act='start']")?.addEventListener("click", () => {
      void this.beginRun(this.mode, this.category);
    });
    this.overlay.querySelector("[data-act='daily']")?.addEventListener("click", () => {
      void this.beginRun("daily", "all");
    });
    this.overlay.querySelector("[data-act='start-review']")?.addEventListener("click", () => {
      void this.beginRun("review", "all");
    });
    this.overlay.querySelector("[data-act='retry']")?.addEventListener("click", () => {
      void this.beginRun(this.mode, this.category);
    });
    this.overlay.querySelectorAll("[data-speak]").forEach((el) => {
      el.addEventListener("click", () => {
        const word = this.vocab.words.find((item) => item.id === (el as HTMLElement).dataset.speak);
        if (word) void this.speakWord(word);
      });
    });
    this.overlay.querySelectorAll("[data-letter]").forEach((el) => {
      el.addEventListener("click", () => {
        const letter = (el as HTMLElement).dataset.letter;
        if (!letter) return;
        const chart = AKSHARA_CHART.find((item) => item.letter === letter);
        void this.audio.unlock().then(() => {
          if (chart?.audio) void this.audio.playUrl(chart.audio);
          else void this.audio.playAkshara(letter);
        });
      });
    });
    this.overlay.querySelectorAll("[data-skin]").forEach((el) => {
      el.addEventListener("click", () =>
        this.buySkin((el as HTMLElement).dataset.skin ?? "classic"),
      );
    });
  }

  private buySkin(id: string): void {
    const skin = SKINS.find((item) => item.id === id);
    if (!skin) return;
    if (!this.save.unlockedSkins.includes(id)) {
      if (this.save.coins < skin.cost) return;
      this.save.coins -= skin.cost;
      this.save.unlockedSkins.push(id);
      this.unlock("skin-unlock");
    }
    this.save.selectedSkin = id;
    this.persist();
    this.renderSkins();
  }

  private async beginRun(mode: GameMode, category: string): Promise<void> {
    await this.audio.unlock();
    this.mode = mode;
    this.category = category;
    let words = wordsForCategory(this.vocab.words, category);
    if (mode === "review") {
      const ids = new Set([
        ...dueCards(this.save.mastery).map((card) => card.id),
        ...weakestIds(this.save.mastery, 8),
      ]);
      const review = this.vocab.words.filter((word) => ids.has(word.id));
      words = review.length ? review : this.vocab.words.slice(0, 8);
    }
    if (mode === "daily") {
      words = this.vocab.words;
    }
    const portrait = window.innerHeight >= window.innerWidth;
    const logicalW = portrait ? 450 : 900;
    const logicalH = portrait ? 800 : 520;
    const seed = mode === "daily" ? dailySeed() : hashString(`${Date.now()}-${mode}-${category}`);
    this.engine = new GameEngine({
      width: logicalW,
      height: logicalH,
      mode,
      words,
      seed,
      reducedMotion: this.save.settings.reducedMotion,
    });
    this.preloadWordArt(words);
    this.renderer.skin = this.save.selectedSkin;
    this.layout();
    this.screen = "playing";
    this.overlay.classList.add("hidden");
    this.canvas.style.visibility = "visible";
    this.overlay.innerHTML = "";
    this.audio.startMusic(this.engine.biome);
    this.startLoop();
  }

  private startLoop(): void {
    this.stopLoop();
    this.loop = startFixedLoop(
      (dt) => this.tick(dt),
      (alpha) => {
        if (this.engine) this.renderer.draw(this.engine, alpha);
      },
    );
  }

  private stopLoop(): void {
    this.loop?.stop();
    this.loop = null;
  }

  private tick(dt: number): void {
    const engine = this.engine;
    if (!engine) return;
    engine.update(dt);
    this.audio.setIntensity(0.25 + engine.score.multiplier * 0.1 + engine.score.combo * 0.02);
    this.audio.startMusic(engine.biome);
    for (const event of engine.drainEvents()) {
      if (event.type === "flap") this.audio.flap();
      if (event.type === "correct" && event.akshara) {
        this.audio.correct();
        this.audio.coin();
        void this.audio.playAkshara(event.akshara);
        this.touchAkshara(event.akshara, 5);
      }
      if (event.type === "wrong") {
        this.audio.wrong();
        if (event.akshara) this.touchAkshara(engine.nextAkshara, 1);
      }
      if (event.type === "power") this.audio.power();
      if (event.type === "hint" && event.akshara) void this.audio.playAkshara(event.akshara);
      if (event.type === "word" && event.word) {
        this.audio.word();
        void this.speakWord(event.word);
        this.markWord(event.word, engine.wordMistakes === 0);
      }
      if (event.type === "crash") {
        this.audio.crash();
        this.finishRun();
      }
    }
  }

  private finishRun(): void {
    const engine = this.engine;
    if (!engine) return;
    this.audio.stopMusic();
    this.save.coins += engine.score.coins;
    this.save.stats.runs += 1;
    this.save.stats.bestCombo = Math.max(this.save.stats.bestCombo, engine.score.bestCombo);
    this.save.stats.bestScore = Math.max(this.save.stats.bestScore, engine.score.score);
    this.save.stats.lettersCorrect += engine.score.lettersCorrect;
    this.save.stats.lettersWrong += engine.score.lettersWrong;
    this.save = recordLeaderboard(this.save, {
      name: "You",
      score: engine.score.score,
      mode: engine.mode,
      category: this.category,
      date: dailyKey(),
    });
    if (engine.mode === "daily") {
      this.save = bumpDailyStreak(this.save, dailyKey(), engine.score.score);
      this.unlock("daily-done");
    }
    if (engine.score.bestCombo >= 10) this.unlock("ten-streak");
    if (engine.score.closeCalls > 0) this.unlock("close-call");
    this.persist();
    this.show("results");
  }

  private markWord(word: VocabEntry, perfect: boolean): void {
    const card = this.save.mastery[word.id] ?? createCard(word.id);
    this.save.mastery[word.id] = reviewCard(card, perfect ? 5 : 3);
    if (!this.save.seenWords.includes(word.id)) this.save.seenWords.push(word.id);
    this.save.stats.wordsLearned = this.save.seenWords.length;
    if (this.save.seenWords.length >= 1) this.unlock("first-word");
    if (perfect) this.unlock("perfect-word");
    if (this.save.seenWords.length >= 25) this.unlock("collector");
    if (this.save.seenWords.length >= 50) this.unlock("polyglot");
    this.persist();
  }

  private touchAkshara(akshara: string, quality: number): void {
    const card = this.save.aksharaMastery[akshara] ?? createCard(akshara);
    this.save.aksharaMastery[akshara] = reviewCard(card, quality);
  }

  private unlock(id: string): void {
    if (!this.save.achievements.includes(id)) this.save.achievements.push(id);
  }

  private async speakWord(word: VocabEntry): Promise<void> {
    await this.audio.unlock();
    if (word.audio) await this.audio.playUrl(word.audio);
    else {
      for (const akshara of word.aksharas) await this.audio.playAkshara(akshara);
    }
  }

  private preloadWordArt(words: VocabEntry[]): void {
    for (const word of words) {
      if (!word.image || this.pictures.has(word.image)) continue;
      this.pictures.set(word.image, loadImage(word.image));
    }
  }

  private applySettings(): void {
    this.audio.applySettings(this.save.settings);
    document.body.classList.toggle("high-contrast", this.save.settings.highContrast);
    this.renderer.highContrast = this.save.settings.highContrast;
    this.renderer.colorBlind = this.save.settings.colorBlind;
    this.renderer.reducedMotion = this.save.settings.reducedMotion;
    this.renderer.skin = this.save.selectedSkin;
  }

  private persist(): void {
    writeSave(this.save);
    const coins = this.root.querySelector("#coin-count");
    if (coins) coins.textContent = String(this.save.coins);
  }
}

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}
