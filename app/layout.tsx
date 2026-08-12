import type {Metadata} from 'next'; import Script from 'next/script'; import './globals.css';
export const metadata: Metadata={title:'Tractus — A workspace for connected thinking',description:'A spatial, branching AI notebook'};
const themeScript=`(function(){try{var k='tractus-theme';var s=localStorage.getItem(k);var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(e){}})()`;
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body><Script id="theme-init" strategy="beforeInteractive">{themeScript}</Script>{children}</body></html>}
