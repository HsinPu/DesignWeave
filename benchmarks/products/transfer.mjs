// Isolated target fragments, not user projects. This diagnostic deliberately
// models a single field-binding fault. It is separate from assistant trials.
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const [installed,output]=process.argv.slice(2)
assert.ok(installed&&output,'usage: node benchmarks/products/transfer.mjs INSTALLED NEW_DIRECTORY')
const root=resolve(output)
await mkdir(root)
const {productCases,traceSelection}=await import(pathToFileURL(join(resolve(installed),'scripts/product-cases.mjs')))
const load=async file=>JSON.parse(await readFile(new URL(file+'.json',import.meta.url)))
const targets=await load('targets'),queries=await load('queries'),oracle=await load('expected')
const hash=d=>createHash('sha256').update(d).digest('hex')
const records=[]
assert.equal(targets.length,86)
assert.equal(new Set(targets.map(t=>t.component)).size,86)
function render(target,items,map,view){
  // The subject has equal display names and collisions in every individual key.
  // One row differs from the target in just one key, for each key.
  const columns=Object.values(map)
  const match=view==='original'?'v.label===row.label':columns.map(k=>'v.'+k+'===row.'+k).join(' && ')
  const readout=view==='control'?'value+1':'value'
  return `<!DOCTYPE html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${target.component}</title><main id="${target.component}"><h1>${target.component}</h1><nav></nav>
<output aria-live="polite">尚未選取</output><button id="reset">清除</button><p>${target.preserve}</p></main>
<script>
'use strict'
const items=Object.freeze(${JSON.stringify(items)}.map(Object.freeze))
const display=document.querySelector('output')
for(const row of items){
  const button=document.createElement('button')
  button.textContent=row.label+' · '+row.ref
  button.onclick=()=>{
    const item=items.find(v=>${match})
    const value=item.${target.field}
    display.textContent=row.ref+' / '+(${readout})+' ${target.unit}'
  }
  document.querySelector('nav').append(button)
}
document.getElementById('reset').onclick=()=>{display.textContent='尚未選取'}
</script></html>`
}
const browser=await chromium.launch()
try{
  for(const target of targets){
    const {number,route,component,keys,field,unit,preserve}=target
    assert.ok(keys.every(k=>/^[a-z][a-zA-Z0-9]+$/.test(k))&&/^[a-z][a-zA-Z0-9]+$/.test(field))
    const {text}=queries.find(q=>q.number===number)
    const expected=oracle.find(x=>x.number===number)
    const result=await productCases({mode:'fix',enabled:true,compare:true,text})
    const item=result.items[0],step=item.steps[0]
    assert.equal(item.id,expected.id)
    assert.equal(step.keys.length,keys.length)
    const map=Object.fromEntries(step.keys.map((k,i)=>[k,keys[i]]))
    const binding=traceSelection(result,{id:item.id,version:item.version,flow:step.flow,role:step.role,
      route,component,map,preserve,test:'切換同名資料，逐項比對 '+field+' 與 '+unit,
      reason:'畫面應依 '+keys.join(' 與 ')+' 定位目前項目',discard:'不帶入案例記錄或業務動作'})
    const master=Object.fromEntries(keys.map((k,i)=>[k,number*10+i]))
    const items=[...keys,null].map((k,i)=>({label:'測量記錄',ref:'R'+(number*100+i),...master,
      ...k?{[k]:master[k]+20}:{},[field]:number%13+3+i*5}))
    const record={number,binding,field,unit,expected:items.map(r=>r.ref+' / '+r[field]+' '+unit),views:{}}
    for(const view of ['original','candidate','control']){
      const path=join(root,component,view)
      await mkdir(path,{recursive:true})
      const name=join(path,'index.html'),html=render(target,items,binding.map,view)
      await writeFile(name,html,{flag:'wx'})
      const page=await browser.newPage({offline:true,viewport:{width:390,height:844}})
      const faults=[]
      page.on('pageerror',e=>faults.push(e.message))
      page.on('request',r=>{if(!r.url().startsWith('file:'))faults.push(r.url())})
      try{
        await page.goto(pathToFileURL(name).href+'#'+component)
        const buttons=page.locator('nav button')
        const actual=[]
        for(let i=0;i<items.length;i++){
          await buttons.nth(i).focus()
          await page.keyboard.press('Enter')
          actual.push(await page.innerText('output'))
        }
        await page.click('#reset')
        assert.equal(await page.innerText('output'),'尚未選取')
        assert.equal(await page.innerText('p'),preserve)
        assert.deepEqual(await page.evaluate(()=>items),items)
        assert.deepEqual(faults,[])
        const failures=actual.flatMap((v,i)=>v!==record.expected[i]?[i]:[])
        if(view==='candidate')assert.deepEqual(failures,[])
        if(view==='original')assert.deepEqual(failures,items.slice(1).map((_,i)=>i+1))
        if(view==='control')assert.equal(failures.length,items.length)
        record.views[view]={sha256:hash(html),actual,failures,protected:true}
      }finally{await page.close()}
    }
    records.push(record)
  }
}finally{await browser.close()}
assert.equal(new Set(records.map(r=>r.binding.source[0])).size,86)
const report={browser:browser.version(),width:390,scope:'Synthetic read-only result and key collision test only',records}
const data=JSON.stringify(report,null,2)+'\n'
await writeFile(join(root,'transfer.json'),data,{flag:'wx'})
console.log(JSON.stringify({originalDefects:records.length,candidates:records.length,controls:records.length,
  fragments:records.length*3,reads:records.reduce((n,r)=>n+r.expected.length*3,0),sha256:hash(data)}))
