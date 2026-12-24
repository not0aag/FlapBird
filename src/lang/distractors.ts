import { SeededRng } from "../core/rng";
import { baseLetter, matraOf, splitAksharas } from "./akshara";

const LOOKALIKES: Record<string, string[]> = {
  ब: ["व", "भ", "म"],
  व: ["ब", "भ"],
  भ: ["ब", "म"],
  प: ["फ", "ष"],
  फ: ["प"],
  ट: ["त", "ठ"],
  त: ["ट", "थ"],
  ठ: ["ढ", "ट"],
  ढ: ["ठ", "ड"],
  ड: ["ढ", "ड़"],
  द: ["ध", "ट"],
  ध: ["द", "भ"],
  क: ["ख", "फ"],
  ख: ["क", "ष"],
  ग: ["घ", "म"],
  घ: ["ध", "ग"],
  च: ["छ", "ज"],
  छ: ["च"],
  ज: ["झ", "ज्ञ"],
  श: ["ष", "स"],
  ष: ["श", "स"],
  स: ["श", "ष"],
  न: ["ण", "म"],
  ण: ["न"],
  म: ["भ", "न"],
  य: ["प", "ष"],
  र: ["ल"],
  ल: ["र"],
  ह: ["भ"],
  आ: ["अ", "ओ"],
  अ: ["आ"],
  इ: ["ई"],
  ई: ["इ"],
  उ: ["ऊ"],
  ऊ: ["उ"],
  ए: ["ऐ"],
  ऐ: ["ए"],
  ओ: ["औ", "आ"],
  औ: ["ओ"],
};

const MATRA_VARIANTS = ["", "ा", "ि", "ी", "ु", "ू", "े", "ै", "ो", "ौ"];

function applyMatra(base: string, matra: string): string {
  const stem = base.replace(/[ािीुूृेैोौ]/g, "").replace(/्$/u, "");
  return `${stem}${matra}`;
}

export function lookalikeAksharas(target: string, pool: readonly string[] = []): string[] {
  const base = baseLetter(target);
  const matra = matraOf(target);
  const candidates = new Set<string>();

  for (const look of LOOKALIKES[base] ?? []) {
    candidates.add(matra ? applyMatra(look, matra) : look);
    candidates.add(look);
  }

  if (matra) {
    for (const variant of MATRA_VARIANTS) {
      if (variant !== matra) candidates.add(applyMatra(base, variant));
    }
  } else if ([...target].length === 1) {
    candidates.add(`${base}ा`);
    candidates.add(`${base}ि`);
  }

  for (const item of pool) {
    if (item !== target) candidates.add(item);
  }

  candidates.delete(target);
  return [...candidates].filter((item) => item.length > 0);
}

export function pickDistractors(
  target: string,
  count: number,
  rng: SeededRng,
  pool: readonly string[] = [],
): string[] {
  const ranked = lookalikeAksharas(target, pool);
  const shuffled = rng.shuffle(ranked);
  const picked: string[] = [];
  for (const item of shuffled) {
    if (picked.length >= count) break;
    if (item !== target && !picked.includes(item)) picked.push(item);
  }
  const fallback = ["क", "म", "र", "ल", "स", "न", "प", "त", "आ", "इ"];
  for (const item of fallback) {
    if (picked.length >= count) break;
    if (item !== target && !picked.includes(item)) picked.push(item);
  }
  return picked.slice(0, count);
}

export function distractorPoolFromWords(words: readonly { hindi: string }[]): string[] {
  const set = new Set<string>();
  for (const word of words) {
    for (const akshara of splitAksharas(word.hindi)) set.add(akshara);
  }
  return [...set];
}
