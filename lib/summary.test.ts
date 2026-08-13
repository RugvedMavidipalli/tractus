import {describe,expect,it} from 'vitest';
import {normalizeSummary} from './summary';

describe('normalizeSummary',()=>{
  it('drops sections without a heading or intro',()=>{
    expect(normalizeSummary([
      {heading:'',intro:'x',bullets:[{label:'a',text:'b'}]},
      {heading:'x',intro:'  ',bullets:[{label:'a',text:'b'}]},
      {heading:'Overview',intro:'An intro.',bullets:[{label:'Ocean World',text:'Mostly water.'}]},
    ])).toEqual([{heading:'Overview',intro:'An intro.',bullets:[{label:'Ocean World',text:'Mostly water.'}]}]);
  });

  it('drops sections with no valid bullets',()=>{
    expect(normalizeSummary([
      {heading:'Overview',intro:'An intro.',bullets:[{label:'',text:'b'},{label:'a',text:'  '}]},
    ])).toEqual([]);
  });

  it('drops individual bullets missing a label or text but keeps the section',()=>{
    expect(normalizeSummary([
      {heading:'Overview',intro:'An intro.',bullets:[{label:'',text:'b'},{label:'Ocean World',text:'Mostly water.'}]},
    ])).toEqual([{heading:'Overview',intro:'An intro.',bullets:[{label:'Ocean World',text:'Mostly water.'}]}]);
  });

  it('trims heading, intro, and bullet fields',()=>{
    expect(normalizeSummary([
      {heading:'  Overview  ',intro:'  An intro.  ',bullets:[{label:'  Ocean World  ',text:'  Mostly water.  '}]},
    ])).toEqual([{heading:'Overview',intro:'An intro.',bullets:[{label:'Ocean World',text:'Mostly water.'}]}]);
  });
});
