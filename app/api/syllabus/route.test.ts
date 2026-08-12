import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { POST } from './route';

describe('POST /api/syllabus', () => {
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

  it('returns 503 with no API key configured', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'coronary artery disease and plaque buildup' }) }));
    expect(res.status).toBe(503);
  });
});
