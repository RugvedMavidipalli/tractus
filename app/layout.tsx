import type { Metadata } from 'next'; import './globals.css';
export const metadata: Metadata={title:'Tractus — A workspace for connected thinking',description:'A spatial, branching AI notebook'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
