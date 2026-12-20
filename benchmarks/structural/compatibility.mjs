// Known compatibility only. Supply public roles and slots as fixtures, never as evidence of discovery.
import {readFile} from 'node:fs/promises'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'

const get=async file=>JSON.parse(await readFile(new URL('../products/'+file+'.json',import.meta.url)))
const request='使用 DesignWeave 全自動重構網站'
export async function compatibility(root){
  const load=name=>import(pathToFileURL(join(root,'scripts',name+'.mjs')))
  const {structuralCatalog}=await load('sr-catalog')
  const {compareAll,adopt,shortlist}=await load('sr-ranking')
  const catalog=await structuralCatalog({request})
  const queries=await get('queries'),answers=await get('expected')
  const cases=[],named=[]
  function compare(query,role,slots,policy){
    const groups=compareAll(catalog,[{id:'test',axis:'operation',path:'index.html',query,role,slots,verified:true,
      transition:true,counter:true,secondary:true,witness:['fixture']}],policy)
    assert.equal(groups[0].cells.length,86)
    const short=shortlist(catalog,groups)
    assert.ok(short.ids.length<=5&&short.spent<=12288)
    return {winner:groups[0].choice.winner,top:groups[0].choice.top[0]?.flow,read:short.ids,
      picked:adopt(groups,short,catalog).picks.map(p=>p.flow)}
  }
  for(const {number,text} of queries){
    const {id,action}=answers.find(v=>v.number===number)
    const e=catalog.entries.find(e=>e.id===id)
    const f=e.flows.find(v=>v.action===action||v.id===action)
    const run=policy=>compare(text,f.roles[0],f.keys,policy)
    const a=run(),b=run({excludeActions:[action]}),c=run({exclude:[id]})
    cases.push({number,id,positive:a.winner===id&&a.top===f.id,blocked:b.top!==f.id&&!b.picked.includes(f.id)&&
      c.winner!==id&&!c.read.includes(id),ineligible:run({readOnly:true}).winner===null})
  }
  for(const e of catalog.entries.filter(e=>e.flows.length>1))for(const f of e.flows){
    const run=(slots,role=f.roles[0])=>compare(f.operator,role,slots)
    const a=run(f.keys)
    named.push({name:f.id,positive:a.winner===e.id&&a.top===f.id,
      missing:f.keys.length>0&&f.keys.every(k=>run(f.keys.filter(i=>i!==k)).top!==f.id),
      wrongRole:run(f.keys,'unsupported').winner===null})
  }
  const count=(items,k)=>items.filter(x=>x[k]).length
  const summary={known:cases.length,matched:count(cases,'positive'),excluded:count(cases,'blocked'),readOnly:count(cases,'ineligible'),
    named:named.length,exact:count(named,'positive'),missing:count(named,'missing'),role:count(named,'wrongRole')}
  return {summary,cases,named}
}
export function verifyCompatibility({summary,cases,named}){
  assert.equal(new Set(cases.map(x=>x.id)).size,86)
  assert.equal(new Set(named.map(x=>x.name)).size,25)
  assert.deepEqual(cases.filter(x=>!x.positive||!x.blocked||!x.ineligible),[])
  assert.deepEqual(named.filter(x=>!x.positive||!x.missing||!x.wrongRole),[])
  assert.deepEqual(summary,{known:86,matched:86,excluded:86,readOnly:86,named:25,exact:25,missing:25,role:25})
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  assert.ok(process.argv[2],'Supply the installed skill directory')
  const result=await compatibility(resolve(process.argv[2]))
  console.log(JSON.stringify(result.summary))
  verifyCompatibility(result)
}
