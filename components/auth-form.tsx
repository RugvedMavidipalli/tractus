'use client';
import {FormEvent,useState} from 'react'; import {useRouter} from 'next/navigation';
import Box from '@mui/material/Box'; import Stack from '@mui/material/Stack'; import Typography from '@mui/material/Typography'; import TextField from '@mui/material/TextField'; import Button from '@mui/material/Button'; import Alert from '@mui/material/Alert'; import Link from '@mui/material/Link';
import {GitFork} from 'lucide-react';

interface AuthFormProps { mode:'login'|'signup' }

export function AuthForm({mode}:AuthFormProps){
  const router=useRouter();
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [error,setError]=useState<string|null>(null);
  const [pending,setPending]=useState(false);

  const submit=async(e:FormEvent)=>{
    e.preventDefault();
    setError(null); setPending(true);
    try{
      const res=await fetch(`/api/auth/${mode}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
      const data:unknown=await res.json().catch(()=>null);
      if(!res.ok){setError((data as {error?:string})?.error??'Something went wrong.');return}
      router.push('/'); router.refresh();
    }catch{
      setError('Network error. Please try again.');
    }finally{
      setPending(false);
    }
  };

  return <Box sx={{minHeight:'100dvh',display:'grid',placeItems:'center',bgcolor:'background.default',px:2}}>
    <Box component="form" onSubmit={submit} sx={{width:'100%',maxWidth:380,bgcolor:'background.paper',border:1,borderColor:'divider',borderRadius:4,p:4,boxShadow:1}}>
      <Stack spacing={.5} sx={{alignItems:'center',mb:3}}>
        <Box sx={{display:'grid',placeItems:'center',width:44,height:44,borderRadius:3,bgcolor:'primary.main',color:'primary.contrastText',mb:1}}><GitFork size={20}/></Box>
        <Typography variant="h6" sx={{fontWeight:700}}>{mode==='login'?'Welcome back':'Create your account'}</Typography>
        <Typography variant="body2" color="text.secondary">{mode==='login'?'Sign in to continue your threads.':'Start tracking what you learn.'}</Typography>
      </Stack>
      <Stack spacing={2}>
        {error&&<Alert severity="error">{error}</Alert>}
        <TextField placeholder="Email" type="email" autoComplete="email" required fullWidth value={email} onChange={e=>setEmail(e.target.value)} slotProps={{htmlInput:{'aria-label':'Email'}}}/>
        <TextField placeholder="Password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} required fullWidth value={password} onChange={e=>setPassword(e.target.value)} helperText={mode==='signup'?'At least 8 characters.':undefined} slotProps={{htmlInput:{'aria-label':'Password'}}}/>
        <Button type="submit" variant="contained" size="large" disabled={pending} fullWidth>{pending?'Please wait…':mode==='login'?'Sign in':'Sign up'}</Button>
      </Stack>
      <Typography variant="body2" color="text.secondary" align="center" sx={{mt:3}}>
        {mode==='login'?<>New here? <Link component="button" type="button" onClick={()=>router.push('/signup')}>Create an account</Link></>:<>Already have an account? <Link component="button" type="button" onClick={()=>router.push('/login')}>Sign in</Link></>}
      </Typography>
    </Box>
  </Box>;
}
