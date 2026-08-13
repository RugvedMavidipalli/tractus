'use client';
import {FormEvent,useMemo,useRef,useState} from 'react'; import {useChat} from '@ai-sdk/react'; import {DefaultChatTransport,type UIMessage} from 'ai';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Avatar from '@mui/material/Avatar'; import Typography from '@mui/material/Typography'; import TextField from '@mui/material/TextField'; import IconButton from '@mui/material/IconButton'; import Button from '@mui/material/Button'; import Alert from '@mui/material/Alert'; import CircularProgress from '@mui/material/CircularProgress';
import {ArrowUp,ChevronDown,GitBranch,Sparkles} from 'lucide-react'; import {Markdown} from './markdown'; import {useTextSelection} from '@/hooks/use-text-selection'; import {useTreeStore} from '@/store/tree-store'; import {buildAncestorContext} from '@/lib/ancestor-context'; import type {ChatMessage,ChatNode} from '@/lib/types';
const contentOf=(m:UIMessage)=>m.parts.filter(p=>p.type==='text').map(p=>p.text).join('');
const formatTime=(ts:number)=>new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'}).format(ts);

export function ChatPanel({node,onBranch}:{node:ChatNode;onBranch?:(id:string)=>void}){
 const addMessage=useTreeStore(s=>s.addMessage),createBranch=useTreeStore(s=>s.createBranch),nodes=useTreeStore(s=>s.nodes);
 const [input,setInput]=useState('');const box=useRef<HTMLDivElement>(null);const {selection,clear}=useTextSelection(box);
 const initial=useMemo<UIMessage[]>(()=>node.messages.map(m=>({id:m.id,role:m.role,parts:[{type:'text',text:m.content}]})),[node.messages]);
 const {messages,sendMessage,status,error}=useChat({id:node.id,messages:initial,transport:new DefaultChatTransport({api:'/api/chat'}),onFinish:({message})=>{const c=contentOf(message);if(c)addMessage(node.id,{id:message.id,role:'assistant',content:c,createdAt:Date.now()})}});
 const submit=(e:FormEvent)=>{e.preventDefault();const value=input.trim();if(!value||status==='streaming'||status==='submitted')return;const msg:ChatMessage={id:crypto.randomUUID(),role:'user',content:value,createdAt:Date.now()};addMessage(node.id,msg);const branchNote=node.excerpt?`The user branched from this excerpt: “${node.excerpt}”. Keep answers focused on it.`:undefined;const ancestorContext=buildAncestorContext(nodes,node.parentId);const systemPrompt=[branchNote,ancestorContext&&`Context from this branch's lineage — the earlier conversation it grew out of, oldest first:\n\n${ancestorContext}`].filter(Boolean).join('\n\n')||undefined;sendMessage({text:value},{body:{systemPrompt}});setInput('')};

 return <Box sx={{display:'flex',height:'100%',minHeight:0,flexDirection:'column'}}>
  <Box ref={box} className="scrollbar" sx={{flex:1,overflowY:'auto',px:2,py:2.5}}>
   <Stack spacing={2}>
    {messages.length===0&&<Empty title={node.title}/>}
    {messages.map((m,i)=>{
      const c=contentOf(m);const ts=node.messages[i]?.createdAt;const isUser=m.role==='user';
      return <Stack key={m.id} className="fade-in" sx={{alignItems:isUser?'flex-end':'flex-start'}}>
        {isUser
          ?<Box sx={{maxWidth:'85%',bgcolor:'primary.light',color:'text.primary',borderRadius:3,borderTopRightRadius:6,px:2,py:1.1}}><Typography variant="body2" sx={{whiteSpace:'pre-wrap',lineHeight:1.6}}>{c}</Typography></Box>
          :<Stack direction="row" spacing={1} sx={{maxWidth:'92%',alignItems:'flex-start'}}>
            <Avatar sx={{width:26,height:26,bgcolor:'primary.main',color:'primary.contrastText',flexShrink:0}}><Sparkles size={13}/></Avatar>
            <Box sx={{bgcolor:'background.default',border:1,borderColor:'primary.light',borderRadius:3,borderTopLeftRadius:6,px:2,py:1.1,minWidth:0}}><Markdown content={c}/></Box>
          </Stack>}
        {ts!==undefined&&<Typography variant="caption" color="text.secondary" sx={{mt:.4,px:.5,fontSize:'0.68rem'}}>{formatTime(ts)}</Typography>}
      </Stack>;
    })}
    {(status==='streaming'||status==='submitted')&&<Stack direction="row" spacing={1} sx={{alignItems:'center'}}><CircularProgress size={14}/><Typography variant="caption" color="text.secondary">Tutor is thinking…</Typography></Stack>}
    {error&&<Alert severity="error">{error.message.includes('503')?'No AI provider is configured. Your thought is saved locally; add AI_API_KEY to enable responses.':error.message}</Alert>}
   </Stack>
  </Box>
  {selection&&<Button variant="contained" size="small" startIcon={<GitBranch size={14}/>} aria-label={`Branch from “${selection.text.slice(0,60)}”`} sx={{position:'fixed',zIndex:50,left:selection.x,top:selection.y,transform:`translate(-50%, ${selection.placeBelow?'0':'-100%'})`,boxShadow:6}} onPointerDown={e=>e.preventDefault()} onClick={()=>{const id=createBranch(node.id,selection.text);clear();onBranch?.(id)}}>Branch</Button>}
  <Box component="form" onSubmit={submit} sx={{borderTop:1,borderColor:'divider',p:1.5}}>
    <Stack direction="row" spacing={.5} sx={{alignItems:'flex-end',bgcolor:'background.default',border:1,borderColor:'divider',borderRadius:4,pl:1.75,pr:.75,py:.5}}>
      <TextField fullWidth multiline maxRows={5} variant="standard" value={input} onChange={e=>setInput(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit(e)}}}
        placeholder="Ask AI assistant…" slotProps={{input:{disableUnderline:true}}} sx={{py:.5}}/>
      <IconButton size="small" disabled aria-label="More options" title="More options (coming soon)"><ChevronDown size={16}/></IconButton>
      <IconButton type="submit" size="small" disabled={!input.trim()} aria-label="Send" sx={{bgcolor:'primary.main',color:'primary.contrastText','&:hover':{bgcolor:'primary.dark'},'&.Mui-disabled':{bgcolor:'action.disabledBackground'}}}><ArrowUp size={16}/></IconButton>
    </Stack>
  </Box>
 </Box>;
}

function Empty({title}:{title:string}){return <Box className="fade-in" sx={{textAlign:'center',py:6}}>
  <Avatar sx={{mx:'auto',mb:1.5,width:40,height:40,bgcolor:'primary.light',color:'primary.main'}}><Sparkles size={18}/></Avatar>
  <Typography variant="subtitle2" sx={{fontWeight:700}}>Ask about &ldquo;{title}&rdquo;</Typography>
  <Typography variant="caption" color="text.secondary" sx={{display:'block',mx:'auto',mt:1,maxWidth:260}}>Select a passage anywhere in this thread to branch into a focused sub-topic.</Typography>
</Box>}
