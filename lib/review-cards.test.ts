import {describe,expect,it} from 'vitest';
import {cardTopic,cardsToCsv,cardsToJson,filterByTopics,listTopics,nodeToReviewContent,renderMessages} from './review-cards';
import type {ChatMessage,ChatNode} from './types';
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

const nodes:Record<string,Pick<ChatNode,'concept'>>={a:{concept:'Feedback loops'},b:{concept:null},c:{concept:'  '}};

describe('cardTopic',()=>{
  it('returns the trimmed concept of the card\'s node',()=>{expect(cardTopic({nodeId:'a'},nodes)).toBe('Feedback loops')});
  it('returns null when the node has no concept',()=>{expect(cardTopic({nodeId:'b'},nodes)).toBeNull()});
  it('returns null when the concept is blank',()=>{expect(cardTopic({nodeId:'c'},nodes)).toBeNull()});
  it('returns null when the node is missing',()=>{expect(cardTopic({nodeId:'missing'},nodes)).toBeNull()});
});

describe('listTopics',()=>{
  it('returns unique, sorted topics across the given cards',()=>{
    const cards=[{nodeId:'a'},{nodeId:'b'},{nodeId:'a'}];
    expect(listTopics(cards,nodes)).toEqual(['Feedback loops']);
  });
  it('returns an empty list when no card has a topic',()=>{expect(listTopics([{nodeId:'b'},{nodeId:'c'}],nodes)).toEqual([])});
});

describe('filterByTopics',()=>{
  const cards=[{nodeId:'a',id:1},{nodeId:'b',id:2}];
  it('returns all cards when no topics are selected',()=>{expect(filterByTopics(cards,nodes,[])).toEqual(cards)});
  it('keeps only cards whose topic is selected',()=>{expect(filterByTopics(cards,nodes,['Feedback loops'])).toEqual([cards[0]])});
  it('excludes cards without a topic even if selected topics is non-empty',()=>{expect(filterByTopics(cards,nodes,['Feedback loops'])).not.toContainEqual(cards[1])});
});

describe('cardsToJson',()=>{
  it('serializes cards with an ISO due date',()=>{
    const json=cardsToJson([{question:'Q1',answer:'A1',box:2,dueAt:0}]);
    expect(JSON.parse(json)).toEqual([{question:'Q1',answer:'A1',box:2,dueAt:new Date(0).toISOString()}]);
  });
});

describe('cardsToCsv',()=>{
  it('produces a header row plus one row per card',()=>{
    const csv=cardsToCsv([{question:'Q1',answer:'A1',box:1,dueAt:0}]);
    const lines=csv.split('\n');
    expect(lines[0]).toBe('question,answer,box,dueAt');
    expect(lines[1]).toBe(`Q1,A1,1,${new Date(0).toISOString()}`);
  });
  it('quotes fields containing commas, quotes, or newlines',()=>{
    const csv=cardsToCsv([{question:'What is "recursion"?',answer:'A, B\nC',box:1,dueAt:0}]);
    expect(csv).toContain('"What is ""recursion""?"');
    expect(csv).toContain('"A, B\nC"');
  });
});
