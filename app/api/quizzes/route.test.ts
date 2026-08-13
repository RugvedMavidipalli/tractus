import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { POST } from './route';

describe('POST /api/quizzes', () => {
  const savedKey = process.env.AI_API_KEY;
  const savedAlias = process.env.OPENAI_API_KEY;
  beforeEach(() => { delete process.env.AI_API_KEY; delete process.env.OPENAI_API_KEY; });
  afterEach(() => {
    if (savedKey !== undefined) process.env.AI_API_KEY = savedKey;
    if (savedAlias !== undefined) process.env.OPENAI_API_KEY = savedAlias;
  });

  it('returns 400 for invalid JSON body', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'not json' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 for empty text', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: '   ' }) }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when count is not a number', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'photosynthesis converts light into energy', count: 'five' }) }));
    expect(res.status).toBe(400);
  });

  it('returns 503 with no API key configured', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'photosynthesis converts light into energy' }) }));
    expect(res.status).toBe(503);
  });

  it('generates questions from source text when the LLM call succeeds', async () => {
    process.env.AI_API_KEY = 'test-key';
    vi.resetModules();
    vi.doMock('ai', () => ({
      generateObject: vi.fn().mockResolvedValue({
        object: { questions: [{ type: 'fill-blank', question: 'Plants convert light into ___.', answer: 'energy', choices: null }] },
      }),
    }));
    const { POST: mockedPost } = await import('./route');
    const res = await mockedPost(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'photosynthesis converts light into energy' }) }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.questions).toEqual([{ type: 'fill-blank', question: 'Plants convert light into ___.', answer: 'energy' }]);
    vi.doUnmock('ai');
    vi.resetModules();
  });

  it('returns 502 when the LLM call fails to produce any questions', async () => {
    process.env.AI_API_KEY = 'test-key';
    vi.resetModules();
    vi.doMock('ai', () => ({ generateObject: vi.fn().mockRejectedValue(new Error('boom')) }));
    const { POST: mockedPost } = await import('./route');
    const res = await mockedPost(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'photosynthesis converts light into energy' }) }));
    expect(res.status).toBe(502);
    vi.doUnmock('ai');
    vi.resetModules();
  });
});
