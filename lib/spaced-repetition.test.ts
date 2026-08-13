import { describe, expect, it } from 'vitest';
import { BOX_INTERVAL_DAYS, MAX_BOX, MIN_BOX, initialReviewState, isDue, nextReviewState } from './spaced-repetition';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = 1_700_000_000_000;

describe('initialReviewState', () => {
  it('starts a new card in box 1, due immediately', () => {
    expect(initialReviewState(NOW)).toEqual({ box: MIN_BOX, dueAt: NOW });
  });
});

describe('nextReviewState', () => {
  it('resets to box 1 on "again"', () => {
    expect(nextReviewState({ box: 4 }, 'again', NOW)).toEqual({ box: 1, dueAt: NOW + BOX_INTERVAL_DAYS[0] * DAY_MS });
  });

  it('demotes one box on "hard", floored at box 1', () => {
    expect(nextReviewState({ box: 3 }, 'hard', NOW).box).toBe(2);
    expect(nextReviewState({ box: 1 }, 'hard', NOW).box).toBe(1);
  });

  it('promotes one box on "good", capped at MAX_BOX', () => {
    expect(nextReviewState({ box: 2 }, 'good', NOW).box).toBe(3);
    expect(nextReviewState({ box: MAX_BOX }, 'good', NOW).box).toBe(MAX_BOX);
  });

  it('promotes two boxes on "easy", capped at MAX_BOX', () => {
    expect(nextReviewState({ box: 1 }, 'easy', NOW).box).toBe(3);
    expect(nextReviewState({ box: MAX_BOX - 1 }, 'easy', NOW).box).toBe(MAX_BOX);
    expect(nextReviewState({ box: MAX_BOX }, 'easy', NOW).box).toBe(MAX_BOX);
  });

  it('computes dueAt from the interval of the resulting box', () => {
    const state = nextReviewState({ box: 1 }, 'good', NOW);
    expect(state.dueAt).toBe(NOW + BOX_INTERVAL_DAYS[1] * DAY_MS);
  });
});

describe('isDue', () => {
  it('is due when dueAt has passed', () => {
    expect(isDue({ dueAt: NOW - 1 }, NOW)).toBe(true);
    expect(isDue({ dueAt: NOW }, NOW)).toBe(true);
  });
  it('is not due when dueAt is in the future', () => {
    expect(isDue({ dueAt: NOW + 1 }, NOW)).toBe(false);
  });
});
