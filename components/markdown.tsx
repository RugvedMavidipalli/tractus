import ReactMarkdown, {type Components} from 'react-markdown'; import remarkGfm from 'remark-gfm';
import Typography from '@mui/material/Typography'; import Link from '@mui/material/Link';

const components:Components={
  h1:({children})=><Typography variant="h5" sx={{fontWeight:700,mt:2,mb:1}}>{children}</Typography>,
  h2:({children})=><Typography variant="h6" sx={{fontWeight:700,mt:2,mb:1}}>{children}</Typography>,
  h3:({children})=><Typography variant="subtitle1" sx={{fontWeight:600,mt:1.5,mb:.5}}>{children}</Typography>,
  p:({children})=><Typography variant="body1" sx={{my:.75,lineHeight:1.7}}>{children}</Typography>,
  a:({href,children})=><Link href={href} target="_blank" rel="noreferrer">{children}</Link>,
  li:({children})=><Typography component="li" variant="body1" sx={{my:.4}}>{children}</Typography>,
};

export function Markdown({content,className}:{content:string;className?:string}){return <div className={`markdown-body ${className??''}`}><ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{content}</ReactMarkdown></div>}
