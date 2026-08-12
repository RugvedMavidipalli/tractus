import { THREAD_CATEGORIES, type ThreadCategory } from "@/types/chat";

interface ClassifyRequestBody {
  text?: unknown;
  highlightedText?: unknown;
}

const CODE_PATTERN = /(```|`[^`]+`|\b(?:function|class|const|let|var|import|export|return)\b|[{};]|=>|<\/?[a-z][^>]*>)/i;
const TIMELINE_PATTERN = /\b(?:timeline|chronolog(?:y|ical)|history|before|after|during|century|decade|year|date|when|first|then|finally)\b|\b(?:19|20)\d{2}\b/i;
const GLOSSARY_PATTERN = /\b(?:define|definition|meaning|means|term|concept|glossary|what (?:is|are|does)|explain)\b/i;

/** Classifies locally with fixed rules so identical text always yields identical JSON. */
export function classifyText(text: string): ThreadCategory {
  const normalized = text.trim();
  if (CODE_PATTERN.test(normalized)) return "code";
  if (TIMELINE_PATTERN.test(normalized)) return "timeline";
  if (GLOSSARY_PATTERN.test(normalized)) return "glossary";
  return "default";
}

export async function POST(request: Request) {
  let body: ClassifyRequestBody;
  try {
    body = (await request.json()) as ClassifyRequestBody;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const candidate = body.text ?? body.highlightedText;
  if (typeof candidate !== "string" || candidate.trim().length === 0) {
    return Response.json({ error: "text must be a non-empty string." }, { status: 400 });
  }

  const category = classifyText(candidate);
  return Response.json({ category }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export function isThreadCategory(value: string): value is ThreadCategory {
  return (THREAD_CATEGORIES as readonly string[]).includes(value);
}
