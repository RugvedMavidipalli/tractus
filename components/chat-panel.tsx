'use client';
import {FormEvent,useMemo,useRef,useState} from 'react'; import {useChat} from '@ai-sdk/react'; import {DefaultChatTransport,type UIMessage} from 'ai';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Avatar from '@mui/material/Avatar'; import Typography from '@mui/material/Typography'; import TextField from '@mui/material/TextField'; import IconButton from '@mui/material/IconButton'; import Button from '@mui/material/Button'; import Alert from '@mui/material/Alert'; import CircularProgress from '@mui/material/CircularProgress';
import {ArrowUp,GitBranch,Sparkles,User} from 'lucide-react'; import {Markdown} from './markdown'; import {useTextSelection} from '@/hooks/use-text-selection'; import {useTreeStore} from '@/store/tree-store'; import {buildAncestorContext} from '@/lib/ancestor-context'; import type {ChatMessage,ChatNode} from '@/lib/types';
const contentOf=(m:UIMessage)=>m.parts.filter(p=>p.type==='text').map(p=>p.text).join('');
const formatTime=(ts:number)=>new Intl.DateTimeFormat(undefined,{month:'2-digit',day:'2-digit',year:'numeric',hour:'numeric',minute:'2-digit'}).format(ts);
export function ChatPanel({node,onBranch,compact}:{node:ChatNode;onBranch?:(id:string)=>void;compact?:boolean}){const addMessage=useTreeStore(s=>s.addMessage),createBranch=useTreeStore(s=>s.createBranch),nodes=useTreeStore(s=>s.nodes),tutorMode=useTreeStore(s=>s.tutorMode);const [input,setInput]=useState('');const box=useRef<HTMLDivElement>(null);const {selection,clear}=useTextSelection(box);const initial=useMemo<UIMessage[]>(()=>node.messages.map(m=>({id:m.id,role:m.role,parts:[{type:'text',text:m.content}]})),[node.messages]);
 const {messages,sendMessage,status,error}=useChat({id:node.id,messages:initial,transport:new DefaultChatTransport({api:'/api/chat'}),onFinish:({message})=>{const c=contentOf(message);if(c)addMessage(node.id,{id:message.id,role:'assistant',content:c,createdAt:Date.now()})}});
 const submit=(e:FormEvent)=>{e.preventDefault();const value=input.trim();if(!value||status==='streaming'||status==='submitted')return;const msg:ChatMessage={id:crypto.randomUUID(),role:'user',content:value,createdAt:Date.now()};addMessage(node.id,msg);const branchNote=node.excerpt?`The user branched from this excerpt: “${node.excerpt}”. Keep answers focused on it.`:undefined;const ancestorContext=buildAncestorContext(nodes,node.parentId);const systemPrompt=[branchNote,ancestorContext&&`Context from this branch's lineage — the earlier conversation it grew out of, oldest first:\n\n${ancestorContext}`].filter(Boolean).join('\n\n')||undefined;sendMessage({text:value},{body:{systemPrompt,tutorMode}});setInput('')};
 const avatarSize=compact?28:32;
 return <Box sx={{display:'flex',height:'100%',minHeight:0,flexDirection:'column',bgcolor:'background.default'}}>
  <Box ref={box} className="scrollbar" sx={{flex:1,overflowY:'auto',px:compact?2:{xs:2.5,sm:4,md:6},pt:compact?3:{xs:5,sm:6},pb:3}}>
   <Stack spacing={3} sx={{mx:'auto',maxWidth:compact?'none':720}}>
    {messages.length===0&&<Empty title={node.title} compact={compact}/>}
    {messages.map((m,i)=>{const c=contentOf(m);const ts=node.messages[i]?.createdAt;return <Stack key={m.id} direction="row" spacing={1.5} className="fade-in" sx={{alignItems:'flex-start'}}>
      <Avatar sx={{width:avatarSize,height:avatarSize,bgcolor:m.role==='user'?'action.selected':'primary.light',color:m.role==='user'?'text.secondary':'primary.main'}}>{m.role==='user'?<User size={16}/>:<Sparkles size={16}/>}</Avatar>
      <Box sx={{minWidth:0,flex:1}}>
        <Stack direction="row" spacing={1} sx={{alignItems:'baseline'}}>
          <Typography variant="body2" sx={{fontWeight:600}}>{m.role==='user'?'You':'Tractus'}</Typography>
          {ts!==undefined&&<Typography variant="caption" color="text.secondary">{formatTime(ts)}</Typography>}
        </Stack>
        <Markdown content={c}/>
      </Box>
    </Stack>})}
    {(status==='streaming'||status==='submitted')&&<Stack direction="row" spacing={1.5} sx={{alignItems:'center',pl:compact?0:6}}><CircularProgress size={16}/><Typography variant="body2" color="text.secondary">Following this thread…</Typography></Stack>}
    {error&&<Alert severity="error" sx={{ml:compact?0:6}}>{error.message.includes('503')?'No AI provider is configured. Your thought is saved locally; add AI_API_KEY to enable responses.':error.message}</Alert>}
   </Stack>
  </Box>
  {selection&&<Button variant="contained" size="small" startIcon={<GitBranch size={14}/>} aria-label={`Branch from “${selection.text.slice(0,60)}”`} sx={{position:'fixed',zIndex:50,left:selection.x,top:selection.y,transform:`translate(-50%, ${selection.placeBelow?'0':'-100%'})`,boxShadow:6}} onPointerDown={e=>e.preventDefault()} onClick={()=>{const id=createBranch(node.id,selection.text);clear();onBranch?.(id)}}>Branch</Button>}
  <Box component="form" onSubmit={submit} sx={{borderTop:1,borderColor:'divider',p:compact?1.5:{xs:1.5,sm:2.5}}}>
    <Stack direction="row" spacing={1} sx={{mx:'auto',maxWidth:compact?'none':720,alignItems:'flex-end'}}>
      <TextField fullWidth multiline maxRows={6} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit(e)}}} placeholder="Ask, connect, or deepen this branch…" variant="outlined" sx={{'& .MuiOutlinedInput-root':{borderRadius:3}}}/>
      <IconButton type="submit" color="primary" disabled={!input.trim()} aria-label="Send" sx={{bgcolor:'primary.main',color:'primary.contrastText','&:hover':{bgcolor:'primary.dark'},'&.Mui-disabled':{bgcolor:'action.disabledBackground'}}}><ArrowUp size={18}/></IconButton>
    </Stack>
    {!compact&&<Typography variant="caption" align="center" color="text.secondary" sx={{display:'block',mt:1.5,textTransform:'uppercase',letterSpacing:'.08em',fontWeight:600,fontSize:'0.65rem'}}>Select a passage to open a new branch</Typography>}
  </Box>
 </Box>;
}
function Empty({title,compact}:{title:string;compact?:boolean}){return <Box className="fade-in" sx={{textAlign:'center',py:compact?4:{xs:8,sm:12}}}>
  <Avatar sx={{mx:'auto',mb:2,width:44,height:44,bgcolor:'primary.light',color:'primary.main'}}><Sparkles size={20}/></Avatar>
  <Typography variant="overline" color="text.secondary" sx={{display:'block',mb:.5}}>A fresh direction</Typography>
  <Typography variant={compact?'h6':'h4'} sx={{fontWeight:700}}>Explore “{title}”</Typography>
  <Typography variant="body2" color="text.secondary" sx={{mx:'auto',mt:1.5,maxWidth:compact?280:420}}>This branch is an open canvas. Ask a focused question or add context to begin mapping the idea.</Typography>
</Box>}
