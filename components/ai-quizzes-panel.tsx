'use client';
import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Loader2, RotateCcw, SkipForward, Sparkles, X, XCircle } from 'lucide-react';
import Alert from '@mui/material/Alert'; import Box from '@mui/material/Box'; import Button from '@mui/material/Button'; import Card from '@mui/material/Card'; import CardContent from '@mui/material/CardContent'; import Chip from '@mui/material/Chip'; import Stack from '@mui/material/Stack'; import TextField from '@mui/material/TextField'; import Typography from '@mui/material/Typography';
import type { QuizQuestion } from '@/lib/quizzes';

type QuestionStatus = 'correct' | 'incorrect' | 'skipped';

const normalizeAnswer = (value: string) => value.trim().toLocaleLowerCase().replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ');

export interface AiQuizzesPanelProps {
  /** The syllabus/source content quiz questions should be generated from. */
  sourceText: string;
  /** Called when the learner clicks Quit. When omitted, the Quit button is hidden. */
  onQuit?: () => void;
}

export function AiQuizzesPanel({ sourceText, onQuit }: AiQuizzesPanelProps) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [index, setIndex] = useState(0);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [status, setStatus] = useState<Record<number, QuestionStatus>>({});
  const [finished, setFinished] = useState(false);

  const generate = async () => {
    if (!sourceText.trim()) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch('/api/quizzes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceText }) });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message = data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string' ? (data as { error: string }).error : 'Something went wrong generating quiz questions.';
        setError(message);
        setQuestions(null);
        return;
      }
      const payload = data as { questions: QuizQuestion[]; truncated?: boolean };
      setQuestions(payload.questions);
      setTruncated(Boolean(payload.truncated));
      setIndex(0); setInputs({}); setStatus({}); setFinished(false);
    } catch {
      setError('Network error — could not reach the server.');
      setQuestions(null);
    } finally {
      setLoading(false);
    }
  };

  const restart = () => { setIndex(0); setInputs({}); setStatus({}); setFinished(false); };

  const question = questions?.[index];
  const answered = status[index];
  const currentInput = inputs[index] ?? '';

  const checkAnswer = () => {
    if (!question || answered || !currentInput.trim()) return;
    const correct = question.type === 'multiple-choice'
      ? currentInput === question.answer
      : normalizeAnswer(currentInput) === normalizeAnswer(question.answer);
    setStatus(s => ({ ...s, [index]: correct ? 'correct' : 'incorrect' }));
  };

  const goNext = () => {
    if (!questions) return;
    if (index + 1 < questions.length) setIndex(i => i + 1);
    else setFinished(true);
  };
  const goPrevious = () => setIndex(i => Math.max(0, i - 1));
  const skip = () => {
    setStatus(s => (s[index] ? s : { ...s, [index]: 'skipped' }));
    goNext();
  };

  if (!sourceText.trim()) {
    return <EmptyState icon={<Sparkles size={28} />} title="No files yet" body="Upload or paste course material in the Files tab to generate quiz questions." />;
  }

  if (loading) {
    return <EmptyState icon={<Loader2 size={28} className="ai-quizzes-spin" />} title="Generating quiz questions…" body="This can take a few seconds." spin />;
  }

  if (error) {
    return <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 6, px: 3 }}>
      <Alert severity="error" sx={{ maxWidth: 480 }}>{error}</Alert>
      <Button variant="outlined" startIcon={<RotateCcw size={16} />} onClick={() => void generate()}>Try again</Button>
    </Stack>;
  }

  if (!questions) {
    return <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 8, px: 3 }}>
      <Sparkles size={28} />
      <Typography variant="h6" sx={{ fontWeight: 700 }}>Ready to quiz yourself?</Typography>
      <Typography variant="body2" color="text.secondary">Tractus will generate fill-in-the-blank (and some multiple-choice) questions from your uploaded material.</Typography>
      <Button variant="contained" size="large" startIcon={<Sparkles size={16} />} onClick={() => void generate()}>Generate quiz</Button>
    </Stack>;
  }

  if (questions.length === 0) {
    return <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 8, px: 3 }}>
      <EmptyState icon={<Sparkles size={28} />} title="No questions yet" body="Could not generate any questions from that source." />
      <Button variant="outlined" startIcon={<RotateCcw size={16} />} onClick={() => void generate()}>Try again</Button>
    </Stack>;
  }

  if (finished) {
    const correctCount = questions.filter((_, i) => status[i] === 'correct').length;
    return <Stack spacing={2.5} sx={{ alignItems: 'center', textAlign: 'center', py: 6, px: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>Quiz complete</Typography>
      <Typography variant="body1" color="text.secondary">You got {correctCount} of {questions.length} correct.</Typography>
      <Stack direction="row" spacing={1.5}>
        <Button variant="outlined" startIcon={<RotateCcw size={16} />} onClick={restart}>Retry quiz</Button>
        {onQuit && <Button variant="contained" onClick={onQuit}>Done</Button>}
      </Stack>
    </Stack>;
  }

  if (!question) return null;

  return <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', px: { xs: 2, sm: 4 }, py: 3, gap: 3 }}>
    <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 1.5 }}>
      {onQuit
        ? <Button variant="outlined" color="inherit" startIcon={<X size={16} />} onClick={onQuit}>Quit</Button>
        : <Box />}
      <Stack spacing={1} sx={{ alignItems: 'center' }}>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {questions.map((_, i) => {
            const s = status[i];
            const active = i === index;
            return <Box
              key={i}
              component="button"
              onClick={() => setIndex(i)}
              aria-label={`Question ${i + 1}${s ? `, ${s}` : ''}`}
              aria-current={active}
              sx={{
                width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', cursor: 'pointer',
                border: 1.5, borderColor: active ? 'primary.main' : 'divider', fontSize: '0.75rem', fontWeight: 700,
                bgcolor: s === 'correct' ? 'success.light' : s === 'incorrect' ? 'error.light' : active ? 'primary.light' : 'background.paper',
                color: s === 'correct' || s === 'incorrect' ? 'text.primary' : active ? 'primary.main' : 'text.secondary',
              }}
            >{i + 1}</Box>;
          })}
        </Stack>
        <Typography variant="caption" color="text.secondary">Showing {index + 1} of {questions.length} questions</Typography>
      </Stack>
      <Box sx={{ minWidth: { sm: 96 } }} />
    </Stack>

    {truncated && <Alert severity="warning">This source was long, so quiz questions were generated from only the first portion of it.</Alert>}

    <Box sx={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Card sx={{ width: '100%', maxWidth: 560, boxShadow: 3 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2.5}>
            <Chip size="small" color="primary" variant="outlined" label={question.type === 'multiple-choice' ? 'Multiple choice' : 'Fill in the blank'} sx={{ alignSelf: 'flex-start' }} />
            <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.5 }}>{question.question}</Typography>

            {question.type === 'multiple-choice'
              ? <Stack spacing={1}>
                {question.choices?.map(choice => {
                  const selected = currentInput === choice;
                  const showCorrectness = Boolean(answered);
                  const isCorrectChoice = choice === question.answer;
                  return <Button
                    key={choice}
                    fullWidth
                    variant={selected ? 'contained' : 'outlined'}
                    color={showCorrectness ? (isCorrectChoice ? 'success' : selected ? 'error' : 'inherit') : 'primary'}
                    onClick={() => { if (!answered) setInputs(v => ({ ...v, [index]: choice })); }}
                    sx={{
                      justifyContent: 'flex-start', textAlign: 'left',
                      cursor: answered ? 'default' : 'pointer',
                      opacity: showCorrectness && !isCorrectChoice && !selected ? 0.55 : 1,
                    }}
                  >{choice}</Button>;
                })}
              </Stack>
              : <TextField
                fullWidth
                placeholder="Enter your answer..."
                value={currentInput}
                disabled={Boolean(answered)}
                onChange={e => setInputs(v => ({ ...v, [index]: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter') checkAnswer(); }}
              />}

            {answered && <Alert severity={answered === 'skipped' ? 'info' : answered === 'correct' ? 'success' : 'error'} icon={answered === 'correct' ? <Check size={18} /> : answered === 'incorrect' ? <XCircle size={18} /> : undefined}>
              {answered === 'skipped' ? `Skipped — the answer is "${question.answer}".` : answered === 'correct' ? 'Correct!' : `Not quite — the answer is "${question.answer}".`}
            </Alert>}

            {!answered && <Button variant="contained" disabled={!currentInput.trim()} onClick={checkAnswer} sx={{ alignSelf: 'flex-start' }}>Check answer</Button>}
          </Stack>
        </CardContent>
      </Card>
    </Box>

    <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'center' }}>
      <Button variant="outlined" startIcon={<ChevronLeft size={16} />} onClick={goPrevious} disabled={index === 0}>Previous</Button>
      <Button variant="text" color="inherit" startIcon={<SkipForward size={16} />} onClick={skip}>Skip</Button>
      <Button variant="contained" endIcon={<ChevronRight size={16} />} onClick={goNext}>{index + 1 === questions.length ? 'Finish' : 'Next'}</Button>
    </Stack>
  </Box>;
}

function EmptyState({ icon, title, body, spin }: { icon: React.ReactNode; title: string; body: string; spin?: boolean }) {
  return <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center', py: 8, px: 3, color: 'text.secondary', '& .ai-quizzes-spin': spin ? { animation: 'ai-quizzes-spin 1s linear infinite' } : undefined, '@keyframes ai-quizzes-spin': { to: { transform: 'rotate(360deg)' } } }}>
    {icon}
    <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    <Typography variant="body2">{body}</Typography>
  </Stack>;
}

export default AiQuizzesPanel;
