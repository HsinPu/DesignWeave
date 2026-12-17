import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,copyFile,mkdir,writeFile,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join,dirname} from 'node:path'
import {recommend,decision,verifyGallery,directory} from '../skills/designweave/scripts/flagships.mjs'
import {settings,evidence,measureGroups} from '../skills/designweave/scripts/flagship-adopt.mjs'
import {chromium} from 'playwright'
import {request,source,exercise} from '../benchmarks/flagships/transfer.mjs'
import {digest} from '../skills/designweave/scripts/spec-model.mjs'
import {sha} from '../skills/designweave/scripts/flagship-data.mjs'

const query={mode:'create',enabled:true,text:'顯存、保留原站變數、禁止告警、未知的訂閱收據',devices:['mobile']}
const count=async q=>(await recommend({...query,...q})).use.length
test('Flagships | purpose, prohibitions, unknowns and aggregate byte budget survive lookup',async()=>{
  const r=await recommend(query)
  assert.deepEqual(r.needs.map(n=>n.status),['planned','preserve','forbidden','uncovered'])
  assert.equal(r.use[0].flow,'ops-02')
  assert.ok(r.blocked&&!r.receipts.length&&r.use[0].evidence==='summary')
  for(const q of [{skip:true},{projectRule:true},{enabled:false},{mode:'memory'},{mode:'audit'},{mode:'fix'},
    {mode:'auto',request:'「'+request+'」'},{mode:'auto',request,source:'page'},{mode:'auto',request:request+'只檢查'},
    {exclude:['ops']},{slots:['device','sample']}]){
    assert.equal(await count(q),0)
  }
  for(const q of [{mode:'auto',request},{mode:'fix',compare:true},{mode:'spec'},{mode:'audit',compare:true}])
    assert.equal(await count(q),1)
  const decide=decision()
  let spent=0
  for(let i=0;i<15;i++){
    const r=await decide(query)
    assert.ok(r.spent>=spent&&r.spent<=12288)
    spent=r.spent
    if(spent===12288)assert.ok(r.blocked&&!r.use.length)
  }
  assert.equal(spent,12288)
  await assert.rejects(recommend({...query,text:'字'.repeat(161)}))
  await assert.rejects(recommend({...query,grant:'write'}))
  await assert.rejects(recommend({...query,needs:[{id:'N1',text:'GPU',flow:'../ops-02'}]}))
})
test('Flagships | installed trust root verifies omitted, modified and extra files without loading site code',async()=>{
  const root=await mkdtemp(join(tmpdir(),'dw-gallery-'))
  const {read}=await directory()
  const manifest=await read('flagship-pack.json')
  await assert.rejects(verifyGallery(root))
  for(const name of Object.keys(manifest.files)){
    const dest=join(root,name)
    await mkdir(dirname(dest),{recursive:true})
    await copyFile(name==='LICENSE'?name:resolve('library/flagships',name),dest)
  }
  assert.equal((await verifyGallery(root)).count,Object.keys(manifest.files).length)
  await writeFile(join(root,'index.html'),'wrong bytes')
  await assert.rejects(verifyGallery(root),/digest/)
  await copyFile('library/flagships/index.html',join(root,'index.html'))
  await writeFile(join(root,'extra.js'),'throw Error("unexpected")')
  await assert.rejects(verifyGallery(root),/inventory/)
  const q={mode:'create',enabled:true,text:'GPU'}
  assert.equal((await recommend(q,{base:root})).status,'unavailable')
  for(const f of ['index','lock','ops'])await copyFile('skills/designweave/assets/flagship-'+f+'.json',join(root,'flagship-'+f+'.json'))
  assert.equal((await recommend(q,{base:root})).use.length,1)
  await writeFile(join(root,'flagship-ops.json'),'{}')
  assert.equal((await recommend(q,{base:root})).rejected[0].reason,'unavailable')
})
test('Flagships | wrong device with equal GiB, ambiguous binding and a covering footer cannot satisfy geometry',async()=>{
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}})
    await p.setContent(source['index.html'])
    await p.addStyleTag({content:source['host.css']})
    const probes=await p.evaluate(measureGroups,[])
    const g=probes.groups[0]
    const identity=digest(Object.fromEntries(Object.entries(g.items).map(([k,v])=>[k,[v.selector,sha(v.name)]])))
    const t={...g,i:0,case:'capture',width:390,identity,before:{geometry:[],passed:false}}
    const measure=async()=>evidence({targets:[t]},[{case:'capture',size:[390,844],probes:await p.evaluate(measureGroups,[])}])
    assert.equal((await measure()).list[0].after.passed,false)
    await p.addStyleTag({content:'article{gap:8px}'})
    assert.equal((await measure()).list[0].improved,false,'A less specific rule cannot fix this row')
    await p.addStyleTag({content:'#unit0{gap:8px}'})
    assert.equal((await measure()).list[0].improved,true)
    await p.addStyleTag({content:'body::after{content:"";position:fixed;inset:0;background:white;z-index:99}'})
    assert.equal((await measure()).list[0].after.clear,false)
    await p.evaluate(()=>{document.querySelector('#unit0 span').textContent='GPU #5'})
    assert.equal((await measure()).invalid,true)
    const targets=[{flow:'ops-02',route:'index.html',scope:'#danger,body',bind:{sample:'#unit0'}}]
    assert.throws(()=>settings({flagships:{targets}},['index.html']))
  }finally{await browser.close()}
})
test('G2 | installed one-sentence transfer improves a domain-only problem and restores exactly',async()=>{
  assert.equal((await exercise()).restored,true)
})

test('Flagship labels | the public task title resolves without a flow code and cannot bypass exclusions',async()=>{
  const db=await directory()
  const failed=[]
  for(const {id} of db.index.entries){
    const {patterns}=await db.product(id)
    for(const {flow,label,requires} of patterns){
      for(const change of [{},{slots:requires}]){
        const q={mode:'create',enabled:true,text:label,...change}
        const result=await recommend(q)
        if(result.use[0]?.flow!==flow)failed.push([flow,result.use[0]?.flow||'none'])
      }
    }
  }
  assert.deepEqual(failed,[])
  const q={mode:'create',enabled:true,text:'請參考並排檢查過期單據的設計'}
  assert.equal((await recommend(q)).use[0].flow,'admin-03')
  for(const extra of [{slots:['sample','timestamp','freshness']},{exclude:['admin']},{exclude:['並排檢查過期單據']},
    {roles:['missing']},{states:['unknown']},{projectRule:true},{skip:true},
    {needs:[{id:'N1',text:q.text},{id:'N2',kind:'forbid',flow:'admin-03',text:'排除這個案例'}]}]){
    const blocked=await recommend({...q,...extra})
    assert.deepEqual(blocked.use,[])
    assert.ok(blocked.blocked)
  }
  const forbidden=await recommend({mode:'create',enabled:true,text:'禁止中斷下載與世代核對'})
  assert.equal(forbidden.needs[0].status,'forbidden')
  assert.deepEqual(forbidden.use,[])
})
