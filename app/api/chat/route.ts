import { openai } from "@ai-sdk/openai";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

export const maxDuration = 30;

interface ChatRequestBody {
  messages?: unknown;
  systemPrompt?: unknown;
}

function isUIMessage(value: unknown): value is UIMessage {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Record<string, unknown>;
  return (
    typeof message.id === "string" &&
    (message.role === "user" || message.role === "assistant" || message.role === "system") &&
    Array.isArray(message.parts)
  );
}

export async function POST(request: Request) {
  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || !body.messages.every(isUIMessage)) {
    return Response.json({ error: "messages must be an array of UI messages." }, { status: 400 });
  }
  if (body.systemPrompt !== undefined && typeof body.systemPrompt !== "string") {
    return Response.json({ error: "systemPrompt must be a string." }, { status: 400 });
  }

  const system = body.systemPrompt?.trim() || undefined;
  const result = streamText({
    model: openai(process.env.OPENAI_MODEL ?? "gpt-4o-mini"),
    system,
    messages: await convertToModelMessages(body.messages),
  });

  return result.toUIMessageStreamResponse();
}
