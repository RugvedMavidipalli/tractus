import { classifyText } from '@/lib/classify';
export async function POST(req:Request){ const body=await req.json().catch(()=>({})); const text=typeof body.text==='string'?body.text:''; return Response.json({view:classifyText(text),confidence:text?0.86:0.5}); }
