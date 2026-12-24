export interface SrsCard {
  id: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lapses: number;
  seen: number;
  correct: number;
  wrong: number;
}

export function createCard(id: string, now = Date.now()): SrsCard {
  return {
    id,
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    lapses: 0,
    seen: 0,
    correct: 0,
    wrong: 0,
  };
}

/** Simplified SM-2. quality 0-5. */
export function reviewCard(card: SrsCard, quality: number, now = Date.now()): SrsCard {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  const next: SrsCard = {
    ...card,
    seen: card.seen + 1,
    correct: card.correct + (q >= 3 ? 1 : 0),
    wrong: card.wrong + (q < 3 ? 1 : 0),
  };

  if (q < 3) {
    next.repetitions = 0;
    next.intervalDays = 0;
    next.lapses = card.lapses + 1;
    next.ease = Math.max(1.3, card.ease - 0.2);
    next.dueAt = now + 10 * 60 * 1000;
    return next;
  }

  next.repetitions = card.repetitions + 1;
  if (next.repetitions === 1) next.intervalDays = 1;
  else if (next.repetitions === 2) next.intervalDays = 3;
  else next.intervalDays = Math.round(card.intervalDays * card.ease);

  next.ease = Math.max(1.3, card.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  next.dueAt = now + next.intervalDays * 24 * 60 * 60 * 1000;
  return next;
}

export function masteryLevel(card: SrsCard | undefined): 0 | 1 | 2 | 3 | 4 {
  if (!card || card.seen === 0) return 0;
  const acc = card.correct / Math.max(1, card.seen);
  if (card.repetitions >= 5 && acc >= 0.9) return 4;
  if (card.repetitions >= 3 && acc >= 0.8) return 3;
  if (card.repetitions >= 1 && acc >= 0.6) return 2;
  return 1;
}

export function dueCards(cards: Record<string, SrsCard>, now = Date.now()): SrsCard[] {
  return Object.values(cards)
    .filter((card) => card.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt || a.ease - b.ease);
}

export function weakestIds(cards: Record<string, SrsCard>, limit: number): string[] {
  return Object.values(cards)
    .slice()
    .sort((a, b) => {
      const accA = a.correct / Math.max(1, a.seen);
      const accB = b.correct / Math.max(1, b.seen);
      return accA - accB || b.wrong - a.wrong;
    })
    .slice(0, limit)
    .map((card) => card.id);
}
