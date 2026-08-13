'use client';
import { useState } from 'react';
import { Brain, ChevronLeft, ChevronRight, Download, Filter, ListChecks, MoreHorizontal, Pencil, Star, Trash2, X } from 'lucide-react';
import Box from '@mui/material/Box'; import Button from '@mui/material/Button'; import Checkbox from '@mui/material/Checkbox'; import Dialog from '@mui/material/Dialog'; import FormControl from '@mui/material/FormControl'; import IconButton from '@mui/material/IconButton'; import ListItemText from '@mui/material/ListItemText'; import Menu from '@mui/material/Menu'; import MenuItem from '@mui/material/MenuItem'; import Select from '@mui/material/Select'; import Stack from '@mui/material/Stack'; import TextField from '@mui/material/TextField'; import Typography from '@mui/material/Typography';
import type { SelectChangeEvent } from '@mui/material/Select';
import { cardTopic, cardsToCsv, cardsToJson, filterByTopics, listTopics } from '@/lib/review-cards';
import { isDue, type Rating } from '@/lib/spaced-repetition';
import { useReviewCardStore, type ReviewCard } from '@/store/review-store';
import { useTreeStore } from '@/store/tree-store';

const ratings: Array<{ value: Rating; label: string; color: 'error' | 'warning' | 'primary' | 'success' }> = [
  { value: 'again', label: 'Again', color: 'error' },
  { value: 'hard', label: 'Hard', color: 'warning' },
  { value: 'good', label: 'Good', color: 'primary' },
  { value: 'easy', label: 'Easy', color: 'success' },
];

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// `onClose` also signals "modal due-review session": in that mode `cards` is the
// live due queue, which shrinks in place as cards are rated, so we deliberately
// don't auto-advance the index — the next due card slides into the same slot.
// Without `onClose` this is an embedded browse-everything panel where rating a
// card doesn't remove it from the set, so we advance the index ourselves.
export function ReviewSession({ cards, onRate, onClose }: { cards: ReviewCard[]; onRate(cardId: string, rating: Rating): void; onClose?(): void }) {
  const nodes = useTreeStore(s => s.nodes);
  const toggleFavorite = useReviewCardStore(s => s.toggleFavorite);
  const updateCard = useReviewCardStore(s => s.updateCard);
  const deleteCard = useReviewCardStore(s => s.deleteCard);

  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [dueOnly, setDueOnly] = useState(false);
  const [topicMenuOpen, setTopicMenuOpen] = useState(false);
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);
  const [exportAnchor, setExportAnchor] = useState<HTMLElement | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [editing, setEditing] = useState<ReviewCard | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const topics = listTopics(cards, nodes);
  const byTopic = filterByTopics(cards, nodes, selectedTopics);
  const filteredCards = dueOnly ? byTopic.filter(c => isDue(c)) : byTopic;
  const total = filteredCards.length;
  const safeIndex = total === 0 ? 0 : Math.min(index, total - 1);
  const card = filteredCards[safeIndex];

  // Reset the flip state whenever the displayed card changes (nav, rating, or
  // filter change) — adjusted during render rather than an effect, per React's
  // guidance for deriving state from a prop/computed value change.
  const [shownCardId, setShownCardId] = useState(card?.id);
  if (card?.id !== shownCardId) {
    setShownCardId(card?.id);
    if (revealed) setRevealed(false);
  }

  const handleTopicsChange = (e: SelectChangeEvent<string[]>) => {
    const value = e.target.value;
    setSelectedTopics(typeof value === 'string' ? value.split(',') : value);
    setIndex(0);
  };

  const handleRate = (rating: Rating) => {
    if (!card) return;
    onRate(card.id, rating);
    if (!onClose && total > 1) setIndex(i => Math.min(i + 1, total - 1));
  };

  const openEdit = (c: ReviewCard) => { setEditing(c); setEditQuestion(c.question); setEditAnswer(c.answer); };
  const saveEdit = () => {
    if (!editing || !editQuestion.trim() || !editAnswer.trim()) return;
    updateCard(editing.id, { question: editQuestion.trim(), answer: editAnswer.trim() });
    setEditing(null);
  };

  const doExport = (format: 'json' | 'csv') => {
    const content = format === 'json' ? cardsToJson(filteredCards) : cardsToCsv(filteredCards);
    download(`flashcards.${format}`, content, format === 'json' ? 'application/json' : 'text/csv');
    setExportAnchor(null);
  };

  const content = (
    <Box sx={{ position: 'relative', height: '100%', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1.5, px: { xs: 2.5, sm: 4 }, py: 2.5, flexShrink: 0, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 200 }} disabled={topics.length === 0}>
          <Select
            multiple
            displayEmpty
            open={topicMenuOpen}
            onOpen={() => setTopicMenuOpen(true)}
            onClose={() => setTopicMenuOpen(false)}
            value={selectedTopics}
            onChange={handleTopicsChange}
            renderValue={selected => (selected.length === 0 ? 'Select topics…' : `${selected.length} topic${selected.length === 1 ? '' : 's'} selected`)}
            sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}
          >
            {topics.map(t => (
              <MenuItem key={t} value={t}>
                <Checkbox size="small" checked={selectedTopics.includes(t)} />
                <ListItemText primary={t} />
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconButton aria-label="More options" onClick={e => setMoreAnchor(e.currentTarget)} sx={{ bgcolor: 'background.paper', border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}><MoreHorizontal size={18} /></IconButton>
          <Menu anchorEl={moreAnchor} open={Boolean(moreAnchor)} onClose={() => setMoreAnchor(null)}>
            <MenuItem onClick={() => { setDueOnly(v => !v); setIndex(0); }}>
              <Checkbox size="small" checked={dueOnly} sx={{ mr: 1, p: 0 }} /> Due cards only
            </MenuItem>
            {onClose && <MenuItem onClick={onClose}>Close</MenuItem>}
          </Menu>
          {onClose && <IconButton aria-label="Close review session" onClick={onClose} sx={{ bgcolor: 'background.paper', border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}><X size={18} /></IconButton>}
        </Stack>
      </Stack>
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', px: { xs: 2.5, sm: 4 }, overflowY: 'auto' }}>
        {card ? (
          <Stack spacing={3} sx={{ width: '100%', maxWidth: 560 }}>
            <Box sx={{ position: 'relative' }}>
              <Box
                role="button"
                tabIndex={0}
                onClick={() => setRevealed(v => !v)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRevealed(v => !v); } }}
                aria-label={revealed ? 'Card answer, click to show question' : 'Card question, click to reveal answer'}
                sx={{ font: 'inherit', textAlign: 'center', cursor: 'pointer', borderRadius: 4, border: 1, borderColor: 'divider', bgcolor: 'background.paper', boxShadow: 3, p: { xs: 3, sm: 5 }, minHeight: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}
              >
                <Typography variant="overline" color="text.secondary" sx={{ fontSize: '0.65rem', letterSpacing: '.1em' }}>{revealed ? 'Answer' : 'Question'}</Typography>
                <Typography variant="h5" sx={{ fontWeight: 600, lineHeight: 1.4 }}>{revealed ? card.answer : card.question}</Typography>
                {!revealed && <Typography variant="caption" color="text.secondary">Click to flip</Typography>}
              </Box>
              <Stack direction="row" spacing={0.5} sx={{ position: 'absolute', top: 12, right: 12 }}>
                <IconButton size="small" color={card.favorite ? 'warning' : 'default'} aria-label={card.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={e => { e.stopPropagation(); toggleFavorite(card.id); }}><Star size={16} fill={card.favorite ? 'currentColor' : 'none'} /></IconButton>
                <IconButton size="small" aria-label="Edit card" onClick={e => { e.stopPropagation(); openEdit(card); }}><Pencil size={16} /></IconButton>
              </Stack>
            </Box>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'center' }}>
              <IconButton size="small" disabled={safeIndex <= 0} onClick={() => setIndex(i => Math.max(0, i - 1))} aria-label="Previous card"><ChevronLeft size={18} /></IconButton>
              <Typography variant="body2" color="text.secondary">{safeIndex + 1} of {total}</Typography>
              <IconButton size="small" disabled={safeIndex >= total - 1} onClick={() => setIndex(i => Math.min(total - 1, i + 1))} aria-label="Next card"><ChevronRight size={18} /></IconButton>
            </Stack>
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
            <Typography variant="h6" sx={{ fontWeight: 700 }}>{cards.length === 0 ? 'No cards yet' : 'No cards match this filter'}</Typography>
            <Typography variant="body2" color="text.secondary">{cards.length === 0 ? 'Generate cards from your branches to start reviewing.' : 'Try a different topic or clear the filter.'}</Typography>
            {(selectedTopics.length > 0 || dueOnly) && <Button variant="outlined" onClick={() => { setSelectedTopics([]); setDueOnly(false); }}>Clear filters</Button>}
            {onClose && <Button variant="outlined" onClick={onClose}>Close</Button>}
          </Stack>
        )}
      </Box>
      <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'center', flexWrap: 'wrap', px: 2, py: 2, flexShrink: 0, borderTop: 1, borderColor: 'divider' }}>
        <Button size="small" variant="text" startIcon={<Filter size={14} />} onClick={() => setTopicMenuOpen(true)}>Filter Topics</Button>
        <Button size="small" variant="text" startIcon={<ListChecks size={14} />} onClick={() => setManageOpen(true)}>Manage Cards</Button>
        <Button size="small" variant="text" startIcon={<Download size={14} />} onClick={e => setExportAnchor(e.currentTarget)} disabled={filteredCards.length === 0}>Export</Button>
        <Menu anchorEl={exportAnchor} open={Boolean(exportAnchor)} onClose={() => setExportAnchor(null)}>
          <MenuItem onClick={() => doExport('json')}>Export as JSON</MenuItem>
          <MenuItem onClick={() => doExport('csv')}>Export as CSV</MenuItem>
        </Menu>
      </Stack>

      <Dialog open={manageOpen} onClose={() => setManageOpen(false)} fullWidth maxWidth="sm" aria-label="Manage cards">
        <Box sx={{ p: 3 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Manage cards ({filteredCards.length})</Typography>
            <IconButton size="small" onClick={() => setManageOpen(false)} aria-label="Close manage cards"><X size={16} /></IconButton>
          </Stack>
          <Stack spacing={1} sx={{ maxHeight: 400, overflowY: 'auto' }}>
            {filteredCards.length === 0 && <Typography variant="body2" color="text.secondary">No cards in this set.</Typography>}
            {filteredCards.map(c => (
              <Stack key={c.id} direction="row" spacing={1} sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 2, p: 1.25 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{c.question}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{c.answer}</Typography>
                  {cardTopic(c, nodes) && <Typography variant="caption" color="primary">{cardTopic(c, nodes)}</Typography>}
                </Box>
                <IconButton size="small" color={c.favorite ? 'warning' : 'default'} aria-label={c.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={() => toggleFavorite(c.id)}><Star size={14} fill={c.favorite ? 'currentColor' : 'none'} /></IconButton>
                <IconButton size="small" aria-label="Edit card" onClick={() => openEdit(c)}><Pencil size={14} /></IconButton>
                <IconButton size="small" aria-label="Delete card" onClick={() => deleteCard(c.id)}><Trash2 size={14} /></IconButton>
              </Stack>
            ))}
          </Stack>
        </Box>
      </Dialog>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="xs" aria-label="Edit card">
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Edit card</Typography>
          <Stack spacing={2}>
            <TextField label="Question" multiline value={editQuestion} onChange={e => setEditQuestion(e.target.value)} fullWidth />
            <TextField label="Answer" multiline value={editAnswer} onChange={e => setEditAnswer(e.target.value)} fullWidth />
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="contained" onClick={saveEdit} disabled={!editQuestion.trim() || !editAnswer.trim()}>Save</Button>
            </Stack>
          </Stack>
        </Box>
      </Dialog>
    </Box>
  );

  if (onClose) return <Dialog fullScreen open onClose={onClose} aria-label="Review session">{content}</Dialog>;
  return content;
}
