import {describe,expect,it} from 'vitest';
import {backlinksFor,localDateKey,normalizeTag,parseWikiLinks,searchNodes} from './knowledge';
import type {ChatNode} from './types';
const node=(id:string,title=id):ChatNode=>({id,parentId:null,title,view:'chat',concept:null,messages:[],children:[],createdAt:0,updatedAt:0});
describe('knowledge helpers',()=>{
  it('parses unique wiki links and normalizes tags',()=>{expect(parseWikiLinks('See [[Alpha]] and [[ Alpha ]] then [[Beta]].')).toEqual(['Alpha','Beta']);expect(normalizeTag(' #Research ')).toBe('research')});
  it('finds explicit and block backlinks',()=>{const target=node('a','Alpha');const explicit={...node('b'),links:['a']};const wiki={...node('c'),blocks:[{id:'1',type:'paragraph' as const,content:'See [[Alpha]]'}]};expect(backlinksFor(target,{a:target,b:explicit,c:wiki}).map(n=>n.id)).toEqual(['b','c'])});
  it('searches all local content, filters tags, and pins first',()=>{const a={...node('a'),title:'Systems',tags:['research'],updatedAt:1};const b={...node('b'),messages:[{id:'m',role:'user' as const,content:'systems thinking',createdAt:0}],tags:['research'],pinned:true,updatedAt:0};expect(searchNodes({a,b},'systems','#Research').map(n=>n.id)).toEqual(['b','a'])});
  it('formats a local daily key without UTC date drift',()=>{expect(localDateKey(new Date('2026-08-12T12:00:00Z'))).toMatch(/^2026-08-1[12]$/)});
});
