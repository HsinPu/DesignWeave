// Paired, known-answer regression against a *separate installed* skill.
// No browser tasks, trial prompts, acceptable answers or targets ship in the Skill.
import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const get=async f=>JSON.parse(await readFile(new URL(f,import.meta.url),'utf8'))
const exact=(step,n)=>step.action===n.action||step.flow===n.action
export async function measure(root,{cli=false}={}){
  const file=join(root,'scripts/product-cases.mjs')
  const {productCases}=await import(pathToFileURL(file))
  const inputs=await get('queries.json'),expected=await get('expected.json')
  const named=JSON.parse(await readFile(join(root,'assets/flagship-index.json')))
  assert.equal(inputs.length,86)
  assert.equal(new Set(inputs.map(x=>x.text)).size,86)
  assert.equal(new Set(expected.map(x=>x.id)).size,86)
  const rows=[],flows=[]
  const ask=async q=>{
    const data=JSON.stringify(q)+'\n'
    const value=await productCases(q)
    const count=Buffer.byteLength(data+JSON.stringify(value)+'\n')
    assert.equal(value.spent,count)
    assert.ok(count<=12288)
    assert.equal(value.verified,false)
    if(cli){
      const r=spawnSync(process.execPath,[file,'--stdin'],{input:data,encoding:'utf8',windowsHide:true})
      assert.equal(r.status,0,r.stderr)
      assert.deepEqual(JSON.parse(r.stdout),value)
    }
    return value
  }
  for(const {number,text} of inputs){
    const n=expected.find(x=>x.number===number)
    const q={mode:'redesign',enabled:true,devices:['mobile','desktop'],text}
    const a=await ask(q),b=await ask({...q,exclude:[n.action]})
    const item=a.items[0],step=item?.steps[0]
    const status=!item?'uncovered':item.id!==n.id?'wrong-site':!exact(step,n)?'wrong-method':'hit'
    rows.push({number,expected:n.id,first:item?.id??null,action:step?.action??null,flow:step?.flow??null,status,
      prohibited:b.items.some(x=>x.id===n.id||x.steps.some(s=>exact(s,n))),reason:b.rejected[0]?.reason??null,
      positiveBytes:a.spent,negativeBytes:b.spent})
  }
  for(const e of named.entries)for(const a of e.actions){
    const q={mode:'create',enabled:true,devices:a.devices,slots:a.requires,roles:a.roles,
      needs:[{id:'N1',text:'指定流程',flow:a.flow}]}
    const r=await ask(q)
    const control=await ask({...q,slots:a.requires.slice(1)})
    flows.push({id:a.flow,expected:e.id,matched:r.items[0]?.steps[0]?.flow===a.flow&&r.items[0].id===e.id,
      blocked:!control.items.length&&control.rejected[0]?.reason==='missing-capability',bytes:r.spent})
  }
  const summary={queries:rows.length,hit:rows.filter(s=>s.status==='hit').length,miss:rows.filter(s=>s.status!=='hit').length,
    wrong:rows.filter(s=>s.status.startsWith('wrong')).length,uncovered:rows.filter(s=>s.status==='uncovered').length,
    excluded:rows.filter(s=>!s.prohibited&&s.reason==='forbidden').length,prohibited:rows.filter(s=>s.prohibited).length,
    flows:flows.length,named:flows.filter(s=>s.matched).length,missingSlot:flows.filter(s=>s.blocked).length,
    largest:Math.max(...rows.flatMap(r=>[r.positiveBytes,r.negativeBytes]),...flows.map(r=>r.bytes)),cli}
  return {summary,rows,flows}
}
export function verify({summary,rows,flows}){
  assert.deepEqual(rows.filter(s=>s.status!=='hit'||s.prohibited||s.reason!=='forbidden'),[])
  assert.deepEqual(flows.filter(s=>!s.matched||!s.blocked),[])
  assert.equal(summary.hit,86)
  assert.equal(summary.named,25)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  assert.ok(process.argv[2],'Provide the isolated installation directory')
  const report=await measure(resolve(process.argv[2]),{cli:true})
  console.log(JSON.stringify(report))
  verify(report)
}
