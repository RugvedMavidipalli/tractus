export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface ReviewState { box: number; dueAt: number }

const DAY_MS = 24 * 60 * 60 * 1000;

/** Leitner boxes: box N (1-indexed) reviews again after this many days. */
export const BOX_INTERVAL_DAYS = [1, 2, 4, 8, 16, 32] as const;
export const MIN_BOX = 1;
export const MAX_BOX = BOX_INTERVAL_DAYS.length;

function nextBox(box: number, rating: Rating): number {
  switch (rating) {
    case 'again': return MIN_BOX;
    case 'hard': return Math.max(MIN_BOX, box - 1);
    case 'good': return Math.min(MAX_BOX, box + 1);
    case 'easy': return Math.min(MAX_BOX, box + 2);
  }
}

export function initialReviewState(now = Date.now()): ReviewState {
  return { box: MIN_BOX, dueAt: now };
}

export function nextReviewState(current: Pick<ReviewState, 'box'>, rating: Rating, now = Date.now()): ReviewState {
  const box = nextBox(current.box, rating);
  return { box, dueAt: now + BOX_INTERVAL_DAYS[box - 1] * DAY_MS };
}

export function isDue(state: Pick<ReviewState, 'dueAt'>, now = Date.now()): boolean {
  return state.dueAt <= now;
}
