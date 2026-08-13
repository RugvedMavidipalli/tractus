'use client';
import { useMemo } from 'react';
import { useReviewCardStore } from '@/store/review-store';
import { ReviewSession } from './review-session';

// Embeddable "AI Flashcards" tab content: browses the full card set (not just
// due cards) with topic filtering, favorites, editing, and export. Mount this
// directly inside the tab shell — omitting `onClose` renders it without the
// fullscreen dialog chrome used by the spaced-repetition due-review flow.
export function AiFlashcardsPanel() {
  const cardsRecord = useReviewCardStore(s => s.cards);
  const rate = useReviewCardStore(s => s.rate);
  const cards = useMemo(() => Object.values(cardsRecord), [cardsRecord]);
  return <ReviewSession cards={cards} onRate={rate} />;
}
