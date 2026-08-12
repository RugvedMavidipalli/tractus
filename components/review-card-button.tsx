'use client';
import {useState} from 'react';
import {Brain} from 'lucide-react';
import Box from '@mui/material/Box'; import Button from '@mui/material/Button'; import Typography from '@mui/material/Typography';
import {nodeToReviewContent} from '@/lib/review-cards';
import {useReviewCardStore} from '@/store/review-store';
import type {ChatNode} from '@/lib/types';

export function ReviewCardButton({node}:{node:ChatNode}){
  const addReviewCard=useReviewCardStore(s=>s.addCard);
  const hasReviewCard=useReviewCardStore(s=>Object.values(s.cards).some(c=>c.nodeId===node.id));
  const [generating,setGenerating]=useState(false);
  const [cardError,setCardError]=useState<string|null>(null);
  const generateCard=async()=>{
    if(hasReviewCard)return;
    setGenerating(true);setCardError(null);
    try{
      const res=await fetch('/api/review-cards',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:nodeToReviewContent(node)})});
      const data:unknown=await res.json().catch(()=>null);
      const draft=data as {question?:unknown;answer?:unknown;error?:unknown};
      if(!res.ok||typeof draft?.question!=='string'||typeof draft?.answer!=='string'){setCardError(typeof draft?.error==='string'?draft.error:'Could not generate a card.');return}
      addReviewCard(node.id,{question:draft.question,answer:draft.answer});
    }catch{setCardError('Network error — try again.')}
    finally{setGenerating(false)}
  };
  return <Box><Button fullWidth variant="outlined" startIcon={<Brain size={16}/>} onClick={generateCard} disabled={generating||hasReviewCard}>{hasReviewCard?'Already in review queue':generating?'Generating…':'Add to review queue'}</Button>{cardError&&<Typography variant="caption" color="error" sx={{display:'block',mt:.5}}>{cardError}</Typography>}</Box>;
}
