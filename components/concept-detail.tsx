'use client';
import {useEffect,useState} from 'react';
import {Sparkles,X} from 'lucide-react';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Dialog from '@mui/material/Dialog'; import IconButton from '@mui/material/IconButton'; import Typography from '@mui/material/Typography'; import CircularProgress from '@mui/material/CircularProgress'; import Alert from '@mui/material/Alert';
import {Markdown} from './markdown'; import {ChatPanel} from './chat-panel';
import type {ChatNode} from '@/lib/types';

export function ConceptDetail({node,onClose,onBranch}:{node:ChatNode;onClose():void;onBranch?(id:string):void}){
  const [notes,setNotes]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);

  useEffect(()=>{
    let cancelled=false;
    fetch('/api/concept-notes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:node.concept??node.title,description:node.excerpt})})
      .then(async res=>{
        const data:unknown=await res.json().catch(()=>null);
        if(cancelled)return;
        if(!res.ok){
          const message=data&&typeof data==='object'&&typeof (data as {error?:unknown}).error==='string'?(data as {error:string}).error:'Could not generate notes.';
          setError(message);
          return;
        }
        setNotes((data as {notes:string}).notes);
      })
      .catch(()=>{if(!cancelled)setError('Network error — could not reach the server.')})
      .finally(()=>{if(!cancelled)setLoading(false)});
    return ()=>{cancelled=true};
  },[node.id,node.concept,node.title,node.excerpt]);

  return <Dialog fullScreen open onClose={onClose} aria-label={`Concept: ${node.title}`}>
    <Box sx={{display:'flex',flexDirection:'column',height:'100%',bgcolor:'background.default'}}>
      <Stack direction="row" sx={{alignItems:'center',justifyContent:'space-between',px:{xs:2.5,sm:4},py:2,borderBottom:1,borderColor:'divider',flexShrink:0,bgcolor:'background.paper'}}>
        <Box>
          <Typography variant="overline" color="primary" sx={{fontSize:'0.65rem',letterSpacing:'.1em'}}>Concept</Typography>
          <Typography variant="h6" sx={{fontWeight:700}}>{node.title}</Typography>
        </Box>
        <IconButton aria-label="Close concept view" onClick={onClose}><X size={18}/></IconButton>
      </Stack>
      <Box sx={{display:'flex',flex:1,minHeight:0,flexDirection:{xs:'column',md:'row'}}}>
        <Box className="scrollbar" sx={{width:{xs:'100%',md:380},flexShrink:0,borderRight:{md:1},borderBottom:{xs:1,md:0},borderColor:'divider',overflowY:'auto',p:{xs:2.5,sm:3}}}>
          <Stack direction="row" spacing={1} sx={{alignItems:'center',mb:1.5,color:'primary.main'}}>
            <Sparkles size={16}/>
            <Typography variant="subtitle2" sx={{fontWeight:700,color:'text.primary'}}>Notes</Typography>
          </Stack>
          {loading&&<Stack direction="row" spacing={1.5} sx={{alignItems:'center',py:2}}><CircularProgress size={16}/><Typography variant="body2" color="text.secondary">Generating notes…</Typography></Stack>}
          {error&&<Alert severity="error" onClose={()=>setError(null)}>{error}</Alert>}
          {notes&&<Markdown content={notes}/>}
        </Box>
        <Box sx={{flex:1,minHeight:0}}><ChatPanel key={node.id} node={node} onBranch={onBranch} compact/></Box>
      </Box>
    </Box>
  </Dialog>;
}
