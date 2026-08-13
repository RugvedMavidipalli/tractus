'use client';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { initialReviewState, nextReviewState, type Rating } from '@/lib/spaced-repetition';

// TODO(backend): this is localStorage-only. Once the accounts/backend session lands a
// real User -> Sessions -> Branches model, migrate card + schedule state to be per-user
// and server-persisted instead of this client-only zustand store.
export interface ReviewCard {
  id: string;
  nodeId: string;
  question: string;
  answer: string;
  createdAt: number;
  box: number;
  dueAt: number;
  lastReviewedAt?: number;
  favorite?: boolean;
}

interface ReviewCardState {
  cards: Record<string, ReviewCard>;
  hydrated: boolean;
  setHydrated(v: boolean): void;
  addCard(nodeId: string, draft: { question: string; answer: string }): string;
  rate(cardId: string, rating: Rating): void;
  toggleFavorite(cardId: string): void;
  updateCard(cardId: string, patch: { question: string; answer: string }): void;
  deleteCard(cardId: string): void;
}

const uid = () => crypto.randomUUID();

export const useReviewCardStore = create<ReviewCardState>()(persist((set) => ({
  cards: {},
  hydrated: false,
  setHydrated: (hydrated) => set({ hydrated }),
  addCard: (nodeId, draft) => {
    const id = uid();
    const t = Date.now();
    const { box, dueAt } = initialReviewState(t);
    set(s => ({ cards: { ...s.cards, [id]: { id, nodeId, question: draft.question, answer: draft.answer, createdAt: t, box, dueAt } } }));
    return id;
  },
  rate: (cardId, rating) => set(s => {
    const card = s.cards[cardId];
    if (!card) return s;
    const next = nextReviewState({ box: card.box }, rating);
    return { cards: { ...s.cards, [cardId]: { ...card, box: next.box, dueAt: next.dueAt, lastReviewedAt: Date.now() } } };
  }),
  toggleFavorite: (cardId) => set(s => {
    const card = s.cards[cardId];
    if (!card) return s;
    return { cards: { ...s.cards, [cardId]: { ...card, favorite: !card.favorite } } };
  }),
  updateCard: (cardId, patch) => set(s => {
    const card = s.cards[cardId];
    if (!card) return s;
    return { cards: { ...s.cards, [cardId]: { ...card, question: patch.question, answer: patch.answer } } };
  }),
  deleteCard: (cardId) => set(s => {
    const cards = { ...s.cards };
    delete cards[cardId];
    return { cards };
  }),
}), { name: 'tractus-review-cards-v1', version: 1, storage: createJSONStorage(() => localStorage), partialize: ({ cards }) => ({ cards }), onRehydrateStorage: () => state => state?.setHydrated(true) }));

export function dueCards(cards: Record<string, ReviewCard>, now = Date.now()): ReviewCard[] {
  return Object.values(cards).filter(c => c.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
}
