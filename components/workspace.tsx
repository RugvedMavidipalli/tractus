'use client';
import {useEffect,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import {Brain,BookOpen,ChevronRight,GitFork,GraduationCap,ListChecks,LogOut,Maximize2,Network,PanelRightClose,Plus,RotateCcw,Trash2,X} from 'lucide-react';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Button from '@mui/material/Button'; import Badge from '@mui/material/Badge'; import IconButton from '@mui/material/IconButton'; import Typography from '@mui/material/Typography'; import Breadcrumbs from '@mui/material/Breadcrumbs'; import Link from '@mui/material/Link'; import List from '@mui/material/List'; import ListItemButton from '@mui/material/ListItemButton'; import Tabs from '@mui/material/Tabs'; import Tab from '@mui/material/Tab'; import Dialog from '@mui/material/Dialog'; import Drawer from '@mui/material/Drawer'; import Select from '@mui/material/Select'; import MenuItem from '@mui/material/MenuItem';
import {useTreeStore} from '@/store/tree-store'; import {logoutApi} from '@/lib/api-client'; import {useReviewCardStore,dueCards} from '@/store/review-store'; import {ChatPanel} from './chat-panel'; import {GlossaryView,CodeView,TimelineView} from './dynamic-views'; import {KnowledgeGraph} from './knowledge-graph'; import {ReviewPanel} from './review-panel'; import {ReviewSession} from './review-session'; import {SyllabusPanel} from './syllabus-panel'; import {ThemeToggle} from './theme-toggle'; import type {ChatNode,DynamicView} from '@/lib/types';
import {KnowledgePanel} from './knowledge-panel';

interface Crumb{id:string;title:string}
function chainOf(node:ChatNode|undefined,nodes:Record<string,ChatNode>):Crumb[]{const chain:Crumb[]=[];let n=node;while(n){chain.unshift({id:n.id,title:n.title});n=n.parentId?nodes[n.parentId]:undefined}return chain}

export function Workspace(){
  const store=useTreeStore();
  const router=useRouter();
  const reviewCards=useReviewCardStore(s=>s.cards);
  const rateReviewCard=useReviewCardStore(s=>s.rate);
  const [graph,setGraph]=useState(false);
  const [review,setReview]=useState(false);
  const [reviewSession,setReviewSession]=useState(false);
  const [syllabus,setSyllabus]=useState(false);
  const [inspector,setInspector]=useState(true);
  const [mainId,setMainId]=useState(store.activeId);
  const [panelId,setPanelId]=useState<string|null>(null);
  const [syncedHydration,setSyncedHydration]=useState(false);
  useEffect(()=>{void useTreeStore.getState().init();useReviewCardStore.persist.rehydrate()},[]);
  const due=useMemo(()=>dueCards(reviewCards),[reviewCards]);
  if(store.hydrated&&!syncedHydration){setSyncedHydration(true);setMainId(store.activeId)}
  const logout=async()=>{await logoutApi().catch(()=>{});router.push('/login');router.refresh()};
  const switchSession=async(id:string)=>{await store.switchSession(id);setMainId(useTreeStore.getState().rootId);setPanelId(null)};
  const newSession=async()=>{await store.createSession();setMainId(useTreeStore.getState().rootId);setPanelId(null)};
  const deleteSession=async()=>{
    if(!store.sessionId||!window.confirm('Delete this session and all its branches? This cannot be undone.'))return;
    await store.deleteSession(store.sessionId);
    setMainId(useTreeStore.getState().rootId);setPanelId(null);
  };

  const node=store.nodes[mainId]||store.nodes[store.rootId];
  const panelNode=panelId?store.nodes[panelId]:null;
  const crumbs=useMemo(()=>chainOf(node,store.nodes),[node,store.nodes]);
  const panelCrumbs=useMemo(()=>panelNode?chainOf(panelNode,store.nodes):[],[panelNode,store.nodes]);

  const goTo=(id:string)=>{store.setActive(id);setMainId(id);setPanelId(null)};
  const dismissPanel=()=>{setPanelId(null);store.setActive(mainId)};

  if(!node)return null;
  const View=node.view==='glossary'?GlossaryView:node.view==='code'?CodeView:node.view==='timeline'?TimelineView:null;

  return <Box sx={{height:'100dvh',overflow:'hidden',bgcolor:'background.default',p:{xs:0,sm:2}}}>
    <Box sx={{display:'flex',height:'100%',flexDirection:'column',overflow:'hidden',bgcolor:'background.paper',border:{sm:1},borderColor:'divider',borderRadius:{sm:4},boxShadow:{sm:1}}}>
      <Stack direction="row" component="header" sx={{alignItems:'center',justifyContent:'space-between',height:64,flexShrink:0,px:{xs:2,sm:3},borderBottom:1,borderColor:'divider'}}>
        <Stack direction="row" spacing={1.25} component="button" onClick={()=>goTo(store.rootId)} aria-label="Open root thread" sx={{border:0,bgcolor:'transparent',cursor:'pointer',alignItems:'center',p:0}}>
          <Box sx={{display:'grid',placeItems:'center',width:36,height:36,borderRadius:2.5,bgcolor:'primary.main',color:'primary.contrastText'}}><GitFork size={16}/></Box>
          <Box sx={{textAlign:'left'}}>
            <Typography variant="subtitle1" sx={{fontWeight:700,lineHeight:1}}>Tractus</Typography>
            <Typography variant="caption" color="text.secondary" sx={{display:{xs:'none',sm:'block'},letterSpacing:'.08em'}}>CONNECTED THINKING</Typography>
          </Box>
        </Stack>
        <Breadcrumbs separator={<ChevronRight size={12}/>} sx={{display:{xs:'none',md:'flex'}}}>
          {crumbs.map(c=><Link key={c.id} component="button" underline="hover" color={c.id===node.id?'text.primary':'text.secondary'} onClick={()=>goTo(c.id)} sx={{fontSize:'0.8rem',fontWeight:500,maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.title}</Link>)}
        </Breadcrumbs>
        <Stack direction="row" spacing={1} sx={{alignItems:'center'}}>
          <ThemeToggle/>
          <IconButton size="small" onClick={()=>setInspector(v=>!v)} aria-label="Toggle inspector" sx={{display:{xs:'none',xl:'inline-flex'}}}><PanelRightClose size={16}/></IconButton>
          <Button variant={store.tutorMode?'contained':'outlined'} size="small" startIcon={<GraduationCap size={14}/>} onClick={()=>store.toggleTutorMode()} aria-pressed={store.tutorMode} aria-label="Toggle tutor mode"><Box sx={{display:{xs:'none',sm:'inline'}}}>Tutor</Box></Button>
          <Badge badgeContent={due.length} color="primary" max={99} overlap="circular" sx={{'& .MuiBadge-badge':{right:6,top:4}}}>
            <Button variant="outlined" size="small" startIcon={<Brain size={14}/>} onClick={()=>setReviewSession(true)} disabled={due.length===0} aria-label={`${due.length} concepts due for review`}><Box sx={{display:{xs:'none',sm:'inline'}}}>Due</Box></Button>
          </Badge>
          <Button variant="outlined" size="small" startIcon={<ListChecks size={14}/>} onClick={()=>setReview(true)}><Box sx={{display:{xs:'none',sm:'inline'}}}>Review</Box></Button>
          <Button variant="outlined" size="small" startIcon={<Network size={14}/>} onClick={()=>setGraph(true)}><Box sx={{display:{xs:'none',sm:'inline'}}}>Map</Box></Button>
          <Button variant="outlined" size="small" startIcon={<BookOpen size={14}/>} onClick={()=>setSyllabus(true)}><Box sx={{display:{xs:'none',sm:'inline'}}}>Syllabus</Box></Button>
          <IconButton size="small" onClick={logout} aria-label="Log out" title="Log out"><LogOut size={16}/></IconButton>
        </Stack>
      </Stack>
      <Box sx={{position:'relative',display:'flex',minHeight:0,flex:1,overflow:'hidden'}}>
        <Box component="aside" sx={{position:'relative',display:{xs:'none',lg:'block'},width:240,flexShrink:0,borderRight:1,borderColor:'divider',bgcolor:'action.hover',p:2}}>
          <Stack direction="row" spacing={.5} sx={{mb:1.5}}>
            <Select size="small" fullWidth value={store.sessionId??''} onChange={e=>void switchSession(e.target.value)} sx={{bgcolor:'background.paper',fontSize:'0.8rem'}} disabled={!store.sessions.length}>
              {store.sessions.map(s=><MenuItem key={s.id} value={s.id} sx={{fontSize:'0.8rem'}}>{s.title}</MenuItem>)}
            </Select>
            <IconButton size="small" onClick={()=>void newSession()} aria-label="New session" title="New session" sx={{bgcolor:'background.paper',border:1,borderColor:'divider'}}><Plus size={14}/></IconButton>
            <IconButton size="small" onClick={()=>void deleteSession()} aria-label="Delete session" title="Delete session" disabled={store.sessions.length<=1} sx={{bgcolor:'background.paper',border:1,borderColor:'divider'}}><Trash2 size={14}/></IconButton>
          </Stack>
          <Typography variant="overline" color="text.secondary" sx={{display:'block',px:1,mb:1,fontSize:'0.65rem',letterSpacing:'.1em'}}>Conversation tree</Typography>
          <List dense disablePadding><Tree id={store.rootId} depth={0} activeId={mainId} onSelect={goTo}/></List>
          <Button size="small" startIcon={<RotateCcw size={12}/>} onClick={()=>void newSession()} sx={{position:'absolute',bottom:16,color:'text.secondary',fontWeight:400}}>New workspace</Button>
        </Box>
        <Box component="section" sx={{minWidth:0,flex:1,bgcolor:'background.default'}}><ChatPanel key={node.id} node={node} onBranch={setPanelId}/></Box>
        {inspector&&<Box component="aside" sx={{display:{xs:'none',xl:'block'},width:360,flexShrink:0,overflowY:'auto',borderLeft:1,borderColor:'divider',p:3}}>
          <Box sx={{mb:3}}>
            <Typography variant="overline" color="primary" sx={{fontSize:'0.65rem',letterSpacing:'.1em'}}>Branch lens</Typography>
            <Typography variant="h5" sx={{fontWeight:700,mt:.5,lineHeight:1.25}}>{node.title}</Typography>
            {node.excerpt&&<Box sx={{mt:2,borderRadius:2,border:1,borderColor:'divider',bgcolor:'background.paper',p:2}}><Typography variant="body2" color="text.secondary" sx={{fontStyle:'italic'}}>&ldquo;{node.excerpt}&rdquo;</Typography></Box>}
          </Box>
          <Tabs value={node.view} onChange={(_,v)=>store.setView(node.id,v)} variant="fullWidth" sx={{mb:3,minHeight:36,borderRadius:2,bgcolor:'action.hover','& .MuiTabs-indicator':{display:'none'}}}>
            {(['chat','glossary','code','timeline'] as DynamicView[]).map(v=><Tab key={v} value={v} label={v} sx={{minHeight:36,fontSize:'0.7rem',textTransform:'uppercase',fontWeight:600,borderRadius:1.5,'&.Mui-selected':{bgcolor:'background.paper'}}}/>)}
          </Tabs>
          {View&&<Box sx={{mb:3}}><View node={node}/></Box>}
          <KnowledgePanel node={node}/>
        </Box>}
        {panelNode&&<BranchPanel node={panelNode} crumbs={panelCrumbs} onExpand={()=>goTo(panelNode.id)} onDismiss={dismissPanel} onBranch={setPanelId}/>}
      </Box>
    </Box>
    <Dialog fullScreen open={graph} onClose={()=>setGraph(false)} aria-label="Knowledge map">
      <Box sx={{position:'relative',height:'100%',bgcolor:'background.default'}}>
        <Box sx={{position:'absolute',left:{xs:20,sm:32},top:{xs:20,sm:32},zIndex:10,borderRadius:3,border:1,borderColor:'divider',bgcolor:'background.paper',px:2.5,py:1.5,boxShadow:3}}>
          <Typography variant="overline" color="primary" sx={{fontSize:'0.65rem',letterSpacing:'.1em'}}>Knowledge map</Typography>
          <Typography variant="h6" sx={{fontWeight:700}}>Your branching atlas</Typography>
        </Box>
        <IconButton aria-label="Close knowledge map" onClick={()=>setGraph(false)} sx={{position:'absolute',right:{xs:20,sm:32},top:{xs:20,sm:32},zIndex:10,bgcolor:'background.paper',border:1,borderColor:'divider','&:hover':{bgcolor:'action.hover'}}}><X size={18}/></IconButton>
        <KnowledgeGraph tree={{rootId:store.rootId,nodes:store.nodes}} onClose={()=>setGraph(false)} onSelect={id=>{goTo(id);setGraph(false)}}/>
      </Box>
    </Dialog>
    {review&&<ReviewPanel tree={{rootId:store.rootId,nodes:store.nodes}} onClose={()=>setReview(false)} onSelect={id=>{goTo(id);setReview(false)}}/>}
    {reviewSession&&<ReviewSession cards={due} onRate={rateReviewCard} onClose={()=>setReviewSession(false)}/>}
    {syllabus&&<SyllabusPanel onClose={()=>setSyllabus(false)}/>}
  </Box>;
}

function BranchPanel({node,crumbs,onExpand,onDismiss,onBranch}:{node:ChatNode;crumbs:Crumb[];onExpand:()=>void;onDismiss:()=>void;onBranch:(id:string)=>void}){
  return <Drawer variant="persistent" anchor="right" open slotProps={{paper:{className:'side-panel-in',sx:{position:'absolute',width:380,maxWidth:'85%',border:0,borderLeft:1,borderColor:'divider',boxShadow:6}},root:{keepMounted:true}}} sx={{position:'absolute',inset:0,pointerEvents:'none','& .MuiDrawer-paper':{pointerEvents:'auto'}}} role="dialog" aria-label={`Branch preview: ${node.title}`}>
    <Stack sx={{height:'100%'}}>
      <Stack direction="row" spacing={1} sx={{alignItems:'flex-start',justifyContent:'space-between',borderBottom:1,borderColor:'divider',px:2,py:1.5,flexShrink:0}}>
        <Box sx={{minWidth:0}}>
          <Breadcrumbs separator={<ChevronRight size={10}/>} sx={{'& .MuiBreadcrumbs-ol':{flexWrap:'nowrap'}}}>
            {crumbs.map(c=><Typography key={c.id} variant="caption" color="text.secondary" noWrap sx={{maxWidth:80}}>{c.title}</Typography>)}
          </Breadcrumbs>
          <Typography variant="body2" noWrap sx={{fontWeight:700,mt:.5}}>{node.title}</Typography>
          {node.excerpt&&<Box sx={{mt:1,borderRadius:1.5,border:1,borderColor:'divider',bgcolor:'action.hover',px:1.25,py:.75}}><Typography variant="caption" color="text.secondary" sx={{fontStyle:'italic',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>&ldquo;{node.excerpt}&rdquo;</Typography></Box>}
        </Box>
        <Stack direction="row" spacing={.5} sx={{flexShrink:0}}>
          <IconButton size="small" onClick={onExpand} aria-label="Expand to main view" title="Expand to main view"><Maximize2 size={14}/></IconButton>
          <IconButton size="small" onClick={onDismiss} aria-label="Dismiss branch panel" title="Dismiss"><X size={14}/></IconButton>
        </Stack>
      </Stack>
      <Box sx={{minHeight:0,flex:1}}><ChatPanel key={node.id} node={node} onBranch={onBranch} compact/></Box>
    </Stack>
  </Drawer>;
}

function Tree({id,depth,activeId,onSelect}:{id:string;depth:number;activeId:string;onSelect:(id:string)=>void}){
  const n=useTreeStore(s=>s.nodes[id]);
  if(!n)return null;
  return <>
    <ListItemButton selected={activeId===id} onClick={()=>onSelect(id)} sx={{pl:1+depth*1.75,borderRadius:2,mb:.25,py:1,'&.Mui-selected':{bgcolor:'background.paper',boxShadow:1,'&:hover':{bgcolor:'background.paper'}}}}>
      <Typography noWrap variant="body2" color={activeId===id?'primary':'text.secondary'} sx={{fontWeight:activeId===id?600:400}}>{n.title}</Typography>
    </ListItemButton>
    {n.children.map(c=><Tree key={c} id={c} depth={depth+1} activeId={activeId} onSelect={onSelect}/>)}
  </>;
}
