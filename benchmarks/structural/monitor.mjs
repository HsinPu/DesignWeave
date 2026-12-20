// Open development fixture. Replays the four local answers from the monitoring walkthrough.
// This provider never participates in independent evaluation or in an installed skill.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function monitorFiles(){
  const names=['index.html','fleet.css','fleet.js']
  const files=await Promise.all(names.map(async name=>[name,await readFile(new URL('monitor/'+name,import.meta.url),'utf8')]))
  return Object.fromEntries(files)
}

export function monitorAgent({schema,stage,source,graph,files,gaps,needs,references,targets}){
  const reply={schema,stage,source,graph}
  if(stage==='tasks'){
    const sources=files.flatMap(f=>f.facts.filter(k=>k.kind==='events'||k.name==='button').map(k=>k.id))
    const tasks=[['07','S742',64,14],['12','S743',89,22]].map(([id,sample,temp,ram])=>{
      const other=id==='07'?'12':'07'
      return {id:'node'+id,path:'index.html',role:'duty',goal:'核對伺服器 GPU 單卡時間窗、取樣與溫度',
        branch:'檢查 tw-'+id+' 後清除選取',
        fields:['data-host','data-device','data-sample','data-time','data-load','data-temp','data-ram'],sources,
        steps:[['click','#view'+id],['text','#focus','tw-'+id+' / GPU-0 / '+sample+' / 10:35'],
          ['text','#temp',temp+' °C'],['text','#vram',ram+' GB'],['count','#plot span',10],
          ['attribute','#view'+other,'aria-pressed','false'],['click','#clear'],['text','#focus','尚未選取主機'],
          ['count','#plot span',0],['attribute','#view'+id,'aria-pressed','false']],
        proof:[2,3,4,5,6,8,9,10],counter:{step:1,instead:['click','#view'+other],failsAt:2}}
    })
    return {...reply,tasks}
  }
  if(stage==='clarify'){
    const layout=needs.find(n=>n.axis==='design'&&gaps.some(g=>g.id===n.id))
    const note={id:layout?.id,evidence:layout?.witness,explanation:'主機清單有兩台推論節點，當班人員從清單選定一台伺服器，在旁邊的單卡取樣核對 GPU 溫度、顯示記憶體和最近十分鐘使用率。'}
    return {...reply,interpretations:layout?[note]:[]}
  }
  if(stage==='review'){
    // Do not import an unrelated management action just because the example shares a light layout.
    const usable=r=>r.role.includes('duty')&&['device','sample','time'].every(key=>r.slots.includes(key))
    return {...reply,discard:[...new Set(references.filter(r=>!usable(r)).map(r=>r.id))]}
  }
  if(stage==='plan'){
    const [target]=targets
    const focus=target.regions.find(r=>r.actions.includes('#view12'))
    const related=target.regions.find(r=>r.actions.includes('#clear'))
    assert.ok(focus.related.includes(related.id))
    return {...reply,priorities:[{target:target.id,focus:focus.id,related:related.id,intent:'resume',
      evidence:[target.anchor,...target.samples]}]}
  }
  throw Error('Unexpected stage '+stage)
}
