import type { DynamicView } from './types';
const rules: Array<[DynamicView, RegExp]> = [
  ['code', /\b(code|function|class|api|typescript|javascript|python|sql|debug|algorithm)\b/i],
  ['timeline', /\b(timeline|history|chronolog|roadmap|milestone|when|era|century|year)\b/i],
  ['glossary', /\b(glossary|define|definition|terminology|terms|vocabulary|concepts)\b/i],
];
export function classifyText(text: string): DynamicView { return rules.find(([, r]) => r.test(text))?.[0] ?? 'chat'; }
