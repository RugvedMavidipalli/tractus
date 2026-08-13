import {describe,expect,it} from 'vitest';
import {flattenNodes,generateStudyGuide,renderMessages} from './study-guide';
import type {ChatMessage,ChatNode,ChatTree} from './types';
const node=(id:string,patch:Partial<ChatNode>={}):ChatNode=>({id,parentId:null,title:id,view:'chat',concept:null,messages:[],children:[],createdAt:0,updatedAt:0,...patch});
const msg=(role:ChatMessage['role'],content:string):ChatMessage=>({id:`${role}-${content.slice(0,5)}`,role,content,createdAt:0});
describe('flattenNodes',()=>{
  it('sorts every node by most recently updated first',()=>{const a=node('a',{updatedAt:1});const b=node('b',{updatedAt:3});const c=node('c',{updatedAt:2});expect(flattenNodes({rootId:'a',nodes:{a,b,c}}).map(n=>n.id)).toEqual(['b','c','a'])});
});
describe('renderMessages',()=>{
  it('renders every message with a role label when the conversation is short',()=>{const lines=renderMessages([msg('user','How do systems stay resilient?'),msg('assistant','Through diversity and feedback loops.')]);expect(lines).toEqual(['**User:** How do systems stay resilient?','**Assistant:** Through diversity and feedback loops.'])});
  it('returns nothing for an empty conversation',()=>{expect(renderMessages([])).toEqual([])});
  it('condenses to first and last message when there are many messages',()=>{const messages=Array.from({length:9},(_,i)=>msg(i%2?'assistant':'user',`message ${i}`));const lines=renderMessages(messages);expect(lines[0]).toContain('message 0');expect(lines[1]).toMatch(/7 more messages omitted/);expect(lines[2]).toContain('message 8')});
  it('condenses when a single message is very long even if the count is small',()=>{const lines=renderMessages([msg('user','x'.repeat(2000))]);expect(lines).toHaveLength(1);expect(lines[0]).toContain('…')});
  it('truncates any individual message that runs long',()=>{const lines=renderMessages([msg('user','y'.repeat(500)),msg('assistant','short reply')]);expect(lines[0].length).toBeLessThan(450);expect(lines[0]).toContain('…')});
});
describe('generateStudyGuide',()=>{
  const tree=():ChatTree=>{const root=node('root',{title:'Root',children:['child']});const child=node('child',{parentId:'root',title:'Child',excerpt:'a key phrase',messages:[msg('user','tell me more')]});return {rootId:'root',nodes:{root,child}}};
  it('nests headings to match tree depth and includes excerpts',()=>{const md=generateStudyGuide(tree(),'My Guide',0);expect(md).toContain('# My Guide');expect(md).toContain('## Root');expect(md).toContain('### Child');expect(md).toContain('> a key phrase');expect(md).toContain('**User:** tell me more')});
  it('notes branches with no excerpt or messages',()=>{const root=node('root',{title:'Root',children:['empty']});const empty=node('empty',{parentId:'root',title:'Empty'});const md=generateStudyGuide({rootId:'root',nodes:{root,empty}});expect(md).toContain('_No messages yet._')});
  it('still includes nodes unreachable from the root',()=>{const root=node('root',{title:'Root',children:[]});const orphan=node('orphan',{parentId:'missing',title:'Orphan'});const md=generateStudyGuide({rootId:'root',nodes:{root,orphan}});expect(md).toContain('## Orphan')});
});
