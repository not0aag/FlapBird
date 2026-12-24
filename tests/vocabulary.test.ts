import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { splitAksharas } from "../src/lang/akshara";
import { validateEntry, type VocabularyFile } from "../src/lang/vocabulary";

const vocab = JSON.parse(
  readFileSync(resolve("public/data/vocabulary.json"), "utf8"),
) as VocabularyFile;

function publicPath(url: string): string {
  return resolve("public", url.replace(/^\.\//, ""));
}

describe("vocabulary data", () => {
  it("has at least 100 words across 8+ categories", () => {
    expect(vocab.words.length).toBeGreaterThanOrEqual(100);
    expect(vocab.categories.length).toBeGreaterThanOrEqual(8);
  });

  it("uses Hindi fruit names rather than Sanskrit", () => {
    const fruits = vocab.words.filter((word) => word.category === "fruits");
    const hindi = fruits.map((word) => word.hindi);
    expect(hindi).toContain("सेब");
    expect(hindi).toContain("केला");
    expect(hindi).toContain("आम");
    expect(hindi).not.toContain("सेवफलम्");
    expect(hindi).not.toContain("कदली");
    expect(hindi).not.toContain("आम्रम्");
  });

  it("validates every entry against the akshara segmenter", () => {
    const issues = vocab.words.flatMap((word) => validateEntry(word));
    expect(issues).toEqual([]);
    for (const word of vocab.words) {
      expect(word.aksharas).toEqual(splitAksharas(word.hindi));
      expect(word.aksharas.join("")).toBe(word.hindi);
    }
  });

  it("points recorded audio and images at files that exist", () => {
    for (const word of vocab.words) {
      if (word.image) expect(existsSync(publicPath(word.image)), word.image).toBe(true);
      if (word.audio) expect(existsSync(publicPath(word.audio)), word.audio).toBe(true);
      if (word.audioStatus === "recorded") expect(word.audio).toBeTruthy();
    }
  });
});
