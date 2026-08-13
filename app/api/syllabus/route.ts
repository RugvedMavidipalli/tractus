import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { getDocumentProxy, extractText } from 'unpdf';
import { z } from 'zod';
import { MAX_FILE_BYTES, MAX_SOURCE_CHARS, SYLLABUS_SYSTEM_PROMPT, normalizeConcepts, truncateSource } from '../../../lib/syllabus';

export const maxDuration = 60;

// description uses .nullable() rather than .optional(): OpenAI's Structured Outputs strict mode
// requires every property to appear in `required`, so an optional field breaks schema validation
// against real strict-mode endpoints — nullable-but-required is the correct way to model "no value".
export const conceptSchema = z.object({ concepts: z.array(z.object({ name: z.string(), description: z.string().nullable() })) });

async function readSource(req: Request): Promise<{ text: string; sourceName?: string } | { error: string; status: number }> {
  const contentType = req.headers.get('content-type') || '';
  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData().catch(() => null);
    if (!formData) return { error: 'Could not read upload.', status: 400 };
    const file = formData.get('file');
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_FILE_BYTES) return { error: `File is too large (max ${Math.floor(MAX_FILE_BYTES / (1024 * 1024))}MB).`, status: 413 };
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (isPdf) {
        try {
          const buffer = new Uint8Array(await file.arrayBuffer());
          const pdf = await getDocumentProxy(buffer);
          const { text } = await extractText(pdf, { mergePages: true });
          return { text, sourceName: file.name };
        } catch {
          return { error: 'Could not parse that PDF. Try pasting the text instead.', status: 422 };
        }
      }
      return { text: await file.text(), sourceName: file.name };
    }
    const pastedText = formData.get('text');
    if (typeof pastedText === 'string' && pastedText.trim()) return { text: pastedText };
    return { error: 'Provide pasted text or upload a file.', status: 400 };
  }
  const body: unknown = await req.json().catch(() => null);
  const text = body && typeof body === 'object' ? (body as { text?: unknown }).text : undefined;
  if (typeof text !== 'string' || !text.trim()) return { error: 'text must be a non-empty string.', status: 400 };
  return { text };
}

export async function POST(req: Request) {
  const source = await readSource(req);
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
    return Response.json({ concepts, sourceName: source.sourceName, truncated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Could not extract concepts from that source. Try again.' }, { status: 502 });
  }
}
