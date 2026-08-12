'use client';
import {extendTheme} from '@mui/material/styles';

export const theme=extendTheme({
  cssVarPrefix:'tractus',
  colorSchemes:{
    light:{palette:{
      mode:'light',
      background:{default:'#f7f8fa',paper:'#ffffff'},
      text:{primary:'#111318',secondary:'#6b7280'},
      divider:'#e5e7eb',
      primary:{main:'#4f46e5',light:'#eef0fe',dark:'#4338ca',contrastText:'#ffffff'},
      error:{main:'#dc2626',light:'#fef2f2',dark:'#b91c1c'},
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
  shape:{borderRadius:10},
  typography:{
    fontFamily:'Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    button:{textTransform:'none',fontWeight:600},
  },
  components:{
    MuiButton:{defaultProps:{disableElevation:true},styleOverrides:{root:{borderRadius:10}}},
    MuiPaper:{defaultProps:{elevation:0}},
    MuiTextField:{defaultProps:{size:'small'}},
    MuiCard:{styleOverrides:{root:({theme})=>({borderRadius:12,border:`1px solid ${theme.vars.palette.divider}`})}},
  },
});
