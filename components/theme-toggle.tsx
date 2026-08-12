'use client';
import {useSyncExternalStore} from 'react'; import {Moon,Sun} from 'lucide-react'; import {cn} from '@/lib/utils';
const KEY='tractus-theme';
function subscribe(callback:()=>void){
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  const onMediaChange=(e:MediaQueryListEvent)=>{if(!localStorage.getItem(KEY))document.documentElement.classList.toggle('dark',e.matches);callback()};
  const observer=new MutationObserver(callback);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  media.addEventListener('change',onMediaChange);
  return()=>{observer.disconnect();media.removeEventListener('change',onMediaChange)};
}
const getSnapshot=()=>document.documentElement.classList.contains('dark');
const getServerSnapshot=()=>false;
export function ThemeToggle({className}:{className?:string}){
  const dark=useSyncExternalStore(subscribe,getSnapshot,getServerSnapshot);
  const toggle=()=>{const next=!document.documentElement.classList.contains('dark');document.documentElement.classList.toggle('dark',next);localStorage.setItem(KEY,next?'dark':'light')};
  return <button onClick={toggle} aria-label={dark?'Switch to light theme':'Switch to dark theme'} className={cn('grid h-9 w-9 place-items-center rounded-lg border border-border bg-surface text-muted transition hover:border-border-strong hover:text-foreground',className)}>{dark?<Sun className="h-4 w-4"/>:<Moon className="h-4 w-4"/>}</button>;
}
