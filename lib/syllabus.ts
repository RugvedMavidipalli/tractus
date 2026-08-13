import { getDocumentProxy, extractText } from 'unpdf';

export interface SyllabusConcept { name: string; description?: string }

export const MAX_SOURCE_CHARS = 20000;
export const MAX_FILE_BYTES = 15 * 1024 * 1024;

export const SYLLABUS_SYSTEM_PROMPT = 'You extract a structured list of distinct concepts and topics taught in a piece of educational source material — a syllabus, textbook chapter, or lecture transcript. For each concept, give a short name (2-5 words) and a one-sentence description of what it covers. List them in the order they first appear. Return between 3 and 40 concepts. Skip generic filler sections like "introduction," "summary," or "further reading" unless they name a substantive topic. Do not repeat near-duplicate concepts.';

export type SourceReadResult = { text: string; sourceName?: string } | { error: string; status: number };

// Shared by every route that accepts uploaded/pasted source material (syllabus extraction,
// AI summary generation, …) so upload handling — file size limits, PDF text extraction,
// pasted-text fallback — stays in one place.
export async function readSourceFromRequest(req: Request): Promise<SourceReadResult> {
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

export function truncateSource(text: string, max: number = MAX_SOURCE_CHARS): { text: string; truncated: boolean } {
  const clean = text.trim();
  if (clean.length <= max) return { text: clean, truncated: false };
  return { text: clean.slice(0, max), truncated: true };
}

export function normalizeConcepts(concepts: Array<{ name: string; description?: string | null }>): SyllabusConcept[] {
  const seen = new Set<string>();
  const result: SyllabusConcept[] = [];
  for (const c of concepts) {
    const name = c.name?.trim();
    if (!name) continue;
    const key = name.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const description = c.description?.trim();
    result.push(description ? { name, description } : { name });
  }
  return result;
}
