import {describe,expect,it} from 'vitest';
import {normalizeConcepts,truncateSource} from './syllabus';

describe('truncateSource',()=>{
  it('leaves short text untouched',()=>{
    expect(truncateSource('hello world',100)).toEqual({text:'hello world',truncated:false});
  });
  it('trims whitespace and truncates long text',()=>{
    const result=truncateSource('  '+'a'.repeat(50)+'  ',10);
    expect(result.text).toBe('a'.repeat(10));
    expect(result.truncated).toBe(true);
  });
});

describe('normalizeConcepts',()=>{
  it('drops entries without a name',()=>{
    expect(normalizeConcepts([{name:''},{name:'  '},{name:'Ischemia'}])).toEqual([{name:'Ischemia'}]);
  });
  it('deduplicates case-insensitively, keeping first occurrence',()=>{
    expect(normalizeConcepts([{name:'Plaque buildup',description:'a'},{name:'plaque buildup',description:'b'}])).toEqual([{name:'Plaque buildup',description:'a'}]);
  });
  it('trims names and descriptions',()=>{
    expect(normalizeConcepts([{name:'  Coronary artery  ',description:'  narrows over time  '}])).toEqual([{name:'Coronary artery',description:'narrows over time'}]);
  });
  it('omits empty descriptions',()=>{
    expect(normalizeConcepts([{name:'Ischemia',description:'  '}])).toEqual([{name:'Ischemia'}]);
  });
});
