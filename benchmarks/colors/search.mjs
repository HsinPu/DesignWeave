// Holdout answers and this independent reference never ship in the Skill.
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {colors} from '../../skills/designweave/scripts/colors.mjs'
import {query,loadIndex} from '../../skills/designweave/scripts/color-query.mjs'

const group=process.argv[2]||'dev'
assert.ok(['dev','holdout'].includes(group))
const file='benchmarks/fixtures/colors-'+group+'.json'
const bytes=await readFile(file),fixture=JSON.parse(bytes)
const sha=data=>createHash('sha256').update(data).digest('hex')
const catalog=JSON.parse(await readFile('library/palettes/catalog.json'))
const rows=[]
for(const name of (await readdir('library/palettes/items')).sort()){
  const item=JSON.parse(await readFile('library/palettes/items/'+name))
  if(item.review.status==='approved'&&!catalog.revoked.includes(item.id))rows.push(item)
}
rows.sort((a,b)=>a.id<b.id?-1:1)
assert.equal(rows.length,120)
const order=['light','dark']
function color(row,role,mode){
  const sheet=row.modes[mode]
  return sheet.base[sheet.roles[role]]
}
function reference(hex){
  // Independent matrix formulation. Work directly from author references.
  const packed=parseInt(hex.slice(1),16)
  const rgb=[16,8,0].map(k=>((packed>>k)&255)/255)
  const mul=(matrix,x)=>matrix.map(a=>a.reduce((sum,v,i)=>sum+v*x[i],0))
  const lin=rgb.map(n=>n>.04045?Math.pow((n+.055)/1.055,2.4):n/12.92)
  const lms=mul([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],
    [.0883024619,.2817188376,.6299787005]],lin).map(n=>Math.pow(n,1/3))
  return mul([[.2104542553,.793617785,-.0040720468],[1.9779984951,-2.428592205,.4505937099],
    [.0259040371,.7827717662,-.808675766]],lms)
}
const request=(args)=>colors({schemaVersion:1,op:'search',...args})
async function compare(q,i){
  if(q.kind==='word'){
    const r=await request({text:q.text})
    return r.matches?.slice(0,3).some(m=>m.series===q.series)
  }
  if(q.kind==='guard'){
    const alt=!!q.variant
    const id=alt?'cedar-sand':'deep-tide',text=alt?'企業':'監控'
    const run=x=>request({text,...x})
    switch(q.scenario){
      case 'skip':return (await run({skip:true})).status==='skipped'
      case 'project-rule':return (await run({projectRule:true})).status==='project-rule'
      case 'memory':return (await run({task:'memory',compare:alt})).status==='skipped'
      case 'audit':case 'fix':return (await run({task:q.scenario})).status==='skipped'
      case 'exclude':{
        const excluded=alt?'forest':'studio'
        return (await request({id,excludeSeries:[excluded]})).status==='no-match'
      }
      case 'bad-hex':return (await run({hex:alt?'#0000':'#ZZZ'})).status==='invalid-query'
      case 'bad-role':return (await run({role:alt?'action.primary':'body'})).status==='invalid-query'
      case 'bad-limit':return (await run({limit:alt?-1:99})).status==='invalid-query'
      case 'corrupt':{
        const raw=await readFile('skills/designweave/assets/palettes.json','utf8')
        const lock=JSON.parse(await readFile('skills/designweave/assets/palettes-lock.json'))
        const damaged=alt?raw.replace('light','Light')+'x':raw.slice(1)
        const result=await query({schemaVersion:1,op:'search',text},()=>loadIndex(damaged,lock))
        return result.status==='index-unavailable'&&!result.matches
      }
      case 'two-locks':{
        const seed=alt?'#FFFF88':'#F5DE69',fixed={'action.fill':seed,'action.on-fill':'#FFFFFF'}
        const result=await request({op:'generate',baseId:id,seed,locks:{dark:fixed}})
        return result.status==='conflict'&&result.values.dark['action.fill']===seed&&
          result.values.dark['action.on-fill']==='#FFFFFF'&&!result.files&&!result.palette
      }
      case 'missing-evidence':{
        const scope={caseId:'beacon',caseVersion:'99.0.0',state:'start',theme:'light',device:alt?'mobile':'desktop'}
        return (await request({id,verifiedOnly:true,scope})).status==='no-match'
      }
      default:throw Error('Unknown guard')
    }
  }
  const modes=q.theme==='both'?order:[q.theme]
  let needle=q.hex
  if(q.kind==='exact'){
    if(q.sample===null){
      let n=0
      do{needle='#'+(++n).toString(16).toUpperCase().padStart(6,'0')}
      while(rows.some(r=>modes.some(m=>color(r,q.role,m)===needle)))
    }else needle=color(rows[q.sample-1],q.role,modes[i%modes.length])
  }
  const target=reference(needle)
  const expected=rows.map(row=>{
    const list=modes.map(mode=>{
      const hex=color(row,q.role,mode)
      const lab=reference(hex)
      const delta=Math.sqrt(lab.reduce((sum,n,i)=>sum+(n-target[i])**2,0))
      return {id:row.id,theme:mode,hex,delta}
    })
    return list.sort((a,b)=>a.delta-b.delta)[0]
  }).filter(r=>q.kind==='nearest'||r.hex===needle).sort((a,b)=>a.delta-b.delta||(a.id<b.id?-1:1)).slice(0,3)
  const result=await request({role:q.role,theme:q.theme,match:q.kind,hex:needle})
  return result.status===(expected.length?'matched':'no-match')&&result.matches.length===expected.length&&expected.every((e,j)=>{
    const r=result.matches[j]
    return r.role===q.role&&r.theme===e.theme&&r.hex===e.hex&&r.id===e.id&&Math.abs(e.delta-r.delta)<1e-10&&r.exact===(needle===e.hex)
  })
}
const counts={word:0,exact:0,nearest:0,guard:0},failures=[]
const totals={...counts}
for(const [i,q] of fixture.questions.entries()){
  totals[q.kind]++
  if(await compare(q,i))counts[q.kind]++
  else failures.push({question:i+1,kind:q.kind})
}
assert.deepEqual(totals,{word:24,exact:12,nearest:12,guard:12})
const result={group,version:fixture.version,questions:sha(bytes),catalogVersion:catalog.catalogVersion,
  index:sha(await readFile('skills/designweave/assets/palettes.json')),counts,totals,failures}
await mkdir('.artifacts/colors',{recursive:true})
await writeFile('.artifacts/colors/'+group+'.json',JSON.stringify(result,null,2)+'\n')
console.log(group,counts,failures)
assert.ok(counts.word>=22&&counts.exact+counts.nearest+counts.guard===36)
