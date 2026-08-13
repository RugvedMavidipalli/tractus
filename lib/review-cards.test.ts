import {describe,expect,it} from 'vitest';
import {nodeToReviewContent,renderMessages} from './review-cards';
import type {ChatMessage} from './types';
const msg=(role:ChatMessage['role'],content:string):ChatMessage=>({id:`${role}-${content.slice(0,5)}`,role,content,createdAt:0});
describe('renderMessages',()=>{
  it('renders every message with a role label when the conversation is short',()=>{const lines=renderMessages([msg('user','How do systems stay resilient?'),msg('assistant','Through diversity and feedback loops.')]);expect(lines).toEqual(['**User:** How do systems stay resilient?','**Assistant:** Through diversity and feedback loops.'])});
  it('returns nothing for an empty conversation',()=>{expect(renderMessages([])).toEqual([])});
  it('condenses to first and last message when there are many messages',()=>{const messages=Array.from({length:9},(_,i)=>msg(i%2?'assistant':'user',`message ${i}`));const lines=renderMessages(messages);expect(lines[0]).toContain('message 0');expect(lines[1]).toMatch(/7 more messages omitted/);expect(lines[2]).toContain('message 8')});
  it('condenses when a single message is very long even if the count is small',()=>{const lines=renderMessages([msg('user','x'.repeat(2000))]);expect(lines).toHaveLength(1);expect(lines[0]).toContain('…')});
  it('truncates any individual message that runs long',()=>{const lines=renderMessages([msg('user','y'.repeat(500)),msg('assistant','short reply')]);expect(lines[0].length).toBeLessThan(450);expect(lines[0]).toContain('…')});
});
describe('nodeToReviewContent',()=>{
  it('includes the branch title, excerpt, and rendered messages',()=>{const content=nodeToReviewContent({title:'Feedback loops',excerpt:'feedback loops',messages:[msg('assistant','A feedback loop returns output as input.')]});expect(content).toContain('Branch: Feedback loops');expect(content).toContain('Context: "feedback loops"');expect(content).toContain('**Assistant:** A feedback loop returns output as input.')});
  it('omits the context line when there is no excerpt',()=>{const content=nodeToReviewContent({title:'Root',messages:[]});expect(content).not.toContain('Context:')});
});
