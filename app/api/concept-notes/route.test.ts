import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { POST } from './route';

describe('POST /api/concept-notes', () => {
  const savedKey = process.env.AI_API_KEY;
  const savedAlias = process.env.OPENAI_API_KEY;
  beforeEach(() => { delete process.env.AI_API_KEY; delete process.env.OPENAI_API_KEY; });
  afterEach(() => {
    if (savedKey !== undefined) process.env.AI_API_KEY = savedKey;
    if (savedAlias !== undefined) process.env.OPENAI_API_KEY = savedAlias;
  });

  it('returns 400 for invalid body', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', body: JSON.stringify({}) }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when description is not a string', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', body: JSON.stringify({ name: 'Ischemia', description: 42 }) }));
    expect(res.status).toBe(400);
  });

  it('returns 503 with no API key configured', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', body: JSON.stringify({ name: 'Ischemia', description: 'Restricted blood flow' }) }));
    expect(res.status).toBe(503);
  });
});
