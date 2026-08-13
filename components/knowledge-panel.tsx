'use client';
import {useMemo,useState} from 'react';
import {BookOpen,Brain,Check,Inbox,Link2,Pin,Plus,Search,Star,Trash2} from 'lucide-react';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Button from '@mui/material/Button'; import TextField from '@mui/material/TextField'; import InputAdornment from '@mui/material/InputAdornment'; import Typography from '@mui/material/Typography'; import Card from '@mui/material/Card'; import IconButton from '@mui/material/IconButton'; import Select from '@mui/material/Select'; import MenuItem from '@mui/material/MenuItem'; import Chip from '@mui/material/Chip';
import {backlinksFor,searchNodes} from '@/lib/knowledge';
import {nodeToReviewContent} from '@/lib/review-cards';
import type {ChatNode,NoteBlock,NoteBlockType} from '@/lib/types';
import {useTreeStore} from '@/store/tree-store';
import {useReviewCardStore} from '@/store/review-store';

const blockLabels:Record<NoteBlockType,string>={paragraph:'Text',heading:'Heading',checklist:'Checklist',code:'Code',quote:'Quote'};
const Label=({children}:{children:React.ReactNode})=><Typography variant="overline" color="text.secondary" sx={{display:'block',mb:1,fontSize:'0.65rem',letterSpacing:'.08em'}}>{children}</Typography>;
export function KnowledgePanel({node}:{node:ChatNode}){const store=useTreeStore();const addReviewCard=useReviewCardStore(s=>s.addCard);const hasReviewCard=useReviewCardStore(s=>Object.values(s.cards).some(c=>c.nodeId===node.id));const [query,setQuery]=useState('');const results=useMemo(()=>searchNodes(store.nodes,query),[store.nodes,query]);const backlinks=useMemo(()=>backlinksFor(node,store.nodes),[node,store.nodes]);const blocks=node.blocks??[];const update=(id:string,patch:Partial<NoteBlock>)=>store.updateBlocks(node.id,blocks.map(b=>b.id===id?{...b,...patch}:b));const add=(type:NoteBlockType='paragraph')=>store.updateBlocks(node.id,[...blocks,{id:crypto.randomUUID(),type,content:''}]);
const [generating,setGenerating]=useState(false);const [cardError,setCardError]=useState<string|null>(null);
const generateCard=async()=>{if(hasReviewCard)return;setGenerating(true);setCardError(null);try{const res=await fetch('/api/review-cards',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:nodeToReviewContent(node)})});const data:unknown=await res.json().catch(()=>null);const draft=data as {question?:unknown;answer?:unknown;error?:unknown};if(!res.ok||typeof draft?.question!=='string'||typeof draft?.answer!=='string'){setCardError(typeof draft?.error==='string'?draft.error:'Could not generate a card.');return}addReviewCard(node.id,{question:draft.question,answer:draft.answer})}catch{setCardError('Network error — try again.')}finally{setGenerating(false)}};
return <Stack spacing={3}>
  <Stack direction="row" spacing={1}><Button fullWidth variant="outlined" startIcon={<BookOpen size={16}/>} onClick={()=>store.getOrCreateDailyNote()}>Today</Button><Button fullWidth variant="outlined" startIcon={<Inbox size={16}/>} onClick={()=>store.createInboxNote()}>Inbox</Button></Stack>
  <TextField fullWidth placeholder="Search notes…" value={query} onChange={e=>setQuery(e.target.value)} slotProps={{input:{startAdornment:<InputAdornment position="start"><Search size={16}/></InputAdornment>}}}/>
  {query&&<Stack spacing={.5}>{results.map(result=><Button key={result.id} onClick={()=>{store.setActive(result.id);setQuery('')}} sx={{justifyContent:'flex-start',textAlign:'left'}} startIcon={result.pinned?<Pin size={12}/>:undefined}><Typography noWrap variant="body2">{result.title}</Typography></Button>)}</Stack>}
  <Stack direction="row" spacing={1}><Button fullWidth variant="outlined" color={node.favorite?'primary':'inherit'} startIcon={<Star size={16} fill={node.favorite?'currentColor':'none'}/>} onClick={()=>store.toggleFavorite(node.id)}>Favorite</Button><Button fullWidth variant="outlined" color={node.pinned?'primary':'inherit'} startIcon={<Pin size={16} fill={node.pinned?'currentColor':'none'}/>} onClick={()=>store.togglePinned(node.id)}>Pin</Button></Stack>
  <Box><Button fullWidth variant="outlined" startIcon={<Brain size={16}/>} onClick={generateCard} disabled={generating||hasReviewCard}>{hasReviewCard?'Already in review queue':generating?'Generating…':'Add to review queue'}</Button>{cardError&&<Typography variant="caption" color="error" sx={{display:'block',mt:.5}}>{cardError}</Typography>}</Box>
  <Box><Label>Tags</Label><TextField fullWidth value={(node.tags??[]).join(', ')} onChange={e=>store.setTags(node.id,e.target.value.split(','))} placeholder="research, systems"/></Box>
  <Box>
    <Stack direction="row" sx={{alignItems:'center',justifyContent:'space-between',mb:1}}>
      <Typography variant="overline" color="text.secondary" sx={{fontSize:'0.65rem',letterSpacing:'.08em'}}>Note blocks</Typography>
      <Select size="small" displayEmpty value="" onChange={e=>{add(e.target.value as NoteBlockType)}} renderValue={()=><Plus size={14}/>} sx={{minWidth:44}}>
        {Object.entries(blockLabels).map(([value,label])=><MenuItem key={value} value={value}>{label}</MenuItem>)}
      </Select>
    </Stack>
    <Stack spacing={1}>
      {blocks.map(block=><Card key={block.id} variant="outlined" sx={{p:1,display:'flex',alignItems:'flex-start',gap:1}}>
        {block.type==='checklist'&&<IconButton size="small" onClick={()=>update(block.id,{checked:!block.checked})} aria-label={block.checked?'Mark incomplete':'Mark complete'} sx={{mt:.5,border:1,borderColor:'divider',borderRadius:1,width:20,height:20}}>{block.checked&&<Check size={12}/>}</IconButton>}
        <TextField multiline fullWidth variant="standard" value={block.content} onChange={e=>update(block.id,{content:e.target.value})} minRows={block.type==='heading'?1:2} placeholder={block.type==='paragraph'?'Write a note or [[link a note]]…':blockLabels[block.type]}
          slotProps={{input:{disableUnderline:true,sx:{fontWeight:block.type==='heading'?700:400,fontSize:block.type==='heading'?'1.2rem':undefined,fontFamily:block.type==='code'?'ui-monospace,monospace':undefined,fontStyle:block.type==='quote'?'italic':undefined,borderLeft:block.type==='quote'?'2px solid':undefined,borderColor:'divider',pl:block.type==='quote'?1.5:0}}}}/>
        <IconButton size="small" onClick={()=>store.updateBlocks(node.id,blocks.filter(b=>b.id!==block.id))} aria-label="Delete block"><Trash2 size={14}/></IconButton>
      </Card>)}
      {blocks.length===0&&<Button fullWidth variant="outlined" sx={{borderStyle:'dashed',py:2}} startIcon={<Plus size={16}/>} onClick={()=>add()}>Add a note block</Button>}
    </Stack>
  </Box>
  <Box>
    <Stack direction="row" spacing={.5} sx={{alignItems:'center',mb:1}}><Link2 size={12}/><Typography variant="overline" color="text.secondary" sx={{fontSize:'0.65rem',letterSpacing:'.08em'}}>Backlinks</Typography></Stack>
    {backlinks.length?<Stack spacing={.5}>{backlinks.map(link=><Button key={link.id} onClick={()=>store.setActive(link.id)} sx={{justifyContent:'flex-start'}}><Typography noWrap variant="body2">{link.title}</Typography></Button>)}</Stack>:<Typography variant="caption" color="text.secondary">Reference this note with <Chip size="small" label={`[[${node.title}]]`}/></Typography>}
  </Box>
  <Box><Label>Source</Label><TextField fullWidth type="url" value={node.sources?.[0]?.url??''} onChange={e=>store.setSources(node.id,e.target.value?[{...(node.sources?.[0]??{}),url:e.target.value,capturedAt:node.sources?.[0]?.capturedAt??Date.now()}]:[])} placeholder="https://…"/></Box>
</Stack>}
