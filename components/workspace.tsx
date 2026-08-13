'use client';
import {useEffect,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowLeft,Brain,Check,ChevronRight,GitFork,LogOut,Pencil,Plus,Share2,Sparkles,Trash2,X} from 'lucide-react';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Button from '@mui/material/Button'; import Badge from '@mui/material/Badge'; import IconButton from '@mui/material/IconButton'; import Typography from '@mui/material/Typography'; import TextField from '@mui/material/TextField'; import Menu from '@mui/material/Menu'; import MenuItem from '@mui/material/MenuItem'; import ListItemText from '@mui/material/ListItemText'; import Tabs from '@mui/material/Tabs'; import Tab from '@mui/material/Tab'; import Card from '@mui/material/Card'; import Drawer from '@mui/material/Drawer';
import {useTreeStore} from '@/store/tree-store'; import {logoutApi} from '@/lib/api-client'; import {useReviewCardStore,dueCards} from '@/store/review-store'; import {ChatPanel} from './chat-panel'; import {ConceptDetail} from './concept-detail'; import {ReviewCardButton} from './review-card-button'; import {ReviewSession} from './review-session'; import {SyllabusPanel} from './syllabus-panel'; import {AiNotesPanel} from './ai-notes-panel'; import {AiSummaryPanel} from './ai-summary-panel'; import {AiFlashcardsPanel} from './ai-flashcards-panel'; import {AiQuizzesPanel} from './ai-quizzes-panel'; import {ThemeToggle} from './theme-toggle'; import type {ChatNode} from '@/lib/types'; import type {SyllabusConcept} from '@/lib/syllabus';

type TabKey='content'|'notes'|'summary'|'flashcards'|'quizzes';
const TABS:Array<{key:TabKey;label:string}>=[
  {key:'content',label:'Original Content'},
  {key:'notes',label:'AI Notes'},
  {key:'summary',label:'AI Summary'},
  {key:'flashcards',label:'AI Flashcards'},
  {key:'quizzes',label:'AI Quizzes'},
];

export function Workspace(){
  const store=useTreeStore();
  const router=useRouter();
  const reviewCards=useReviewCardStore(s=>s.cards);
  const rateReviewCard=useReviewCardStore(s=>s.rate);
  const [tab,setTab]=useState<TabKey>('content');
  const [tutorId,setTutorId]=useState(store.activeId);
  const [conceptId,setConceptId]=useState<string|null>(null);
  const [reviewSession,setReviewSession]=useState(false);
  const [tutorDrawerOpen,setTutorDrawerOpen]=useState(false);
  const [sessionMenuAnchor,setSessionMenuAnchor]=useState<HTMLElement|null>(null);
  const [editingTitle,setEditingTitle]=useState(false);
  const [titleDraft,setTitleDraft]=useState('');
  const [shared,setShared]=useState(false);
  const [sourceText,setSourceText]=useState('');
  const [sourceName,setSourceName]=useState<string|undefined>(undefined);
  const [syncedHydration,setSyncedHydration]=useState(false);
  useEffect(()=>{void useTreeStore.getState().init();useReviewCardStore.persist.rehydrate()},[]);
  const due=useMemo(()=>dueCards(reviewCards),[reviewCards]);
  if(store.hydrated&&!syncedHydration){setSyncedHydration(true);setTutorId(store.activeId)}

  const logout=async()=>{await logoutApi().catch(()=>{});router.push('/login');router.refresh()};
  const switchSession=async(id:string)=>{setSessionMenuAnchor(null);await store.switchSession(id);setTutorId(useTreeStore.getState().rootId);setTab('content')};
  const newSession=async()=>{setSessionMenuAnchor(null);await store.createSession();setTutorId(useTreeStore.getState().rootId);setTab('content')};
  const deleteSession=async(id:string)=>{
    if(store.sessions.length<=1||!window.confirm('Delete this session and all its branches? This cannot be undone.'))return;
    await store.deleteSession(id);
    setTutorId(useTreeStore.getState().rootId);
  };
  const share=async()=>{try{await navigator.clipboard.writeText(window.location.href);setShared(true);setTimeout(()=>setShared(false),1500)}catch{/* clipboard unavailable */}};

  const session=store.sessions.find(s=>s.id===store.sessionId);
  const startEditTitle=()=>{setTitleDraft(session?.title??'');setEditingTitle(true)};
  const commitTitle=async()=>{
    const trimmed=titleDraft.trim();
    setEditingTitle(false);
    if(trimmed&&store.sessionId&&trimmed!==session?.title)await store.renameSession(store.sessionId,trimmed);
  };

  const tutorNode=store.nodes[tutorId]||store.nodes[store.rootId];
  const conceptNode=conceptId?store.nodes[conceptId]:null;
  const openConcept=(concept:SyllabusConcept)=>{
    const id=store.openConceptBranch(concept.name,concept.description);
    setConceptId(id);
  };

  if(!tutorNode)return null;

  const tabContent=(node:ChatNode)=>{
    switch(tab){
      case 'content':return <SyllabusPanel onSelectConcept={openConcept} onSourceChange={s=>{setSourceText(s.text);setSourceName(s.sourceName)}}/>;
      case 'notes':return <AiNotesPanel sourceText={sourceText} sourceName={sourceName}/>;
      case 'summary':return <AiSummaryPanel sourceText={sourceText}/>;
      case 'flashcards':return <FlashcardsTab node={node}/>;
      case 'quizzes':return <AiQuizzesPanel sourceText={sourceText}/>;
    }
  };

  return <Box sx={{height:'100dvh',overflow:'hidden',bgcolor:'background.default',p:{xs:0,sm:2}}}>
    <Box sx={{display:'flex',height:'100%',flexDirection:'column',overflow:'hidden',bgcolor:'background.paper',border:{sm:1},borderColor:'divider',borderRadius:{sm:5},boxShadow:{sm:'0 24px 60px -32px rgba(80,60,180,.28)'}}}>
      <Stack direction="row" component="header" sx={{alignItems:'center',justifyContent:'space-between',gap:2,flexWrap:'wrap',px:{xs:2,sm:3},py:2,borderBottom:1,borderColor:'divider',flexShrink:0}}>
        <Stack direction="row" spacing={1} sx={{alignItems:'center',minWidth:0,flexWrap:'wrap'}}>
          <Box sx={{display:'grid',placeItems:'center',width:30,height:30,borderRadius:2,bgcolor:'primary.main',color:'primary.contrastText',flexShrink:0}}><GitFork size={14}/></Box>
          <Typography variant="subtitle2" sx={{fontWeight:700,display:{xs:'none',sm:'block'},mr:1.5}}>Tractus</Typography>
          <Button onClick={e=>setSessionMenuAnchor(e.currentTarget)} sx={{textTransform:'none',minWidth:0,p:0,color:'text.secondary',fontWeight:500,fontSize:'0.85rem','&:hover':{bgcolor:'transparent',color:'text.primary'}}}>Home</Button>
          <ChevronRight size={13} style={{opacity:.5,flexShrink:0}}/>
          {editingTitle
            ?<TextField autoFocus size="small" value={titleDraft} onChange={e=>setTitleDraft(e.target.value)}
                onBlur={()=>void commitTitle()}
                onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void commitTitle()}if(e.key==='Escape'){setEditingTitle(false)}}}
                sx={{'& .MuiInputBase-input':{py:.4,fontSize:'0.85rem',fontWeight:600}}}/>
            :<Stack direction="row" spacing={.4} sx={{alignItems:'center',minWidth:0}}>
              <Typography variant="body2" noWrap sx={{fontWeight:700,maxWidth:220}}>{session?.title??'Session'}</Typography>
              <IconButton size="small" onClick={startEditTitle} aria-label="Rename session" title="Rename session" sx={{p:.4}}><Pencil size={12}/></IconButton>
            </Stack>}
          <Menu anchorEl={sessionMenuAnchor} open={Boolean(sessionMenuAnchor)} onClose={()=>setSessionMenuAnchor(null)}>
            {store.sessions.map(s=><MenuItem key={s.id} selected={s.id===store.sessionId} onClick={()=>void switchSession(s.id)} sx={{gap:1}}>
              <ListItemText slotProps={{primary:{noWrap:true,sx:{maxWidth:200}}}}>{s.title}</ListItemText>
              <IconButton size="small" edge="end" aria-label="Delete session" title="Delete session" disabled={store.sessions.length<=1} onClick={e=>{e.stopPropagation();void deleteSession(s.id)}}><Trash2 size={13}/></IconButton>
            </MenuItem>)}
          </Menu>
        </Stack>
        <Stack direction="row" spacing={1} sx={{alignItems:'center',flexShrink:0}}>
          <ThemeToggle/>
          <IconButton size="small" onClick={logout} aria-label="Log out" title="Log out" sx={{border:1,borderColor:'divider'}}><LogOut size={16}/></IconButton>
          <Button variant="contained" onClick={()=>void newSession()} startIcon={<Plus size={16}/>} sx={{borderRadius:999,px:2.5}}>New Session</Button>
        </Stack>
      </Stack>

      <Stack direction="row" sx={{alignItems:'center',justifyContent:'space-between',gap:1,px:{xs:1.5,sm:3},pt:1.5,borderBottom:1,borderColor:'divider',flexShrink:0}}>
        <Tabs value={tab} onChange={(_,v:TabKey)=>setTab(v)} variant="scrollable" scrollButtons={false} sx={{minHeight:0,flex:1,minWidth:0,'& .MuiTabs-flexContainer':{gap:.5}}}>
          {TABS.map(t=><Tab key={t.key} value={t.key} label={t.label} sx={{px:1.75,py:1}}/>)}
        </Tabs>
        <Stack direction="row" spacing={.5} sx={{flexShrink:0,pb:1}}>
          <IconButton size="small" onClick={()=>void share()} aria-label="Copy share link" title="Copy share link">{shared?<Check size={16}/>:<Share2 size={16}/>}</IconButton>
        </Stack>
      </Stack>

      <Box sx={{position:'relative',display:'flex',minHeight:0,flex:1,overflow:'hidden'}}>
        <Box component="section" sx={{flex:1,minWidth:0,overflowY:'auto',p:{xs:2.5,sm:4}}}>{tabContent(tutorNode)}</Box>
        <Box component="aside" sx={{display:{xs:'none',lg:'flex'},flexDirection:'column',width:400,flexShrink:0,borderLeft:1,borderColor:'divider'}}>
          <AiTutorPanel node={tutorNode} due={due.length} onOpenReview={()=>setReviewSession(true)}/>
        </Box>
        <IconButton onClick={()=>setTutorDrawerOpen(true)} aria-label="Open AI Tutor" sx={{display:{xs:'inline-flex',lg:'none'},position:'absolute',right:16,bottom:16,width:52,height:52,bgcolor:'primary.main',color:'primary.contrastText',boxShadow:6,'&:hover':{bgcolor:'primary.dark'}}}><Sparkles size={20}/></IconButton>
        <Drawer anchor="right" open={tutorDrawerOpen} onClose={()=>setTutorDrawerOpen(false)} slotProps={{paper:{sx:{width:{xs:'100%',sm:400},maxWidth:'100%'}}}}>
          <AiTutorPanel node={tutorNode} due={due.length} onOpenReview={()=>{setTutorDrawerOpen(false);setReviewSession(true)}}/>
        </Drawer>
      </Box>
    </Box>
    {reviewSession&&<ReviewSession cards={due} onRate={rateReviewCard} onClose={()=>setReviewSession(false)}/>}
    {conceptNode&&<ConceptDetail key={conceptNode.id} node={conceptNode} onClose={()=>setConceptId(null)} onBranch={id=>{setConceptId(null);store.setActive(id);setTutorId(id)}}/>}
  </Box>;
}

function AiTutorPanel({node,due,onOpenReview}:{node:ChatNode;due:number;onOpenReview():void}){
  const nodes=useTreeStore(s=>s.nodes);
  const [threadPath,setThreadPath]=useState<string[]>([]);
  const visibleThreadPath=useMemo(()=>{
    let validLength=0;
    for(const [index,id] of threadPath.entries()){
      const current=nodes[id];
      const parent=index===0?node:nodes[threadPath[index-1]];
      if(!current||!parent||current.parentId!==parent.id)break;
      validLength=index+1;
    }
    return threadPath.slice(0,validLength);
  },[node,nodes,threadPath]);
  const threadNode=visibleThreadPath.length?nodes[visibleThreadPath[visibleThreadPath.length-1]]:undefined;
  const openThread=(id:string)=>setThreadPath(path=>path.includes(id)?path.slice(0,path.indexOf(id)+1):[...path,id]);
  const backFromThread=()=>setThreadPath(path=>path.slice(0,-1));
  const closeThread=()=>setThreadPath([]);

  return <Stack sx={{height:'100%',minHeight:0}}>
    <Stack direction="row" sx={{alignItems:'center',justifyContent:'space-between',px:2,py:1.5,borderBottom:1,borderColor:'divider',flexShrink:0}}>
      <Stack direction="row" spacing={1} sx={{alignItems:'center'}}>
        <Box sx={{display:'grid',placeItems:'center',width:26,height:26,borderRadius:1.5,bgcolor:'primary.main',color:'primary.contrastText'}}><Sparkles size={13}/></Box>
        <Typography variant="subtitle2" sx={{fontWeight:700}}>AI Tutor</Typography>
      </Stack>
      <Badge badgeContent={due} color="primary" max={99} overlap="circular">
        <IconButton size="small" onClick={onOpenReview} aria-label={`${due} concepts due for review`} disabled={due===0}><Brain size={16}/></IconButton>
      </Badge>
    </Stack>
    <Stack direction="row" spacing={.75} sx={{alignItems:'center',px:2,py:1,borderBottom:1,borderColor:'divider',flexShrink:0}}>
      <Typography variant="caption" color="primary" sx={{fontWeight:700,letterSpacing:'.04em'}}>MAIN CONVERSATION</Typography>
      <Typography variant="caption" color="text.secondary" noWrap sx={{minWidth:0}}>· {node.title}</Typography>
    </Stack>
    <Box sx={{position:'relative',flex:1,minHeight:0,overflow:'hidden'}}>
      <ChatPanel key={node.id} node={node} onOpenThread={openThread}/>
      {threadNode&&<ThreadPanel node={threadNode} parent={threadNode.parentId?nodes[threadNode.parentId]:undefined} depth={visibleThreadPath.length} onBack={backFromThread} onClose={closeThread} onOpenThread={openThread}/>}
    </Box>
  </Stack>;
}

function ThreadPanel({node,parent,depth,onBack,onClose,onOpenThread}:{node:ChatNode;parent?:ChatNode;depth:number;onBack():void;onClose():void;onOpenThread(id:string):void}){
  return <Box component="section" role="dialog" aria-label={`Thread: ${node.title}`} className="thread-panel-in" sx={{position:'absolute',inset:0,zIndex:2,display:'flex',flexDirection:'column',bgcolor:'background.paper',boxShadow:'-16px 0 36px -28px rgba(30,25,70,.45)'}}>
    <Stack direction="row" sx={{alignItems:'center',justifyContent:'space-between',gap:1,px:1.25,py:1.1,borderBottom:1,borderColor:'divider',flexShrink:0}}>
      <Stack direction="row" spacing={.5} sx={{alignItems:'center',minWidth:0}}>
        <IconButton size="small" onClick={onBack} aria-label={depth>1?'Back to previous thread':'Back to main conversation'} title={depth>1?'Back to previous thread':'Back to main conversation'}><ArrowLeft size={17}/></IconButton>
        <Box sx={{minWidth:0}}>
          <Typography variant="caption" color="primary" sx={{display:'block',fontWeight:700,letterSpacing:'.04em'}}>THREAD</Typography>
          <Typography variant="subtitle2" noWrap sx={{fontWeight:700}}>{node.title}</Typography>
        </Box>
      </Stack>
      <IconButton size="small" onClick={onClose} aria-label="Close thread" title="Close thread"><X size={17}/></IconButton>
    </Stack>
    <Box sx={{px:2,py:1.25,borderBottom:1,borderColor:'divider',bgcolor:'action.hover',flexShrink:0}}>
      <Typography variant="caption" color="text.secondary" sx={{display:'block',mb:.35}}>Replying to {parent?.title??'the main conversation'}</Typography>
      {node.excerpt&&<Typography variant="body2" sx={{fontSize:'.78rem',lineHeight:1.5,display:'-webkit-box',WebkitLineClamp:3,WebkitBoxOrient:'vertical',overflow:'hidden'}}>“{node.excerpt}”</Typography>}
    </Box>
    <Box sx={{flex:1,minHeight:0}}><ChatPanel key={node.id} node={node} onOpenThread={onOpenThread}/></Box>
  </Box>;
}

function FlashcardsTab({node}:{node:ChatNode}){
  return <Stack sx={{height:'100%',minHeight:0,gap:2}}>
    <Card variant="outlined" sx={{p:2,flexShrink:0}}>
      <Typography variant="body2" sx={{fontWeight:700,mb:1}}>Current thread: {node.title}</Typography>
      <ReviewCardButton node={node}/>
    </Card>
    <Box sx={{flex:1,minHeight:0}}><AiFlashcardsPanel/></Box>
  </Stack>;
}
