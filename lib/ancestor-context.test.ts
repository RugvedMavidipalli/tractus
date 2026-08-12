import {describe,expect,it} from 'vitest';import {buildAncestorContext} from './ancestor-context';import type {ChatNode} from './types';
const msg=(role:'user'|'assistant',content:string)=>({id:crypto.randomUUID(),role,content,createdAt:0});
const node=(id:string,parentId:string|null,extra:Partial<ChatNode> = {}):ChatNode=>({id,parentId,title:id,view:'chat',concept:null,messages:[],children:[],createdAt:0,updatedAt:0,...extra});
describe('buildAncestorContext',()=>{
  it('returns empty string at the root',()=>{expect(buildAncestorContext({},null)).toBe('')});
  it('walks the full parent chain in chronological order',()=>{
    const root=node('root',null,{messages:[msg('user','What is resilience?'),msg('assistant','It is the capacity to recover.')]});
    const mid=node('mid','root',{excerpt:'capacity to recover',messages:[msg('user','How does that apply to teams?'),msg('assistant','Teams need redundancy.')]});
    const nodes={root,mid};
    const ctx=buildAncestorContext(nodes,'mid');
    expect(ctx.indexOf('root')).toBeLessThan(ctx.indexOf('mid'));
    expect(ctx).toContain('capacity to recover');
    expect(ctx).toContain('redundancy');
  });
  it('summarizes distant ancestors but keeps near ones verbatim',()=>{
    const root=node('root',null,{messages:[msg('user','q0'),msg('assistant','a0'),msg('user','q0b'),msg('assistant','a0b')]});
    const a=node('a','root',{messages:[msg('user','qa'),msg('assistant','aa')]});
    const b=node('b','a',{messages:[msg('user','qb'),msg('assistant','ab')]});
    const c=node('c','b',{messages:[msg('user','qc'),msg('assistant','ac')]});
    const nodes={root,a,b,c};
    const ctx=buildAncestorContext(nodes,'c');
    expect(ctx).toContain('qc');
    expect(ctx).toContain('qb');
    expect(ctx).not.toContain('q0b');
  });
  it('stops walking on a missing/broken parent link', ()=>{
    const a=node('a','ghost',{messages:[msg('user','hi')]});
    const ctx=buildAncestorContext({a},'a');
    expect(ctx).toContain('hi');
  });
  it('handles nodes with no messages yet',()=>{
    const root=node('root',null,{messages:[]});
    const ctx=buildAncestorContext({root},'root');
    expect(ctx).toContain('no messages yet');
  });
});
