import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { POST } from './route';

function jsonRequest(body: unknown): Request {
  return new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

describe('POST /api/notes', () => {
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
    const res = await POST(jsonRequest({ text: '   ' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 for an unknown action', async () => {
    const res = await POST(jsonRequest({ text: 'some source text', action: 'summarize' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when action is explain but heading is missing', async () => {
    const res = await POST(jsonRequest({ text: 'some source text', action: 'explain' }));
    expect(res.status).toBe(400);
  });

  it('returns 503 with no API key configured', async () => {
    const res = await POST(jsonRequest({ text: 'coronary artery disease and plaque buildup' }));
    expect(res.status).toBe(503);
  });

  it('generates notes and clamps hallucinated chunk refs', async () => {
    process.env.AI_API_KEY = 'test-key';
    vi.resetModules();
    vi.doMock('ai', () => ({
      generateObject: vi.fn().mockResolvedValue({
        object: {
          heading: 'Coronary Artery Disease',
          bullets: [
            { text: 'Plaque **buildup** narrows arteries.', chunkRefs: [1, 99, 1] },
            { text: '', chunkRefs: [] },
          ],
        },
      }),
    }));
    const { POST: mockedPost } = await import('./route');
    const res = await mockedPost(jsonRequest({ text: 'Coronary artery disease.\n\nPlaque buildup narrows arteries over time.' }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.heading).toBe('Coronary Artery Disease');
    expect(body.bullets).toEqual([{ text: 'Plaque **buildup** narrows arteries.', chunkRefs: [1] }]);
    expect(body.chunkCount).toBe(2);
    vi.doUnmock('ai');
    vi.resetModules();
  });

  it('generates an explanation for the explain action', async () => {
    process.env.AI_API_KEY = 'test-key';
    vi.resetModules();
    vi.doMock('ai', () => ({
      generateObject: vi.fn().mockResolvedValue({ object: { explanation: 'More **depth** on the topic.', chunkRefs: [1] } }),
    }));
    const { POST: mockedPost } = await import('./route');
    const res = await mockedPost(jsonRequest({ text: 'Coronary artery disease.', action: 'explain', heading: 'Coronary Artery Disease', bullets: ['Plaque buildup narrows arteries.'] }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.explanation).toBe('More **depth** on the topic.');
    expect(body.chunkRefs).toEqual([1]);
    vi.doUnmock('ai');
    vi.resetModules();
  });

  it('returns 502 when the LLM call fails', async () => {
    process.env.AI_API_KEY = 'test-key';
    vi.resetModules();
    vi.doMock('ai', () => ({ generateObject: vi.fn().mockRejectedValue(new Error('boom')) }));
    const { POST: mockedPost } = await import('./route');
    const res = await mockedPost(jsonRequest({ text: 'Coronary artery disease and plaque buildup.' }));
    expect(res.status).toBe(502);
    vi.doUnmock('ai');
    vi.resetModules();
  });
});
