import { generateReviewCard } from '../../../lib/review-cards';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  const content = (body as { content?: unknown }).content;
  if (typeof content !== 'string' || !content.trim()) return Response.json({ error: 'content must be a non-empty string.' }, { status: 400 });

  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: 'AI_API_KEY is not configured.' }, { status: 503 });

  const card = await generateReviewCard(content, key);
  if (!card) return Response.json({ error: 'Failed to generate a review card.' }, { status: 502 });
  return Response.json(card, { headers: { 'Cache-Control': 'no-store' } });
}
