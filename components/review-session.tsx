'use client';
import { useState } from 'react';
import { Brain, X } from 'lucide-react';
import Box from '@mui/material/Box'; import Button from '@mui/material/Button'; import Dialog from '@mui/material/Dialog'; import IconButton from '@mui/material/IconButton'; import LinearProgress from '@mui/material/LinearProgress'; import Stack from '@mui/material/Stack'; import Typography from '@mui/material/Typography';
import type { Rating } from '@/lib/spaced-repetition';
import type { ReviewCard } from '@/store/review-store';

const ratings: Array<{ value: Rating; label: string; color: 'error' | 'warning' | 'primary' | 'success' }> = [
  { value: 'again', label: 'Again', color: 'error' },
  { value: 'hard', label: 'Hard', color: 'warning' },
  { value: 'good', label: 'Good', color: 'primary' },
  { value: 'easy', label: 'Easy', color: 'success' },
];

export function ReviewSession({ cards, onRate, onClose }: { cards: ReviewCard[]; onRate(cardId: string, rating: Rating): void; onClose(): void }) {
  // Snapshot the due queue once: `cards` is recomputed live from the store and shrinks
  // as soon as a card is rated (its dueAt moves into the future), which would otherwise
  // race with `index` and skip cards. Indexing into a fixed local copy keeps the queue stable.
  const [queue] = useState(() => cards);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = queue[index];

  const handleRate = (rating: Rating) => {
    if (!card) return;
    onRate(card.id, rating);
    if (index + 1 >= queue.length) { onClose(); return; }
    setIndex(i => i + 1);
    setRevealed(false);
  };

  return <Dialog fullScreen open onClose={onClose} aria-label="Review session">
    <Box sx={{ position: 'relative', height: '100%', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: { xs: 2.5, sm: 4 }, py: 2.5, flexShrink: 0 }}>
        <Box>
          <Typography variant="overline" color="primary" sx={{ fontSize: '0.65rem', letterSpacing: '.1em' }}>Review session</Typography>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>{card ? `Card ${index + 1} of ${queue.length}` : 'All caught up'}</Typography>
        </Box>
        <IconButton aria-label="Close review session" onClick={onClose} sx={{ bgcolor: 'background.paper', border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}><X size={18} /></IconButton>
      </Stack>
      <LinearProgress variant="determinate" value={queue.length ? (index / queue.length) * 100 : 100} sx={{ height: 3, flexShrink: 0 }} />
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', px: { xs: 2.5, sm: 4 }, overflowY: 'auto' }}>
        {card ? (
          <Stack spacing={3} sx={{ width: '100%', maxWidth: 560 }}>
            <Box
              component="button"
              onClick={() => setRevealed(v => !v)}
              aria-label={revealed ? 'Card answer, click to show question' : 'Card question, click to reveal answer'}
              sx={{ font: 'inherit', textAlign: 'left', cursor: 'pointer', borderRadius: 4, border: 1, borderColor: 'divider', bgcolor: 'background.paper', boxShadow: 3, p: { xs: 3, sm: 5 }, minHeight: 220, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2 }}
            >
              <Typography variant="overline" color="text.secondary" sx={{ fontSize: '0.65rem', letterSpacing: '.1em' }}>{revealed ? 'Answer' : 'Question'}</Typography>
              <Typography variant="h5" sx={{ fontWeight: 600, lineHeight: 1.4 }}>{revealed ? card.answer : card.question}</Typography>
              {!revealed && <Typography variant="caption" color="text.secondary">Click to reveal the answer</Typography>}
            </Box>
            {revealed ? (
              <Stack direction="row" spacing={1.5}>
                {ratings.map(r => <Button key={r.value} fullWidth variant="outlined" color={r.color} onClick={() => handleRate(r.value)}>{r.label}</Button>)}
              </Stack>
            ) : (
              <Button variant="contained" size="large" onClick={() => setRevealed(true)}>Show answer</Button>
            )}
          </Stack>
        ) : (
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
            <Brain size={40} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Nothing due right now</Typography>
            <Typography variant="body2" color="text.secondary">Come back later, or generate more cards from your branches.</Typography>
            <Button variant="outlined" onClick={onClose}>Close</Button>
          </Stack>
        )}
      </Box>
    </Box>
  </Dialog>;
}
