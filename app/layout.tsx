import type {Metadata} from 'next';
import {AppRouterCacheProvider} from '@mui/material-nextjs/v16-appRouter';
import {ThemeProvider} from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import {theme} from '@/lib/mui-theme';
import './globals.css';

export const metadata: Metadata={title:'Tractus — A workspace for connected thinking',description:'A spatial, branching AI notebook'};

export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en" suppressHydrationWarning>
    <body>
      <InitColorSchemeScript defaultMode="system" modeStorageKey="tractus-theme"/>
      <AppRouterCacheProvider options={{enableCssLayer:true}}>
        <ThemeProvider theme={theme} defaultMode="system" modeStorageKey="tractus-theme">
          <CssBaseline/>
          {children}
        </ThemeProvider>
      </AppRouterCacheProvider>
    </body>
  </html>;
}
