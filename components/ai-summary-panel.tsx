'use client';
import {useRef,useState} from 'react';
import {Download,FileText,Loader2,Sparkles,Upload} from 'lucide-react';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Button from '@mui/material/Button'; import IconButton from '@mui/material/IconButton'; import Typography from '@mui/material/Typography'; import TextField from '@mui/material/TextField'; import Card from '@mui/material/Card'; import Chip from '@mui/material/Chip'; import Alert from '@mui/material/Alert'; import Divider from '@mui/material/Divider'; import Tooltip from '@mui/material/Tooltip';
import {MAX_SOURCE_CHARS} from '@/lib/syllabus';
import type {SummarySection} from '@/lib/summary';

const ACCEPT = '.pdf,.txt,.md,text/plain,application/pdf';

function summaryToText(sections: SummarySection[]): string {
  return sections.map(s => {
    const bullets = s.bullets.map(b => `- ${b.label}: ${b.text}`).join('\n');
    return `${s.heading}\n\n${s.intro}\n\n${bullets}`;
  }).join('\n\n');
}

export function AiSummaryPanel({sourceText}:{sourceText?: string} = {}){
  const [pastedText,setPastedText]=useState(sourceText??'');
  const [file,setFile]=useState<File|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [sections,setSections]=useState<SummarySection[]|null>(null);
  const [sourceName,setSourceName]=useState<string|null>(null);
  const [truncated,setTruncated]=useState(false);
  const inputRef=useRef<HTMLInputElement>(null);

  const canSubmit=!loading&&(Boolean(file)||pastedText.trim().length>0);

  const generate=async()=>{
    if(!canSubmit)return;
    setLoading(true);setError(null);setTruncated(false);
    try{
      let res:Response;
      if(file){
        const formData=new FormData();
        formData.append('file',file);
        res=await fetch('/api/summary',{method:'POST',body:formData});
      } else {
        res=await fetch('/api/summary',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:pastedText})});
      }
      const data:unknown=await res.json().catch(()=>null);
      if(!res.ok){
        const message=data&&typeof data==='object'&&typeof (data as {error?:unknown}).error==='string'?(data as {error:string}).error:'Something went wrong generating the summary.';
        setError(message);
        return;
      }
      const payload=data as {sections:SummarySection[];sourceName?:string;truncated?:boolean};
      setSections(payload.sections);
      setSourceName(payload.sourceName??null);
      setTruncated(Boolean(payload.truncated));
    } catch {
      setError('Network error — could not reach the server.');
    } finally {
      setLoading(false);
    }
  };

  const pickFile=(f:File|null)=>{setFile(f);if(f)setPastedText('')};

  const download=()=>{
    if(!sections)return;
    const blob=new Blob([summaryToText(sections)],{type:'text/plain'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=`${(sourceName??'ai-summary').replace(/\.[^.]+$/,'')}-summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return <Card sx={{p:{xs:2.5,sm:3},borderRadius:3,boxShadow:2}}>
    <Stack direction="row" sx={{alignItems:'center',justifyContent:'space-between',mb:2}}>
      <Stack direction="row" spacing={1} sx={{alignItems:'center'}}>
        <Box sx={{display:'grid',placeItems:'center',width:32,height:32,borderRadius:2,bgcolor:'primary.light',color:'primary.main'}}><Sparkles size={16}/></Box>
        <Typography variant="h6" sx={{fontWeight:700}}>AI Summary</Typography>
      </Stack>
      <Tooltip title={sections?'Download summary':'Generate a summary to enable download'}>
        <span>
          <IconButton aria-label="Download summary" onClick={download} disabled={!sections} size="small" sx={{border:1,borderColor:'divider'}}>
            <Download size={16}/>
          </IconButton>
        </span>
      </Tooltip>
    </Stack>

    {!sections&&<Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">Paste a syllabus, textbook chapter, or lecture transcript — or upload a PDF or text file — and Tractus will generate a structured summary.</Typography>

      <TextField multiline fullWidth minRows={5} maxRows={12} placeholder="Paste text here…" value={pastedText} disabled={Boolean(file)}
        onChange={e=>{setPastedText(e.target.value);if(e.target.value)setFile(null)}}/>

      <Stack direction="row" spacing={1} sx={{alignItems:'center'}}>
        <Divider sx={{flex:1}}/><Typography variant="caption" color="text.secondary">or</Typography><Divider sx={{flex:1}}/>
      </Stack>

      <Stack direction="row" spacing={1.5} sx={{alignItems:'center'}}>
        <Button component="label" variant="outlined" startIcon={<Upload size={16}/>}>
          Upload file
          <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={e=>pickFile(e.target.files?.[0]??null)}/>
        </Button>
        {file&&<Chip icon={<FileText size={14}/>} label={file.name} onDelete={()=>{pickFile(null);if(inputRef.current)inputRef.current.value=''}}/>}
      </Stack>

      <Button variant="contained" size="large" disabled={!canSubmit} onClick={generate} startIcon={loading?<Loader2 size={16} className="spin"/>:<Sparkles size={16}/>} sx={{alignSelf:'flex-start','& .spin':{animation:'spin 1s linear infinite'},'@keyframes spin':{to:{transform:'rotate(360deg)'}}}}>
        {loading?'Summarizing…':'Generate summary'}
      </Button>

      {error&&<Alert severity="error" onClose={()=>setError(null)}>{error}</Alert>}
    </Stack>}

    {sections&&<Stack spacing={3}>
      {sourceName&&<Chip size="small" label={sourceName} sx={{alignSelf:'flex-start'}}/>}
      {truncated&&<Alert severity="warning">This source was long, so only the first ~{Math.floor(MAX_SOURCE_CHARS/1000)}k characters were sent for summarization — later sections may be missing.</Alert>}
      {error&&<Alert severity="error" onClose={()=>setError(null)}>{error}</Alert>}

      {sections.map((s,i)=><Box key={`${s.heading}-${i}`}>
        <Typography variant="subtitle1" sx={{fontWeight:700}}>{s.heading}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{mt:.5,mb:1.5,lineHeight:1.7}}>{s.intro}</Typography>
        <Box component="ul" sx={{m:0,pl:2.5}}>
          {s.bullets.map((b,j)=><Typography key={`${b.label}-${j}`} component="li" variant="body2" sx={{lineHeight:1.7,'&:not(:last-child)':{mb:1}}}>
            <Box component="span" sx={{fontWeight:700}}>{b.label}:</Box> {b.text}
          </Typography>)}
        </Box>
      </Box>)}

      <Button variant="outlined" size="small" disabled={loading} onClick={generate} startIcon={loading?<Loader2 size={14} className="spin"/>:<Sparkles size={14}/>} sx={{alignSelf:'flex-start','& .spin':{animation:'spin 1s linear infinite'},'@keyframes spin':{to:{transform:'rotate(360deg)'}}}}>
        {loading?'Regenerating…':'Regenerate'}
      </Button>
    </Stack>}
  </Card>;
}
