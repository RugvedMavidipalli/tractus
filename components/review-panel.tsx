'use client';
import {useMemo} from 'react';
import {Download,MessageSquare,X} from 'lucide-react';
import Box from '@mui/material/Box'; import Button from '@mui/material/Button'; import Chip from '@mui/material/Chip'; import Dialog from '@mui/material/Dialog'; import IconButton from '@mui/material/IconButton'; import Stack from '@mui/material/Stack'; import Typography from '@mui/material/Typography';
import {flattenNodes,generateStudyGuide} from '@/lib/study-guide';
import {categoryColor} from '@/lib/whiteboard';
import type {ChatTree} from '@/lib/types';

const formatUpdated = (updatedAt: number) => new Date(updatedAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});

const slug = (text: string) => text.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'') || 'session';

function downloadStudyGuide(tree: ChatTree) {
  const rootTitle = tree.nodes[tree.rootId]?.title ?? 'Tractus session';
  const markdown = generateStudyGuide(tree, `${rootTitle} — Study Guide`);
  const blob = new Blob([markdown], {type:'text/markdown;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug(rootTitle)}-study-guide-${new Date().toISOString().slice(0,10)}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function ReviewPanel({tree,onClose,onSelect}:{tree:ChatTree;onClose():void;onSelect(id:string):void}) {
  const nodes = useMemo(()=>flattenNodes(tree),[tree]);
  return <Dialog fullScreen open onClose={onClose} aria-label="Session review">
    <Box sx={{position:'relative',height:'100%',bgcolor:'background.default',overflowY:'auto'}}>
      <Box sx={{position:'absolute',left:{xs:20,sm:32},top:{xs:20,sm:32},zIndex:10,borderRadius:3,border:1,borderColor:'divider',bgcolor:'background.paper',px:2.5,py:1.5,boxShadow:3}}>
        <Typography variant="overline" color="primary" sx={{fontSize:'0.65rem',letterSpacing:'.1em'}}>Session review</Typography>
        <Typography variant="h6" sx={{fontWeight:700}}>Everything you&apos;ve branched into</Typography>
      </Box>
      <Stack direction="row" spacing={1} sx={{position:'absolute',right:{xs:20,sm:32},top:{xs:20,sm:32},zIndex:10}}>
        <Button variant="outlined" startIcon={<Download size={16}/>} onClick={()=>downloadStudyGuide(tree)} sx={{bgcolor:'background.paper'}}>
          <Box sx={{display:{xs:'none',sm:'inline'}}}>Export study guide</Box>
        </Button>
        <IconButton aria-label="Close session review" onClick={onClose} sx={{bgcolor:'background.paper',border:1,borderColor:'divider','&:hover':{bgcolor:'action.hover'}}}><X size={18}/></IconButton>
      </Stack>
      <Box sx={{maxWidth:720,mx:'auto',px:{xs:2.5,sm:4},pt:{xs:16,sm:20},pb:6}}>
        <Stack spacing={1.5}>
          {nodes.map(node=>
            <Button key={node.id} onClick={()=>onSelect(node.id)} fullWidth variant="outlined" sx={{justifyContent:'flex-start',textAlign:'left',p:2,borderRadius:3,borderLeft:5,borderLeftColor:categoryColor[node.view],bgcolor:'background.paper'}}>
              <Box sx={{minWidth:0,width:'100%'}}>
                <Stack direction="row" spacing={1} sx={{alignItems:'center'}}>
                  <Typography variant="overline" sx={{color:categoryColor[node.view],fontSize:'0.65rem',lineHeight:1}}>{node.view==='chat'?'note':node.view}</Typography>
                  {node.id===tree.rootId&&<Chip label="Root" size="small" sx={{height:18,fontSize:'0.6rem'}}/>}
                </Stack>
                <Typography variant="subtitle1" noWrap sx={{fontWeight:700,mt:.5,color:'text.primary'}}>{node.title}</Typography>
                {node.excerpt&&<Typography variant="body2" color="text.secondary" noWrap sx={{fontStyle:'italic',mt:.5}}>&ldquo;{node.excerpt}&rdquo;</Typography>}
                <Stack direction="row" spacing={2} sx={{mt:1,alignItems:'center'}}>
                  <Stack direction="row" spacing={.5} sx={{alignItems:'center'}}><MessageSquare size={12}/><Typography variant="caption" color="text.secondary">{node.messages.length}</Typography></Stack>
                  <Typography variant="caption" color="text.secondary">Updated {formatUpdated(node.updatedAt)}</Typography>
                </Stack>
              </Box>
            </Button>
          )}
          {nodes.length===0&&<Typography variant="body2" color="text.secondary">No branches yet — select text in a chat to start one.</Typography>}
        </Stack>
      </Box>
    </Box>
  </Dialog>;
}
