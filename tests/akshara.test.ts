import { describe, expect, it } from "vitest";
import { splitAksharas, splitAksharasFallback } from "../src/lang/akshara";
import { planAksharaAudio } from "../src/lang/audio";
import { pickDistractors } from "../src/lang/distractors";
import { SeededRng } from "../src/core/rng";

describe("Devanagari akshara segmentation", () => {
  const cases: Array<[string, string[]]> = [
    ["बिल्ली", ["बि", "ल्ली"]],
    ["द्राक्षा", ["द्रा", "क्षा"]],
    ["प्याज", ["प्या", "ज"]],
    ["आम्रम्", ["आ", "म्र", "म्"]],
    ["कुत्ता", ["कु", "त्ता"]],
    ["हाथी", ["हा", "थी"]],
    ["आलू", ["आ", "लू"]],
    ["नींबू", ["नीं", "बू"]],
    ["माँ", ["माँ"]],
  ];

  it.each(cases)("splits %s into aksharas", (word, expected) => {
    expect(splitAksharas(word)).toEqual(expected);
    expect(splitAksharasFallback(word)).toEqual(expected);
    expect(splitAksharas(word).join("")).toBe(word);
  });

  it("does not emit bare virama tiles", () => {
    for (const [word] of cases) {
      expect(splitAksharas(word).some((part) => part === "्")).toBe(false);
    }
  });
});

describe("akshara audio planning", () => {
  it("resolves बि to ba + i matra recordings", () => {
    const plan = planAksharaAudio("बि");
    expect(plan.clips.some((clip) => clip.includes("36.ba"))).toBe(true);
    expect(plan.clips.some((clip) => clip.includes("matra_i"))).toBe(true);
    expect(plan.complete).toBe(true);
  });

  it("marks nukta letters as missing rather than substituting", () => {
    const plan = planAksharaAudio("ड़");
    expect(plan.missing.length).toBeGreaterThan(0);
  });
});

describe("distractors", () => {
  it("never includes the target akshara", () => {
    const rng = new SeededRng(42);
    const picks = pickDistractors("बि", 2, rng, ["बि", "ल्ली", "ब", "वी"]);
    expect(picks).toHaveLength(2);
    expect(picks.includes("बि")).toBe(false);
  });
});
