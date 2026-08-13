export interface SummaryBullet { label: string; text: string }
export interface SummarySection { heading: string; intro: string; bullets: SummaryBullet[] }

export const SUMMARY_SYSTEM_PROMPT = 'You write a structured study summary of a piece of educational source material — a syllabus, textbook chapter, or lecture transcript. Break the material into 1-6 sections, each covering a coherent part of the source, in the order the material presents them. For each section: give a short heading (2-5 words), a one- or two-sentence intro paragraph, and 2-6 bulleted sub-points. Each sub-point pairs a short bolded label (2-4 words) with one or two sentences of explanation, e.g. label "Ocean World" with text "Earth is predominantly covered by oceans, which contain approximately 97.5% of its water...". Keep prose precise and study-guide-like — no filler.';

export function normalizeSummary(sections: Array<{ heading: string; intro: string; bullets: Array<{ label: string; text: string }> }>): SummarySection[] {
  const result: SummarySection[] = [];
  for (const s of sections) {
    const heading = s.heading?.trim();
    const intro = s.intro?.trim();
    if (!heading || !intro) continue;
    const bullets: SummaryBullet[] = [];
    for (const b of s.bullets ?? []) {
      const label = b.label?.trim();
      const text = b.text?.trim();
      if (!label || !text) continue;
      bullets.push({ label, text });
    }
    if (bullets.length === 0) continue;
    result.push({ heading, intro, bullets });
  }
  return result;
}
