import { clampQuestionCount, generateQuizQuestions } from '../../../lib/quizzes';
import { MAX_SOURCE_CHARS, truncateSource } from '../../../lib/syllabus';

export const maxDuration = 60;

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  const { text, count } = body as { text?: unknown; count?: unknown };
  if (typeof text !== 'string' || !text.trim()) return Response.json({ error: 'text must be a non-empty string.' }, { status: 400 });
  if (count !== undefined && typeof count !== 'number') return Response.json({ error: 'count must be a number.' }, { status: 400 });

  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: 'AI_API_KEY is not configured.' }, { status: 503 });

  const { text: source, truncated } = truncateSource(text, MAX_SOURCE_CHARS);
  const questions = await generateQuizQuestions(source, key, clampQuestionCount(count));
  if (!questions) return Response.json({ error: 'Could not generate quiz questions from that source. Try again.' }, { status: 502 });
  return Response.json({ questions, truncated }, { headers: { 'Cache-Control': 'no-store' } });
}
