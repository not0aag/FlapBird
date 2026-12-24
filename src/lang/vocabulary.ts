import { splitAksharas } from "./akshara";

export type AudioStatus = "recorded" | "akshara-only" | "missing";

export interface VocabEntry {
  id: string;
  category: string;
  english: string;
  hindi: string;
  transliteration: string;
  aksharas: string[];
  image: string | null;
  audio: string | null;
  audioStatus: AudioStatus;
  difficulty: 1 | 2 | 3;
}

export interface VocabularyFile {
  version: number;
  categories: { id: string; label: string; hindi: string }[];
  words: VocabEntry[];
}

export interface VocabIssue {
  id: string;
  message: string;
}

export function validateEntry(entry: VocabEntry): VocabIssue[] {
  const issues: VocabIssue[] = [];
  const required: (keyof VocabEntry)[] = [
    "id",
    "category",
    "english",
    "hindi",
    "transliteration",
    "aksharas",
    "audioStatus",
    "difficulty",
  ];
  for (const key of required) {
    if (entry[key] === undefined || entry[key] === null || entry[key] === "") {
      issues.push({ id: entry.id ?? "unknown", message: `Missing field ${key}` });
    }
  }
  if (entry.aksharas?.join("") !== entry.hindi) {
    issues.push({
      id: entry.id,
      message: `aksharas.join("") !== hindi (${entry.aksharas?.join("·")} vs ${entry.hindi})`,
    });
  }
  const expected = splitAksharas(entry.hindi);
  if (entry.aksharas && expected.join("|") !== entry.aksharas.join("|")) {
    issues.push({
      id: entry.id,
      message: `aksharas do not match segmenter: ${entry.aksharas.join("·")} vs ${expected.join("·")}`,
    });
  }
  if (entry.audioStatus === "recorded" && !entry.audio) {
    issues.push({ id: entry.id, message: "recorded audioStatus requires an audio path" });
  }
  if (entry.audioStatus !== "recorded" && entry.audio) {
    issues.push({ id: entry.id, message: "audio path present but status is not recorded" });
  }
  return issues;
}

export function wordsForCategory(words: VocabEntry[], category: string | "all"): VocabEntry[] {
  if (category === "all") return words;
  return words.filter((word) => word.category === category);
}

export async function loadVocabulary(url = "./data/vocabulary.json"): Promise<VocabularyFile> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load vocabulary (${response.status})`);
  }
  return (await response.json()) as VocabularyFile;
}
