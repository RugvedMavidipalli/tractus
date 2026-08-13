'use client';
import {useRef,useState} from 'react';
import {BookOpen,ChevronRight,FileText,Loader2,Upload,X} from 'lucide-react';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Button from '@mui/material/Button'; import IconButton from '@mui/material/IconButton'; import Typography from '@mui/material/Typography'; import TextField from '@mui/material/TextField'; import Dialog from '@mui/material/Dialog'; import Chip from '@mui/material/Chip'; import Alert from '@mui/material/Alert'; import Card from '@mui/material/Card'; import CardActionArea from '@mui/material/CardActionArea'; import Divider from '@mui/material/Divider';
import {MAX_SOURCE_CHARS} from '@/lib/syllabus';
import type {SyllabusConcept} from '@/lib/syllabus';

const ACCEPT = '.pdf,.txt,.md,text/plain,application/pdf';

export function SyllabusPanel({onClose,onSelectConcept}:{onClose():void;onSelectConcept(concept:SyllabusConcept):void}){
  const [pastedText,setPastedText]=useState('');
  const [file,setFile]=useState<File|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [concepts,setConcepts]=useState<SyllabusConcept[]|null>(null);
  const [sourceName,setSourceName]=useState<string|null>(null);
  const [truncated,setTruncated]=useState(false);
  const inputRef=useRef<HTMLInputElement>(null);

  const canSubmit=!loading&&(Boolean(file)||pastedText.trim().length>0);

  const extract=async()=>{
    if(!canSubmit)return;
    setLoading(true);setError(null);setConcepts(null);setTruncated(false);
    try{
      let res:Response;
      if(file){
        const formData=new FormData();
        formData.append('file',file);
        res=await fetch('/api/syllabus',{method:'POST',body:formData});
      } else {
        res=await fetch('/api/syllabus',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:pastedText})});
      }
      const data:unknown=await res.json().catch(()=>null);
      if(!res.ok){
        const message=data&&typeof data==='object'&&typeof (data as {error?:unknown}).error==='string'?(data as {error:string}).error:'Something went wrong extracting concepts.';
        setError(message);
        return;
      }
      const payload=data as {concepts:SyllabusConcept[];sourceName?:string;truncated?:boolean};
      setConcepts(payload.concepts);
      setSourceName(payload.sourceName??null);
      setTruncated(Boolean(payload.truncated));
    } catch {
      setError('Network error — could not reach the server.');
    } finally {
      setLoading(false);
    }
  };

  const pickFile=(f:File|null)=>{setFile(f);if(f)setPastedText('')};

  return <Dialog fullScreen open onClose={onClose} aria-label="Syllabus concept extraction">
    <Box sx={{position:'relative',height:'100%',bgcolor:'background.default',overflowY:'auto'}}>
      <Box sx={{position:'absolute',left:{xs:20,sm:32},top:{xs:20,sm:32},zIndex:10,borderRadius:3,border:1,borderColor:'divider',bgcolor:'background.paper',px:2.5,py:1.5,boxShadow:3}}>
        <Typography variant="overline" color="primary" sx={{fontSize:'0.65rem',letterSpacing:'.1em'}}>Syllabus</Typography>
        <Typography variant="h6" sx={{fontWeight:700}}>Extract concepts from your course material</Typography>
      </Box>
      <IconButton aria-label="Close syllabus panel" onClick={onClose} sx={{position:'absolute',right:{xs:20,sm:32},top:{xs:20,sm:32},zIndex:10,bgcolor:'background.paper',border:1,borderColor:'divider','&:hover':{bgcolor:'action.hover'}}}><X size={18}/></IconButton>

      <Box sx={{maxWidth:720,mx:'auto',px:{xs:2.5,sm:4},pt:{xs:16,sm:20},pb:6}}>
        <Stack spacing={2.5}>
          <Typography variant="body2" color="text.secondary">Paste a syllabus, textbook chapter, or lecture transcript — or upload a PDF or text file — and Tractus will pull out the concepts it covers.</Typography>

          <TextField multiline fullWidth minRows={8} maxRows={16} placeholder="Paste text here…" value={pastedText} disabled={Boolean(file)}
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

          <Button variant="contained" size="large" disabled={!canSubmit} onClick={extract} startIcon={loading?<Loader2 size={16} className="spin"/>:<BookOpen size={16}/>} sx={{alignSelf:'flex-start','& .spin':{animation:'spin 1s linear infinite'},'@keyframes spin':{to:{transform:'rotate(360deg)'}}}}>
            {loading?'Extracting…':'Extract concepts'}
          </Button>

          {error&&<Alert severity="error" onClose={()=>setError(null)}>{error}</Alert>}

          {concepts&&<Box>
            <Stack direction="row" spacing={1} sx={{alignItems:'center',mb:1.5}}>
              <Typography variant="subtitle1" sx={{fontWeight:700}}>{concepts.length} concept{concepts.length===1?'':'s'} found</Typography>
              {sourceName&&<Chip size="small" label={sourceName}/>}
            </Stack>
            {truncated&&<Alert severity="warning" sx={{mb:1.5}}>This source was long, so only the first ~{Math.floor(MAX_SOURCE_CHARS/1000)}k characters were sent for extraction — concepts from later sections may be missing.</Alert>}
            {concepts.length===0&&<Typography variant="body2" color="text.secondary">No concepts could be identified in that source.</Typography>}
            <Stack spacing={1}>
              {concepts.map((c,i)=><Card key={`${c.name}-${i}`} variant="outlined">
                <CardActionArea onClick={()=>onSelectConcept(c)} sx={{p:1.5,display:'flex',alignItems:'center',justifyContent:'space-between',gap:1}}>
                  <Box sx={{minWidth:0}}>
                    <Typography variant="body2" sx={{fontWeight:700}}>{c.name}</Typography>
                    {c.description&&<Typography variant="caption" color="text.secondary">{c.description}</Typography>}
                  </Box>
                  <ChevronRight size={16} style={{flexShrink:0,opacity:.5}}/>
                </CardActionArea>
              </Card>)}
            </Stack>
          </Box>}
        </Stack>
      </Box>
    </Box>
  </Dialog>;
}
