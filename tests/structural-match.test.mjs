import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {project} from '../benchmarks/auto/sites.mjs'
import {structuralCatalog} from '../skills/designweave/scripts/sr-catalog.mjs'
import {compareSite} from '../skills/designweave/scripts/sr-match.mjs'
import {interval,chooseFit,compareAll,shortlist,adopt,sharedDesign} from '../skills/designweave/scripts/sr-ranking.mjs'
const direct={request:'使用 DesignWeave 全自動重構網站',synthetic:true}
const catalog=await structuralCatalog(direct)
function need(id,query,role,slots,axis='operation'){
  return {id,axis,path:'index.html',query:'營運中心 '+query,role,slots,verified:true,counter:true,transition:true,
    secondary:true,sample:{home:true,navigation:'row',fields:true,rows:true,density:20,phone:15,accessible:true,tone:'light'},
    witness:['B1','B2','T1']}
}
const gpu=need('gpu','伺服器 GPU 同機單卡時間窗 顯示卡','duty',['device','sample','time'])
const orders=need('orders','訂單逐行配貨 缺貨 分批履約','clerk',['orderId','lineId'])
const clip=need('timeline','剪輯 時間軸 復原重做 播放頭','editor',['clipKey','track','playhead'])
test('SR4 | 86 distinct decisions per task, different workflows for one title and qualified sources only',()=>{
  const groups=compareAll(catalog,[gpu,orders,clip])
  for(const g of groups)assert.equal(new Set(g.cells.map(c=>c.id)).size,86)
  assert.deepEqual(groups.map(g=>g.choice.winner),['ops','filters','cut'])
  assert.deepEqual(groups.map(g=>g.choice.top[0].flow),['ops-02','filters#workbench','cut-02'])
  for(const change of [{slots:['sample','time']},{role:'viewer'},{verified:false},{counter:false}]){
    const [missing]=compareAll(catalog,[{...gpu,...change}])
    assert.equal(missing.choice.winner,null)
    assert.ok(missing.cells.find(c=>c.id==='ops').excluded)
  }
  for(const policy of [{exclude:['ops']},{excludeActions:['ops-02']},{readOnly:true}])
    assert.equal(compareAll(catalog,[gpu],policy)[0].choice.winner,null)
  assert.equal(compareAll(catalog,[{...gpu,slots:['reading','time'],aliases:{device:'reading',sample:'reading'}}])[0].choice.winner,null)
})
test('SR4 | interval scores, close contenders, unread candidates, decision caps and exclusions',()=>{
  assert.deepEqual(interval([1,1,1,null,1]),{low:85,high:100,factors:[1,1,1,null,1]})
  const best={id:'one',low:90,high:90}
  assert.equal(chooseFit([best,{id:'two',low:64,high:83}]).winner,null)
  assert.equal(chooseFit([best,{id:'two',low:64,high:82}]).winner,'one')
  const extra=[...catalog.entries.filter(e=>e.flows.length===1).slice(0,9)].map((e,i)=>{
    const f=e.flows[0]
    return need('need'+i,e.subjects[0]+' '+f.verbs.join(' '),f.roles[0],f.keys)
  })
  const groups=compareAll(catalog,[gpu,orders,clip,...extra])
  assert.ok(new Set(groups.map(g=>g.choice.winner).filter(Boolean)).size>5)
  const s=shortlist(catalog,groups)
  assert.ok(s.ids.length<=5&&s.spent<=12288)
  const chosen=adopt(groups,s,catalog)
  assert.ok(chosen.picks.length<=3&&chosen.picks.every(x=>s.ids.includes(x.id)))
  assert.equal(chosen.picks.flatMap(x=>x.targets).length+chosen.omitted.length,groups.length)
  const tiny=shortlist(catalog,groups,{spent:12280})
  assert.equal(tiny.read.length,0)
  assert.equal(adopt(groups,tiny,catalog).picks.length,0)
  assert.equal(adopt(groups,s,catalog,s.ids).picks.length,0)
})
test('SR4 | separate layout and operation, evidence binding and explicit local rules',async()=>{
  const site={'index.html':'<main><h1>營運中心</h1><p>訂單逐行配貨</p><button id="a" data-order-id="A" data-line-id="02">分批履約</button><output id="picked">無</output></main>'+
    '<script>a.onclick=()=>{picked.textContent="A-02"}</script>'}
  const assist=({schema,stage,source,graph,files,references,needs})=>{
    const meta={schema,stage,source,graph}
    if(stage==='tasks'){
      const f=files.find(x=>x.file==='index.html')
      return {...meta,tasks:[{id:'pick',goal:'按訂單逐行配貨',role:'clerk',path:'index.html',branch:'partial',
        fields:['data-order-id','data-line-id'],sources:[f.facts.find(x=>x.kind==='events').id],
        steps:[['click','#a'],['text','#picked','A-02'],['attribute','#a','data-order-id','A']],
        proof:[2,3],counter:{step:1,instead:['click','h1'],failsAt:2}}]}
    }
    if(stage==='clarify')return {...meta,interpretations:[]}
    assert.ok(references.length&&references.length<=5)
    return {...meta,discard:[]}
  }
  const p=await project(site)
  const before=await p.hash()
  const out=await compareSite({...p,...direct,assist})
  assert.equal(out.status,'compared',JSON.stringify(out))
  const matrix=JSON.parse(await readFile(join(p.work,'matches.json')))
  assert.equal(out.comparisons,172)
  const pick=out.selected.find(i=>i.id==='filters'&&i.axes.includes('operation'))
  assert.ok(pick,JSON.stringify(matrix.groups.map(g=>g.choice)))
  assert.deepEqual(pick.targets.find(i=>i.need==='task-pick').bindings,{orderId:'data-order-id',lineId:'data-line-id'})
  assert.equal(await p.hash(),before)
  const q=await project({...site,'AGENTS.md':'禁止查詢案例'})
  const skipped=await compareSite({...q,...direct})
  assert.equal(skipped.catalog,'skipped')
  assert.equal(skipped.comparisons,0)
  assert.deepEqual(skipped.selected,[])
})

test('SR4 | equal page-type weights, no compensation and one design language across sections',()=>{
  const matrix=(template,a,b)=>({template,cells:[{id:'a',low:a,high:a},{id:'b',low:b,high:b}]})
  const first=matrix('list',100,70),second=matrix('detail',70,77)
  const site=sharedDesign([first,first,first,second])
  assert.equal(site.rows[0].low,85)
  assert.equal(site.choice.winner,'a')
  assert.equal(sharedDesign([first,first,matrix('detail',60,88)]).choice.winner,'b')
  assert.equal(sharedDesign([first,matrix('detail',62,60)]).choice.winner,null)
  const tasks=compareAll(catalog,[{...gpu,query:'儀表板 GPU 採樣 時間窗'},orders])
  assert.deepEqual(tasks.map(t=>t.choice.winner),['ops','filters'])
  const mixed=compareAll(catalog,[{...gpu,axis:'design',path:'cards.html'},{...orders,axis:'design',path:'queue.html'}])
  assert.equal(mixed[0].choice.winner,mixed[1].choice.winner)
  assert.equal(mixed[0].site.rows.length,86)
  assert.equal(mixed[0].choice.winner,null)
  const empty=compareAll(catalog,[{...gpu,verified:false},{...orders,verified:false}])
  assert.equal(adopt(empty,shortlist(catalog,empty),catalog).omitted.length,2)
})
