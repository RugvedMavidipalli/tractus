import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { MAX_FILE_BYTES } from '../../../lib/syllabus';
import { POST } from './route';

describe('POST /api/summary', () => {
  const savedKey = process.env.AI_API_KEY;
  const savedAlias = process.env.OPENAI_API_KEY;
  beforeEach(() => { delete process.env.AI_API_KEY; delete process.env.OPENAI_API_KEY; });
  afterEach(() => {
    if (savedKey !== undefined) process.env.AI_API_KEY = savedKey;
    if (savedAlias !== undefined) process.env.OPENAI_API_KEY = savedAlias;
  });

  it('returns 400 for invalid JSON body', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) }));
    expect(res.status).toBe(400);
  });

  it('returns 400 for empty pasted text', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: '   ' }) }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when neither file nor text is provided in form data', async () => {
    const formData = new FormData();
    const res = await POST(new Request('http://x', { method: 'POST', body: formData }));
    expect(res.status).toBe(400);
  });

  it('returns 413 when the uploaded file is too large', async () => {
    const big = new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'big.txt', { type: 'text/plain' });
    const formData = new FormData();
    formData.append('file', big);
    const res = await POST(new Request('http://x', { method: 'POST', body: formData }));
    expect(res.status).toBe(413);
  });

  it('returns 503 with no API key configured', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'Earth is the third planet from the sun.' }) }));
    expect(res.status).toBe(503);
  });

  it('generates a normalized summary and reaches the LLM call', async () => {
    process.env.AI_API_KEY = 'test-key';
    vi.resetModules();
    vi.doMock('ai', () => ({
      generateObject: vi.fn().mockResolvedValue({
        object: { sections: [{ heading: 'Overview of Earth', intro: 'Earth is our home planet.', bullets: [{ label: 'Ocean World', text: 'Mostly covered by oceans.' }] }] },
      }),
    }));
    const { POST: mockedPost } = await import('./route');
    const res = await mockedPost(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'Earth is the third planet from the sun.' }) }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.sections).toEqual([{ heading: 'Overview of Earth', intro: 'Earth is our home planet.', bullets: [{ label: 'Ocean World', text: 'Mostly covered by oceans.' }] }]);
    vi.doUnmock('ai');
    vi.resetModules();
  });

  it('returns 502 when the model returns no usable sections', async () => {
    process.env.AI_API_KEY = 'test-key';
    vi.resetModules();
    vi.doMock('ai', () => ({ generateObject: vi.fn().mockResolvedValue({ object: { sections: [] } }) }));
    const { POST: mockedPost } = await import('./route');
    const res = await mockedPost(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'Earth is the third planet from the sun.' }) }));
    expect(res.status).toBe(502);
    vi.doUnmock('ai');
    vi.resetModules();
  });
});
