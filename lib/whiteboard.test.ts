import {describe,expect,it} from 'vitest';
import {addBoardEdge,mergeBoardPositions,removeSubtree,treeEdges,visibleEdges} from './whiteboard';
import type {ChatTree} from './types';
const node=(id:string,parentId:string|null)=>({id,parentId,title:id,messages:[],children:[],view:'chat' as const,concept:null,createdAt:0,updatedAt:0,tags:[],blocks:[],sources:[],highlights:[],links:[]});
const tree:ChatTree={rootId:'a',nodes:{a:{...node('a',null),children:['b']},b:node('b','a')}};
describe('whiteboard transforms',()=>{
 it('keeps persisted positions and lays out new nodes',()=>{const nodes=mergeBoardPositions(tree,{a:{x:42,y:91}});expect(nodes.find(n=>n.id==='a')?.position).toEqual({x:42,y:91});expect(nodes.find(n=>n.id==='b')?.position).toBeTruthy()});
 it('creates canonical parent edges',()=>expect(treeEdges(tree)).toEqual([{id:'tree:a:b',source:'a',target:'b',kind:'tree'}]));
 it('rejects self, duplicate, and reverse duplicate links',()=>{const once=addBoardEdge([], 'a','b');expect(addBoardEdge(once,'b','a')).toBe(once);expect(addBoardEdge(once,'a','a')).toBe(once)});
 it('drops persisted links to removed nodes',()=>{const links=[{id:'link:a:gone',source:'a',target:'gone',kind:'link' as const}];expect(visibleEdges(tree,links).map(e=>e.id)).not.toContain('link:a:gone')});
});
describe('removeSubtree',()=>{
 const deep:ChatTree={rootId:'a',nodes:{a:{...node('a',null),children:['b']},b:{...node('b','a'),children:['c']},c:node('c','b')}};
 it('cascades deletion to descendants instead of orphaning their parentId',()=>{const nodes=removeSubtree(deep,['b']);expect(nodes.b).toBeUndefined();expect(nodes.c).toBeUndefined()});
 it('strips the removed id from the parents children list',()=>{const nodes=removeSubtree(deep,['b']);expect(nodes.a.children).toEqual([])});
 it('never removes the root even if requested',()=>{const nodes=removeSubtree(deep,['a']);expect(nodes.a).toBeTruthy()});
 it('drops links pointing at removed nodes',()=>{const linked:ChatTree={rootId:'a',nodes:{a:{...node('a',null),children:['b'],links:['b']},b:node('b','a')}};const nodes=removeSubtree(linked,['b']);expect(nodes.a.links).toEqual([])});
});
