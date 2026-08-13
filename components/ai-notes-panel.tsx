'use client';
import {useEffect,useState} from 'react';
import {Download,RotateCw,Sparkles} from 'lucide-react';
import Box from '@mui/material/Box'; import Card from '@mui/material/Card'; import Stack from '@mui/material/Stack'; import Typography from '@mui/material/Typography'; import IconButton from '@mui/material/IconButton'; import Chip from '@mui/material/Chip'; import Alert from '@mui/material/Alert'; import CircularProgress from '@mui/material/CircularProgress'; import Button from '@mui/material/Button';
import type {ExplainResult,GeneratedNotes} from '@/lib/notes';

interface AiNotesPanelProps { sourceText: string; sourceName?: string }

function errorMessage(data: unknown): string {
  if (data && typeof data === 'object' && typeof (data as {error?:unknown}).error === 'string') return (data as {error:string}).error;
  return 'Something went wrong. Try again.';
}

async function fetchNotes(text: string): Promise<GeneratedNotes> {
  const res = await fetch('/api/notes', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({text, action:'generate'})});
  const data: unknown = await res.json().catch(()=>null);
  if (!res.ok) throw new Error(errorMessage(data));
  return data as GeneratedNotes;
}

async function fetchExplanation(text: string, heading: string, bullets: string[]): Promise<ExplainResult> {
  const res = await fetch('/api/notes', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({text, action:'explain', heading, bullets})});
  const data: unknown = await res.json().catch(()=>null);
  if (!res.ok) throw new Error(errorMessage(data));
  return data as ExplainResult;
}

function BoldText({text}:{text:string}){
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return <>{parts.map((part,i)=>part.startsWith('**')&&part.endsWith('**')?<strong key={i}>{part.slice(2,-2)}</strong>:<span key={i}>{part}</span>)}</>;
}

function ChunkChips({refs}:{refs:number[]}){
  if(refs.length===0)return null;
  return <Box component="span" sx={{ml:.75,display:'inline-flex',gap:.5,verticalAlign:'middle'}}>
    {refs.map(r=><Chip key={r} label={`P${r}`} size="small" variant="outlined" color="primary" sx={{height:18,fontSize:'0.65rem','& .MuiChip-label':{px:.75}}}/>)}
  </Box>;
}

export function AiNotesPanel({sourceText,sourceName}:AiNotesPanelProps){
  const trimmedSource = sourceText.trim();
  const [reloadKey,setReloadKey] = useState(0);
  const requestKey = `${trimmedSource}::${reloadKey}`;

  const [notes,setNotes] = useState<GeneratedNotes|null>(null);
  const [error,setError] = useState<string|null>(null);
  const [resultKey,setResultKey] = useState<string|null>(null);
  const loading = trimmedSource!==''&&resultKey!==requestKey;

  const [explain,setExplain] = useState<ExplainResult|null>(null);
  const [explainLoading,setExplainLoading] = useState(false);
  const [explainError,setExplainError] = useState<string|null>(null);

  // Data-fetch effect: every setState call below happens inside the fetchNotes
  // continuation, not synchronously in the effect body, to sidestep cascading renders.
  useEffect(()=>{
    let cancelled = false;
    if(!trimmedSource) return;
    fetchNotes(trimmedSource)
      .then(result=>{ if(cancelled)return; setNotes(result); setError(null); setResultKey(requestKey); setExplain(null); setExplainError(null); })
      .catch(e=>{ if(cancelled)return; setError(e instanceof Error?e.message:'Network error — could not reach the server.'); setNotes(null); setResultKey(requestKey); setExplain(null); setExplainError(null); });
    return ()=>{ cancelled = true; };
  },[requestKey,trimmedSource]);

  const handleExplainMore = async () => {
    if(!notes||explainLoading)return;
    if(explain){ setExplain(null); return; }
    setExplainLoading(true); setExplainError(null);
    try{ setExplain(await fetchExplanation(trimmedSource,notes.heading,notes.bullets.map(b=>b.text))); }
    catch(e){ setExplainError(e instanceof Error?e.message:'Could not load more detail.'); }
    finally{ setExplainLoading(false); }
  };

  const handleDownload = () => {
    if(!notes)return;
    const lines = [`# ${notes.heading}`,'',...notes.bullets.map(b=>`- ${b.text}${b.chunkRefs.length?` (${b.chunkRefs.map(r=>`P${r}`).join(', ')})`:''}`)];
    if(explain) lines.push('',explain.explanation);
    const blob = new Blob([lines.join('\n')],{type:'text/markdown'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${(sourceName??notes.heading).replace(/[^\w-]+/g,'_')}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return <Card variant="outlined" sx={{p:3,borderRadius:3,boxShadow:2,bgcolor:'background.paper'}}>
    <Stack direction="row" sx={{alignItems:'flex-start',justifyContent:'space-between',mb:2}}>
      <Typography variant="h6" sx={{fontWeight:700}}>Notes</Typography>
      <Stack direction="row" spacing={.5}>
        <IconButton size="small" aria-label="Regenerate notes" title="Regenerate notes" onClick={()=>setReloadKey(k=>k+1)} disabled={!trimmedSource||loading}><RotateCw size={16}/></IconButton>
        <IconButton size="small" aria-label="Download notes" title="Download notes" onClick={handleDownload} disabled={!notes}><Download size={16}/></IconButton>
      </Stack>
    </Stack>

    {!trimmedSource && <Typography variant="body2" color="text.secondary">Upload or paste course material in the Files tab to generate notes.</Typography>}

    {loading && <Stack direction="row" spacing={1} sx={{alignItems:'center',color:'text.secondary'}}><CircularProgress size={16}/><Typography variant="body2">Generating notes…</Typography></Stack>}

    {error && <Alert severity="error" sx={{mb:2}} action={<Button size="small" onClick={()=>setReloadKey(k=>k+1)}>Retry</Button>}>{error}</Alert>}

    {notes && !loading && <Box>
      <Typography variant="subtitle1" sx={{fontWeight:700,mb:1.5}}>{notes.heading}</Typography>

      {notes.bullets.length===0
        ? <Typography variant="body2" color="text.secondary">No notes could be generated from that source.</Typography>
        : <Stack component="ul" spacing={1} sx={{pl:2.5,m:0,listStyle:'disc'}}>
            {notes.bullets.map((b,i)=><Typography key={i} component="li" variant="body2" sx={{lineHeight:1.6}}>
              <BoldText text={b.text}/>
              <ChunkChips refs={b.chunkRefs}/>
            </Typography>)}
          </Stack>}

      {notes.truncated && <Alert severity="warning" sx={{mt:2}}>This source was long, so notes are based on the first portion only.</Alert>}

      {notes.bullets.length>0 && <Button variant="text" size="small" onClick={()=>void handleExplainMore()} disabled={explainLoading}
        startIcon={explainLoading?<CircularProgress size={13}/>:<Sparkles size={14}/>}
        sx={{mt:2,alignSelf:'flex-start',fontWeight:600,px:0,minWidth:0,'&:hover':{bgcolor:'transparent'}}}>
        {explain?'Hide explanation':'Explain more'}
      </Button>}

      {explainError && <Alert severity="error" sx={{mt:1.5}}>{explainError}</Alert>}

      {explain && <Box sx={{mt:1.5,p:2,borderRadius:2,bgcolor:'primary.light',border:1,borderColor:'divider'}}>
        <Typography variant="body2" sx={{lineHeight:1.7}}><BoldText text={explain.explanation}/></Typography>
        <ChunkChips refs={explain.chunkRefs}/>
      </Box>}

      {sourceName && <Typography variant="caption" color="text.secondary" sx={{mt:2,display:'block'}}>Source: {sourceName}</Typography>}
    </Box>}
  </Card>;
}
