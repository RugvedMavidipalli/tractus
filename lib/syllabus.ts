export interface SyllabusConcept { name: string; description?: string }

export const MAX_SOURCE_CHARS = 20000;
export const MAX_FILE_BYTES = 15 * 1024 * 1024;

export const SYLLABUS_SYSTEM_PROMPT = 'You extract a structured list of distinct concepts and topics taught in a piece of educational source material — a syllabus, textbook chapter, or lecture transcript. For each concept, give a short name (2-5 words) and a one-sentence description of what it covers. List them in the order they first appear. Return between 3 and 40 concepts. Skip generic filler sections like "introduction," "summary," or "further reading" unless they name a substantive topic. Do not repeat near-duplicate concepts.';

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
