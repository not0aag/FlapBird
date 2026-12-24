import { createCard, type SrsCard } from "../learning/srs";

export const SAVE_VERSION = 2;
export const SAVE_KEY = "akshara-quest-save-v2";

export type GameMode = "learning" | "arcade" | "daily" | "review";

export interface Settings {
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  muted: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  colorBlind: boolean;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  mode: GameMode;
  category: string;
  date: string;
}

export interface DailyState {
  date: string;
  bestScore: number;
  streak: number;
  lastPlayed: string | null;
  completed: boolean;
}

export interface Stats {
  wordsLearned: number;
  runs: number;
  bestCombo: number;
  bestScore: number;
  lettersCorrect: number;
  lettersWrong: number;
  streakDays: number;
  lastPlayDate: string | null;
}

export interface SaveData {
  version: number;
  coins: number;
  unlockedSkins: string[];
  selectedSkin: string;
  settings: Settings;
  mastery: Record<string, SrsCard>;
  aksharaMastery: Record<string, SrsCard>;
  leaderboards: LeaderboardEntry[];
  daily: DailyState;
  stats: Stats;
  achievements: string[];
  seenWords: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  musicVolume: 0.45,
  sfxVolume: 0.7,
  voiceVolume: 0.9,
  muted: false,
  reducedMotion: false,
  highContrast: false,
  colorBlind: false,
};

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    coins: 0,
    unlockedSkins: ["classic"],
    selectedSkin: "classic",
    settings: { ...DEFAULT_SETTINGS },
    mastery: {},
    aksharaMastery: {},
    leaderboards: [],
    daily: {
      date: "",
      bestScore: 0,
      streak: 0,
      lastPlayed: null,
      completed: false,
    },
    stats: {
      wordsLearned: 0,
      runs: 0,
      bestCombo: 0,
      bestScore: 0,
      lettersCorrect: 0,
      lettersWrong: 0,
      streakDays: 0,
      lastPlayDate: null,
    },
    achievements: [],
    seenWords: [],
  };
}

export function migrateSave(raw: unknown): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Partial<SaveData> & { version?: number };
  const version = data.version ?? 1;

  const merged: SaveData = {
    ...base,
    ...data,
    version: SAVE_VERSION,
    settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) },
    stats: { ...base.stats, ...(data.stats ?? {}) },
    daily: { ...base.daily, ...(data.daily ?? {}) },
    unlockedSkins: data.unlockedSkins?.length ? data.unlockedSkins : ["classic"],
    mastery: data.mastery ?? {},
    aksharaMastery: data.aksharaMastery ?? {},
    leaderboards: Array.isArray(data.leaderboards) ? data.leaderboards : [],
    achievements: Array.isArray(data.achievements) ? data.achievements : [],
    seenWords: Array.isArray(data.seenWords) ? data.seenWords : [],
  };

  if (version < 2) {
    merged.version = SAVE_VERSION;
    if (!merged.unlockedSkins.includes("classic")) merged.unlockedSkins.unshift("classic");
  }

  for (const [id, card] of Object.entries(merged.mastery)) {
    merged.mastery[id] = { ...createCard(id), ...card, id };
  }
  return merged;
}

export function loadSave(storage: Pick<Storage, "getItem"> = localStorage): SaveData {
  try {
    const raw = storage.getItem(SAVE_KEY) ?? storage.getItem("akshara-quest-save-v1");
    if (!raw) return defaultSave();
    return migrateSave(JSON.parse(raw) as unknown);
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData, storage: Pick<Storage, "setItem"> = localStorage): void {
  storage.setItem(SAVE_KEY, JSON.stringify({ ...data, version: SAVE_VERSION }));
}

export function exportSave(data: SaveData): string {
  return JSON.stringify(data, null, 2);
}

export function importSave(json: string): SaveData {
  return migrateSave(JSON.parse(json) as unknown);
}

export function recordLeaderboard(save: SaveData, entry: LeaderboardEntry, limit = 10): SaveData {
  const same = save.leaderboards.filter(
    (row) => row.mode === entry.mode && row.category === entry.category,
  );
  const others = save.leaderboards.filter(
    (row) => !(row.mode === entry.mode && row.category === entry.category),
  );
  const next = [...same, entry].sort((a, b) => b.score - a.score).slice(0, limit);
  return { ...save, leaderboards: [...others, ...next] };
}

export function bumpDailyStreak(save: SaveData, today: string, score: number): SaveData {
  const daily = { ...save.daily };
  if (daily.date !== today) {
    const yesterday = previousDay(today);
    daily.streak = daily.lastPlayed === yesterday ? daily.streak + 1 : 1;
    daily.date = today;
    daily.bestScore = score;
    daily.completed = true;
    daily.lastPlayed = today;
  } else {
    daily.bestScore = Math.max(daily.bestScore, score);
    daily.completed = true;
    daily.lastPlayed = today;
  }
  return { ...save, daily };
}

function previousDay(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export const SKINS = [
  { id: "classic", name: "Classic", hindi: "क्लासिक", cost: 0, trail: "#f4efe4" },
  { id: "peacock", name: "Peacock", hindi: "मोर", cost: 40, trail: "#1fa2a6" },
  { id: "parrot", name: "Parrot", hindi: "तोता", cost: 40, trail: "#3cb44b" },
  { id: "owl", name: "Owl", hindi: "उल्लू", cost: 55, trail: "#c4a574" },
  { id: "sparrow", name: "Sparrow", hindi: "गौरैया", cost: 35, trail: "#b07a4a" },
  { id: "golden", name: "Golden", hindi: "सुनहरा", cost: 120, trail: "#f0c14a" },
  { id: "holi", name: "Holi", hindi: "होली", cost: 90, trail: "#e85d75" },
] as const;

export const ACHIEVEMENTS: { id: string; title: string; hint: string }[] = [
  { id: "first-word", title: "First Word", hint: "Complete your first Hindi word" },
  { id: "ten-streak", title: "Letter Streak", hint: "Reach a 10-letter combo" },
  { id: "perfect-word", title: "Perfect Spelling", hint: "Finish a word with no mistakes" },
  { id: "daily-done", title: "Daily Flyer", hint: "Finish a daily challenge" },
  { id: "collector", title: "Word Collector", hint: "See 25 different words" },
  { id: "polyglot", title: "Akshara Scholar", hint: "Learn 50 words" },
  { id: "close-call", title: "Close Call", hint: "Skim a pipe edge" },
  { id: "skin-unlock", title: "New Feathers", hint: "Unlock a bird skin" },
];
