import { describe, expect, it } from "vitest";
import { createCard, dueCards, masteryLevel, reviewCard } from "../src/learning/srs";
import { defaultSave, migrateSave, recordLeaderboard } from "../src/progress/save";

describe("spaced repetition", () => {
  it("schedules a successful review into the future", () => {
    const now = 1_700_000_000_000;
    const card = reviewCard(createCard("animals-cat", now), 5, now);
    expect(card.repetitions).toBe(1);
    expect(card.intervalDays).toBe(1);
    expect(card.dueAt).toBeGreaterThan(now);
    expect(masteryLevel(card)).toBeGreaterThan(0);
  });

  it("brings a failed card back quickly", () => {
    const now = 1_700_000_000_000;
    const failed = reviewCard(createCard("बि", now), 1, now);
    expect(failed.repetitions).toBe(0);
    expect(failed.lapses).toBe(1);
    expect(failed.dueAt).toBe(now + 10 * 60 * 1000);
  });

  it("lists due cards first", () => {
    const now = 1000;
    const due = createCard("a", now);
    const later = { ...createCard("b", now), dueAt: now + 99999 };
    expect(dueCards({ a: due, b: later }, now).map((card) => card.id)).toEqual(["a"]);
  });
});

describe("save migration", () => {
  it("fills defaults for empty or legacy saves", () => {
    const migrated = migrateSave({ version: 1, coins: 12 });
    expect(migrated.version).toBe(2);
    expect(migrated.coins).toBe(12);
    expect(migrated.unlockedSkins).toContain("classic");
    expect(migrated.settings.musicVolume).toBeGreaterThan(0);
  });

  it("records a capped leaderboard", () => {
    let save = defaultSave();
    for (let i = 0; i < 12; i += 1) {
      save = recordLeaderboard(save, {
        name: "You",
        score: i,
        mode: "arcade",
        category: "animals",
        date: "2026-12-24",
      });
    }
    const arcade = save.leaderboards.filter((row) => row.mode === "arcade");
    expect(arcade).toHaveLength(10);
    expect(arcade[0]?.score).toBe(11);
  });
});
