import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { convertToModelMessages, streamText, type UIMessage } from 'ai';
export const maxDuration=30;
function isUIMessage(value:unknown):value is UIMessage { if(!value||typeof value!=='object')return false;const m=value as Record<string,unknown>;return typeof m.id==='string'&&['user','assistant','system'].includes(String(m.role))&&Array.isArray(m.parts) }
export async function POST(req:Request){
  const body:unknown=await req.json().catch(()=>null);if(!body||typeof body!=='object')return Response.json({error:'Request body must be valid JSON.'},{status:400});
  const {messages,systemPrompt,tutorMode}=body as {messages?:unknown;systemPrompt?:unknown;tutorMode?:unknown};
  if(!Array.isArray(messages)||!messages.every(isUIMessage))return Response.json({error:'messages must be an array of UI messages.'},{status:400});
  if(systemPrompt!==undefined&&typeof systemPrompt!=='string')return Response.json({error:'systemPrompt must be a string.'},{status:400});
  if(tutorMode!==undefined&&typeof tutorMode!=='boolean')return Response.json({error:'tutorMode must be a boolean.'},{status:400});
  const key=process.env.AI_API_KEY||process.env.OPENAI_API_KEY;
  if(!key) return Response.json({error:'AI_API_KEY is not configured. Your note was saved; add a key to enable streamed replies.'},{status:503});
  const provider=createOpenAICompatible({name:'tractus-provider',apiKey:key,baseURL:process.env.AI_BASE_URL||'https://api.openai.com/v1'});
  const basePrompt=systemPrompt?.trim()||'You are Tractus, a precise research partner. Use concise prose and help the user explore connections.';
  const tutorNote=' Roughly one in three or four responses — only when it is a genuinely good moment, and never on consecutive turns — ask a brief question to check the user\'s understanding instead of fully explaining, so they practice recalling the idea rather than just reading it. Do not announce that you are doing this, and do not let it get in the way of answering direct factual questions.';
  const system=tutorMode?`${basePrompt}${tutorNote}`:basePrompt;
  const result=streamText({model:provider(process.env.AI_MODEL||process.env.OPENAI_MODEL||'gpt-4o-mini'),system,messages:await convertToModelMessages(messages)});
  return result.toUIMessageStreamResponse();
}
