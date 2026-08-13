export interface NoteBullet { text: string; chunkRefs: number[] }
export interface GeneratedNotes { heading: string; bullets: NoteBullet[]; chunkCount: number; truncated: boolean }
export interface ExplainResult { explanation: string; chunkRefs: number[] }

export const MAX_NOTES_CHUNKS = 60;

export const NOTES_SYSTEM_PROMPT = 'You write concise, structured study notes from educational source material. The source is split into numbered chunks, formatted like "[3] some paragraph text". Produce a short heading (2-6 words) naming the overall topic covered, and 5-6 bullet points covering the most important ideas, each written as a single sentence with **bold** markdown around key terms. For each bullet, list the chunk numbers it draws from as chunkRefs — only cite chunks that actually support that bullet, and never invent a chunk number that was not shown to you.';

export const EXPLAIN_SYSTEM_PROMPT = 'You expand on one section of study notes for a student who wants more depth than the bullet points already give. You are given the section heading, the existing bullets, and the numbered source chunks the notes were drawn from. Write 2-4 sentences of additional explanation that goes beyond what the bullets already say — do not just restate them. Use **bold** markdown for key terms. List the chunk numbers your explanation draws from as chunkRefs, only citing chunks actually shown to you.';

// Splits source text into paragraph-sized chunks for citation. If there are more paragraphs
// than maxChunks, adjacent paragraphs are grouped together so the chunk count stays bounded —
// keeping the numbered-chunk list short enough to fit in the prompt.
export function chunkSource(text: string, maxChunks: number = MAX_NOTES_CHUNKS): string[] {
  const paragraphs = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  if (paragraphs.length <= maxChunks) return paragraphs;
  const groupSize = Math.ceil(paragraphs.length / maxChunks);
  const chunks: string[] = [];
  for (let i = 0; i < paragraphs.length; i += groupSize) chunks.push(paragraphs.slice(i, i + groupSize).join('\n\n'));
  return chunks;
}

export function formatChunksForPrompt(chunks: string[]): string {
  return chunks.map((c, i) => `[${i + 1}] ${c}`).join('\n\n');
}

// Keeps only in-range, de-duplicated, ascending chunk numbers — the model can hallucinate
// out-of-range or repeated references, so the response is never trusted verbatim.
export function clampChunkRefs(refs: unknown, chunkCount: number): number[] {
  if (!Array.isArray(refs)) return [];
  const seen = new Set<number>();
  for (const r of refs) {
    const n = typeof r === 'number' ? Math.trunc(r) : NaN;
    if (n >= 1 && n <= chunkCount) seen.add(n);
  }
  return [...seen].sort((a, b) => a - b);
}
