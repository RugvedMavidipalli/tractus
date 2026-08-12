import {describe,expect,it} from 'vitest';
import {addBoardEdge,mergeBoardPositions,treeEdges,visibleEdges} from './whiteboard';
import type {ChatTree} from './types';
const node=(id:string,parentId:string|null)=>({id,parentId,title:id,messages:[],children:[],view:'chat' as const,createdAt:0,updatedAt:0,tags:[],blocks:[],sources:[],highlights:[],links:[]});
const tree:ChatTree={rootId:'a',nodes:{a:{...node('a',null),children:['b']},b:node('b','a')}};
describe('whiteboard transforms',()=>{
 it('keeps persisted positions and lays out new nodes',()=>{const nodes=mergeBoardPositions(tree,{a:{x:42,y:91}});expect(nodes.find(n=>n.id==='a')?.position).toEqual({x:42,y:91});expect(nodes.find(n=>n.id==='b')?.position).toBeTruthy()});
 it('creates canonical parent edges',()=>expect(treeEdges(tree)).toEqual([{id:'tree:a:b',source:'a',target:'b',kind:'tree'}]));
 it('rejects self, duplicate, and reverse duplicate links',()=>{const once=addBoardEdge([], 'a','b');expect(addBoardEdge(once,'b','a')).toBe(once);expect(addBoardEdge(once,'a','a')).toBe(once)});
 it('drops persisted links to removed nodes',()=>{const links=[{id:'link:a:gone',source:'a',target:'gone',kind:'link' as const}];expect(visibleEdges(tree,links).map(e=>e.id)).not.toContain('link:a:gone')});
});
