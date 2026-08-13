import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { z } from 'zod';
import { MAX_SOURCE_CHARS, SYLLABUS_SYSTEM_PROMPT, normalizeConcepts, readSourceFromRequest, truncateSource } from '../../../lib/syllabus';

export const maxDuration = 60;

// description uses .nullable() rather than .optional(): OpenAI's Structured Outputs strict mode
// requires every property to appear in `required`, so an optional field breaks schema validation
// against real strict-mode endpoints — nullable-but-required is the correct way to model "no value".
export const conceptSchema = z.object({ concepts: z.array(z.object({ name: z.string(), description: z.string().nullable() })) });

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
      schema: conceptSchema,
      system: SYLLABUS_SYSTEM_PROMPT,
      prompt: text,
    });
    const concepts = normalizeConcepts(object.concepts);
    return Response.json({ concepts, sourceName: source.sourceName, sourceText: text, truncated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Could not extract concepts from that source. Try again.' }, { status: 502 });
  }
}
