import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { convertToModelMessages, streamText, type UIMessage } from 'ai';
export const maxDuration=30;
export async function POST(req:Request){
  const {messages,systemPrompt}:{messages:UIMessage[];systemPrompt?:string}=await req.json();
  const key=process.env.AI_API_KEY;
  if(!key) return Response.json({error:'AI_API_KEY is not configured. Your note was saved; add a key to enable streamed replies.'},{status:503});
  const provider=createOpenAICompatible({name:'tractus-provider',apiKey:key,baseURL:process.env.AI_BASE_URL||'https://api.openai.com/v1'});
  const result=streamText({model:provider(process.env.AI_MODEL||'gpt-4o-mini'),system:systemPrompt?.trim()||'You are Tractus, a precise research partner. Use concise prose and help the user explore connections.',messages:await convertToModelMessages(messages)});
  return result.toUIMessageStreamResponse();
}
