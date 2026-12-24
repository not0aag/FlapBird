/**
 * Devanagari akshara (orthographic syllable / grapheme cluster) segmentation.
 *
 * Convention used throughout the game:
 * - Combining marks stay attached to their base: बिल्ली → बि · ल्ली
 * - Virama-linked conjuncts stay together: द्राक्षा → द्रा · क्षा
 * - A trailing consonant + virama is its own cluster: आम्रम् → आ · म्र · म्
 * - Independent vowels are clusters of their own: आम → आ · म
 *
 * Intl.Segmenter with granularity "grapheme" matches this convention for Hindi.
 * A hand-written fallback covers environments without Segmenter.
 */

const VIRAMA = "\u094D";
const NUKTA = "\u093C";
const ANUSVARA = "\u0902";
const CHANDRABINDU = "\u0901";
const VISARGA = "\u0903";

const INDEPENDENT_VOWELS = new Set([
  "अ",
  "आ",
  "इ",
  "ई",
  "उ",
  "ऊ",
  "ऋ",
  "ॠ",
  "ऌ",
  "ए",
  "ऐ",
  "ओ",
  "औ",
  "ऑ",
  "ऍ",
]);

const MATRAS = new Set(["ा", "ि", "ी", "ु", "ू", "ृ", "ॄ", "े", "ै", "ो", "ौ", "ॉ", "ॅ", "ॆ", "ॊ"]);

const SIGNS = new Set([ANUSVARA, CHANDRABINDU, VISARGA, "़"]);

function isConsonant(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  return code >= 0x0915 && code <= 0x0939;
}

function isDevanagari(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  return code >= 0x0900 && code <= 0x097f;
}

export function splitAksharasFallback(text: string): string[] {
  const chars = [...text];
  const clusters: string[] = [];
  let i = 0;

  while (i < chars.length) {
    const ch = chars[i] as string;
    if (!isDevanagari(ch) && ch !== NUKTA) {
      clusters.push(ch);
      i += 1;
      continue;
    }

    let cluster = ch;
    i += 1;

    if (chars[i] === NUKTA) {
      cluster += NUKTA;
      i += 1;
    }

    if (INDEPENDENT_VOWELS.has(ch)) {
      while (i < chars.length && SIGNS.has(chars[i] as string)) {
        cluster += chars[i];
        i += 1;
      }
      clusters.push(cluster);
      continue;
    }

    if (isConsonant(ch) || ch === NUKTA) {
      while (i < chars.length && chars[i] === VIRAMA) {
        cluster += VIRAMA;
        i += 1;
        if (i < chars.length && isConsonant(chars[i] as string)) {
          cluster += chars[i];
          i += 1;
          if (chars[i] === NUKTA) {
            cluster += NUKTA;
            i += 1;
          }
        } else {
          break;
        }
      }
      if (i < chars.length && MATRAS.has(chars[i] as string)) {
        cluster += chars[i];
        i += 1;
      }
      while (i < chars.length && SIGNS.has(chars[i] as string)) {
        cluster += chars[i];
        i += 1;
      }
      clusters.push(cluster);
      continue;
    }

    clusters.push(cluster);
  }

  return clusters.filter((part) => part.length > 0);
}

export function splitAksharas(text: string): string[] {
  if (!text) return [];
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("hi", { granularity: "grapheme" });
    return [...segmenter.segment(text)].map((part) => part.segment);
  }
  return splitAksharasFallback(text);
}

export function joinAksharas(parts: readonly string[]): string {
  return parts.join("");
}

export function aksharaCount(text: string): number {
  return splitAksharas(text).length;
}

const MATRA_TO_VOWEL: Record<string, string> = {
  "ा": "आ",
  "ि": "इ",
  "ी": "ई",
  "ु": "उ",
  "ू": "ऊ",
  "ृ": "ऋ",
  "े": "ए",
  "ै": "ऐ",
  "ो": "ओ",
  "ौ": "औ",
};

export function baseLetter(akshara: string): string {
  const chars = [...akshara];
  return chars[0] ?? akshara;
}

export function matraOf(akshara: string): string | null {
  for (const ch of akshara) {
    if (MATRAS.has(ch)) return ch;
  }
  return null;
}

export function vowelHint(akshara: string): string | null {
  const matra = matraOf(akshara);
  if (matra) return MATRA_TO_VOWEL[matra] ?? null;
  if (INDEPENDENT_VOWELS.has(akshara[0] ?? "")) return akshara[0] ?? null;
  return null;
}

export { VIRAMA, NUKTA, ANUSVARA, CHANDRABINDU, VISARGA, MATRAS, INDEPENDENT_VOWELS };
