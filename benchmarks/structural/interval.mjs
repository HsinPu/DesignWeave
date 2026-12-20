// Compact development control. Reproduce the original CLI argument combination under default limits.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export async function intervalFiles(){
  return {'index.html':await readFile(new URL('interval/index.html',import.meta.url),'utf8')}
}

export function intervalAgent({schema,stage,source,graph,files,references,targets}){
  const reply={schema,stage,source,graph}
  if(stage==='tasks'){
    const sources=files.flatMap(f=>f.facts.filter(e=>e.kind==='events'||['select','button'].includes(e.name)).map(e=>e.id))
    return {...reply,tasks:[{id:'history',path:'index.html',role:'duty',goal:'GPU 伺服器同機單卡時間窗取樣',
      branch:'切換前一筆後回到最新樣本',fields:['data-device','data-sample','data-time'],sources,
      steps:[['select','#window','previous'],['text','#line','GPU-0 / S741 / 10:34'],
        ['text','#heat','85 °C'],['value','#window','previous'],['click','#clear'],
        ['text','#line','GPU-0 / S742 / 10:35'],['text','#heat','64 °C'],['value','#window','new']],
      proof:[2,3,4,6,7,8],counter:{step:1,instead:['select','#window','new'],failsAt:2}}]}
  }
  if(stage==='review'){
    assert.equal(references.length,1)
    assert.deepEqual(references[0].slots,['device','sample','time'])
    assert.ok(references[0].role.includes('duty'))
    return {...reply,discard:[]}
  }
  if(stage==='plan'){
    const [target]=targets
    const focus=target.regions.find(r=>r.actions.includes('#window'))
    const related=target.regions.find(r=>r.actions.includes('#clear'))
    assert.ok(focus.related.includes(related.id))
    return {...reply,priorities:[{target:target.id,focus:focus.id,related:related.id,intent:'resume',
      evidence:[target.anchor,...target.samples]}]}
  }
  throw Error('Unexpected stage '+stage)
}
