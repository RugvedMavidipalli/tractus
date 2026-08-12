'use client';
import {useColorScheme} from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import {Moon,Sun} from 'lucide-react';

export function ThemeToggle(){
  const {mode,systemMode,setMode}=useColorScheme();
  const resolved=mode==='system'?systemMode:mode;
  if(!mode)return <IconButton size="small" disabled sx={{border:1,borderColor:'divider'}}><Moon size={16}/></IconButton>;
  return <IconButton size="small" onClick={()=>setMode(resolved==='dark'?'light':'dark')} aria-label={resolved==='dark'?'Switch to light theme':'Switch to dark theme'} sx={{border:1,borderColor:'divider'}}>{resolved==='dark'?<Sun size={16}/>:<Moon size={16}/>}</IconButton>;
}
