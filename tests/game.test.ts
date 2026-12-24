import { describe, expect, it } from "vitest";
import { circleHitsAabb, circleHitsCircle, gapDistance } from "../src/game/collision";
import {
  applyCorrectLetter,
  applyWordComplete,
  applyWrongLetter,
  createScoreState,
  multiplierForCombo,
} from "../src/game/scoring";
import { createBird, flapBird, stepBird, DEFAULT_PHYSICS } from "../src/game/physics";
import { simulateFixed } from "../src/core/loop";
import { SeededRng, dailySeed, hashString } from "../src/core/rng";
import { GameEngine } from "../src/game/engine";
import type { VocabEntry } from "../src/lang/vocabulary";

describe("collision", () => {
  it("detects circle-AABB hits and misses", () => {
    expect(circleHitsAabb({ x: 10, y: 10, r: 5 }, { x: 12, y: 8, w: 10, h: 10 })).toBe(true);
    expect(circleHitsAabb({ x: 0, y: 0, r: 2 }, { x: 10, y: 10, w: 4, h: 4 })).toBe(false);
  });

  it("detects circle-circle overlap", () => {
    expect(circleHitsCircle({ x: 0, y: 0, r: 5 }, { x: 8, y: 0, r: 4 })).toBe(true);
    expect(circleHitsCircle({ x: 0, y: 0, r: 2 }, { x: 10, y: 0, r: 2 })).toBe(false);
  });

  it("measures gap clearance", () => {
    expect(gapDistance(100, 10, 80, 140)).toBe(10);
  });
});

describe("scoring and combos", () => {
  it("raises the multiplier at combo thresholds", () => {
    expect(multiplierForCombo(1)).toBe(1);
    expect(multiplierForCombo(5)).toBe(2);
    expect(multiplierForCombo(10)).toBe(4);
    expect(multiplierForCombo(16)).toBe(8);
  });

  it("awards combo score and resets on a miss", () => {
    let state = createScoreState();
    state = applyCorrectLetter(state, false);
    state = applyCorrectLetter(state, false);
    expect(state.combo).toBe(2);
    expect(state.score).toBe(20);
    state = applyWrongLetter(state);
    expect(state.combo).toBe(0);
    expect(state.multiplier).toBe(1);
    state = applyWordComplete(state, true, false);
    expect(state.perfectWords).toBe(1);
  });
});

describe("seeded RNG and daily challenge", () => {
  it("is deterministic for the same seed", () => {
    const a = new SeededRng(12345);
    const b = new SeededRng(12345);
    expect([a.next(), a.next(), a.int(1, 10)]).toEqual([b.next(), b.next(), b.int(1, 10)]);
  });

  it("hashes dates stably", () => {
    const day = new Date("2026-12-24T00:00:00Z");
    expect(dailySeed(day)).toBe(dailySeed(new Date("2026-12-24T18:00:00Z")));
    expect(hashString("akshara")).toBe(hashString("akshara"));
  });
});

describe("frame-rate independent physics", () => {
  function run(hz: number): number {
    const bird = createBird(80, 200);
    const cfg = {
      ...DEFAULT_PHYSICS,
      width: 450,
      height: 800,
      groundY: 722,
      ceilingY: 0,
    };
    flapBird(bird);
    simulateFixed((dt) => stepBird(bird, dt, cfg, false), 1, hz);
    return bird.y;
  }

  it("lands at the same height at 30/60/120 Hz", () => {
    const y30 = run(30);
    const y60 = run(60);
    const y120 = run(120);
    expect(Math.abs(y30 - y60)).toBeLessThan(0.001);
    expect(Math.abs(y60 - y120)).toBeLessThan(0.001);
  });
});

describe("engine gates", () => {
  const word: VocabEntry = {
    id: "animals-cat",
    category: "animals",
    english: "cat",
    hindi: "बिल्ली",
    transliteration: "billi",
    aksharas: ["बि", "ल्ली"],
    image: null,
    audio: null,
    audioStatus: "akshara-only",
    difficulty: 1,
  };

  it("spawns a gate with the next akshara after the first flap", () => {
    const engine = new GameEngine({
      width: 450,
      height: 800,
      mode: "learning",
      words: [word],
      seed: 7,
    });
    engine.flap();
    expect(engine.phase).toBe("playing");
    expect(engine.gates.length).toBeGreaterThan(0);
    const letters = engine.gates[0]?.letters.map((letter) => letter.akshara) ?? [];
    expect(letters).toContain("बि");
    expect(engine.gates[0]?.letters.some((letter) => letter.correct)).toBe(true);
  });
});
