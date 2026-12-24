import { LETTER_AUDIO, MATRA_AUDIO } from "./chart";
import { VIRAMA } from "./akshara";

export interface AksharaAudioPlan {
  clips: string[];
  missing: string[];
  complete: boolean;
}

const CONJUNCT_PREFIXES = ["क्ष", "त्र", "ज्ञ", "श्र"] as const;

/**
 * Resolve an akshara to existing letter / matra / halant recordings.
 * Missing nukta or chandrabindu clips are reported rather than substituted.
 */
export function planAksharaAudio(akshara: string): AksharaAudioPlan {
  const clips: string[] = [];
  const missing: string[] = [];
  const chars = [...akshara];
  let i = 0;

  const takeConjunct = (): string | null => {
    const rest = chars.slice(i).join("");
    for (const conjunct of CONJUNCT_PREFIXES) {
      if (rest.startsWith(conjunct)) return conjunct;
    }
    return null;
  };

  while (i < chars.length) {
    const conjunct = takeConjunct();
    if (conjunct) {
      const clip = LETTER_AUDIO[conjunct];
      if (clip) clips.push(clip);
      else missing.push(conjunct);
      i += [...conjunct].length;
      continue;
    }

    const ch = chars[i] as string;
    const next = chars[i + 1];

    if (next === "\u093C") {
      missing.push(ch + next);
      i += 2;
      continue;
    }

    if (LETTER_AUDIO[ch]) {
      clips.push(LETTER_AUDIO[ch] as string);
      i += 1;
      continue;
    }

    if (MATRA_AUDIO[ch]) {
      clips.push(MATRA_AUDIO[ch] as string);
      i += 1;
      continue;
    }

    if (ch === VIRAMA) {
      const halant = MATRA_AUDIO[VIRAMA];
      if (halant) clips.push(halant);
      i += 1;
      continue;
    }

    if (ch === "ँ") {
      missing.push("ँ");
      i += 1;
      continue;
    }

    missing.push(ch);
    i += 1;
  }

  return { clips, missing, complete: missing.length === 0 && clips.length > 0 };
}

export function uniqueAudioPaths(plans: AksharaAudioPlan[]): string[] {
  return [...new Set(plans.flatMap((plan) => plan.clips))];
}
