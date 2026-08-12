import ReactMarkdown from 'react-markdown'; import remarkGfm from 'remark-gfm';
export function Markdown({content,className}:{content:string;className?:string}){return <div className={`markdown-body ${className??''}`}><ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown></div>}
