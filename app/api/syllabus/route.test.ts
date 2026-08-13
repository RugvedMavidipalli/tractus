import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { z } from 'zod';
import { MAX_FILE_BYTES } from '../../../lib/syllabus';
import { POST, conceptSchema } from './route';

describe('conceptSchema (OpenAI strict-mode structured outputs)', () => {
  it('keeps every property — including optional ones — in `required`, using nullable instead of optional', () => {
    // @ai-sdk/openai-compatible sends this schema with `strict: true` whenever
    // supportsStructuredOutputs is on. OpenAI's strict mode rejects any schema where a key in
    // `properties` is missing from `required` — optional fields must be modeled as nullable.
    const jsonSchema = z.toJSONSchema(conceptSchema) as { $defs?: Record<string, unknown> } & Record<string, unknown>;
    const conceptItem = (jsonSchema as { properties: { concepts: { items: { required: string[]; properties: Record<string, unknown> } } } }).properties.concepts.items;
    expect(conceptItem.required.sort()).toEqual(['description', 'name']);
    expect(Object.keys(conceptItem.properties).sort()).toEqual(['description', 'name']);
  });
});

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

  it('returns 413 when the uploaded file is too large', async () => {
    const big = new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'big.txt', { type: 'text/plain' });
    const formData = new FormData();
    formData.append('file', big);
    const res = await POST(new Request('http://x', { method: 'POST', body: formData }));
    expect(res.status).toBe(413);
  });

  it('returns 422 when an uploaded PDF cannot be parsed', async () => {
    const badPdf = new File([new TextEncoder().encode('this is not a real pdf')], 'chapter.pdf', { type: 'application/pdf' });
    const formData = new FormData();
    formData.append('file', badPdf);
    const res = await POST(new Request('http://x', { method: 'POST', body: formData }));
    expect(res.status).toBe(422);
  });

  it('returns 503 with no API key configured', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'coronary artery disease and plaque buildup' }) }));
    expect(res.status).toBe(503);
  });

  it('reads an uploaded non-PDF file and reaches the LLM call', async () => {
    process.env.AI_API_KEY = 'test-key';
    vi.resetModules();
    vi.doMock('ai', () => ({ generateObject: vi.fn().mockResolvedValue({ object: { concepts: [{ name: 'Ischemia', description: 'Restricted blood flow' }] } }) }));
    const { POST: mockedPost } = await import('./route');
    const file = new File([new TextEncoder().encode('Chapter 4: Heart Attacks. Coronary artery disease. Plaque buildup.')], 'chapter.txt', { type: 'text/plain' });
    const formData = new FormData();
    formData.append('file', file);
    const res = await mockedPost(new Request('http://x', { method: 'POST', body: formData }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.concepts).toEqual([{ name: 'Ischemia', description: 'Restricted blood flow' }]);
    expect(body.sourceName).toBe('chapter.txt');
    vi.doUnmock('ai');
    vi.resetModules();
  });
});
