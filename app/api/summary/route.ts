import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { z } from 'zod';
import { MAX_SOURCE_CHARS, readSourceFromRequest, truncateSource } from '../../../lib/syllabus';
import { SUMMARY_SYSTEM_PROMPT, normalizeSummary } from '../../../lib/summary';

export const maxDuration = 60;

// bullets/intro use plain (non-nullable) strings since every field here is required content —
// unlike syllabus's optional description, an empty bullet or intro isn't a meaningful summary.
export const summarySchema = z.object({
  sections: z.array(z.object({
    heading: z.string(),
    intro: z.string(),
    bullets: z.array(z.object({ label: z.string(), text: z.string() })),
  })),
});

export async function POST(req: Request) {
  const source = await readSourceFromRequest(req);
  if ('error' in source) return Response.json({ error: source.error }, { status: source.status });
  if (!source.text.trim()) return Response.json({ error: 'No text could be extracted from that source.' }, { status: 400 });

  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: 'AI_API_KEY is not configured.' }, { status: 503 });

  const { text, truncated } = truncateSource(source.text, MAX_SOURCE_CHARS);
  const provider = createOpenAICompatible({ name: 'tractus-provider', apiKey: key, baseURL: process.env.AI_BASE_URL || 'https://api.openai.com/v1', supportsStructuredOutputs: true });

  try {
    const { object } = await generateObject({
      model: provider(process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini'),
      schema: summarySchema,
      system: SUMMARY_SYSTEM_PROMPT,
      prompt: text,
    });
    const sections = normalizeSummary(object.sections);
    if (sections.length === 0) return Response.json({ error: 'Could not generate a summary from that source. Try again.' }, { status: 502 });
    return Response.json({ sections, sourceName: source.sourceName, truncated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Could not generate a summary from that source. Try again.' }, { status: 502 });
  }
}
