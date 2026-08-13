'use client';
import {extendTheme} from '@mui/material/styles';

export const theme=extendTheme({
  cssVarPrefix:'tractus',
  colorSchemeSelector:'data',
  colorSchemes:{
    light:{palette:{
      mode:'light',
      background:{default:'#f2f0fa',paper:'#ffffff'},
      text:{primary:'#211f36',secondary:'#6f6c8a'},
      divider:'#e9e6f6',
      primary:{main:'#6a55e0',light:'#efecfd',dark:'#5643c7',contrastText:'#ffffff'},
      error:{main:'#dc2626',light:'#fef2f2',dark:'#b91c1c'},
      action:{hover:'rgba(106,85,224,.06)',selected:'rgba(106,85,224,.1)'},
    }},
    dark:{palette:{
      mode:'dark',
      background:{default:'#0c0d10',paper:'#151619'},
      text:{primary:'#f2f3f5',secondary:'#9299a3'},
      divider:'#26282e',
      primary:{main:'#818cf8',light:'#20234a',dark:'#6366f1',contrastText:'#0c0d10'},
      error:{main:'#f87171',light:'#2a1516',dark:'#fca5a5'},
    }},
  },
  shape:{borderRadius:12},
  typography:{
    fontFamily:'Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    button:{textTransform:'none',fontWeight:600},
  },
  components:{
    MuiButton:{defaultProps:{disableElevation:true},styleOverrides:{root:{borderRadius:10}}},
    MuiPaper:{defaultProps:{elevation:0}},
    MuiTextField:{defaultProps:{size:'small'}},
    MuiCard:{styleOverrides:{root:({theme})=>({borderRadius:14,border:`1px solid ${theme.vars.palette.divider}`})}},
    MuiTabs:{styleOverrides:{indicator:{display:'none'}}},
    MuiTab:{styleOverrides:{root:({theme})=>({textTransform:'none',fontWeight:600,minHeight:36,borderRadius:999,color:theme.vars.palette.text.secondary,'&.Mui-selected':{color:theme.vars.palette.primary.main,backgroundColor:theme.vars.palette.primary.light}})}},
  },
});
