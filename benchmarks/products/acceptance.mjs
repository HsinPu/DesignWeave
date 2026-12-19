// Reduce one full, inspected run. Verification checks identities and receipts;
// use replay.mjs for a new live test. Never write evidence in verification mode.
import {createHash} from 'node:crypto'
import {checkBudget} from './budget.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'

const hash=v=>createHash('sha256').update(v).digest('hex')
const sha=async p=>hash(await readFile(p))
const hex=value=>assert.match(value,/^[0-9a-f]{64}$/)
const json=async p=>JSON.parse(await readFile(p))
const dir='benchmarks/products/',page='docs/planning/product-cases/sites.html'
const file=dir+'acceptance.json',base=await json(dir+'baseline.json')
const db=await json('skills/designweave/assets/product-cases.json')
const {version}=await json('package.json')
const [command,artifacts,times,legacy,gallery,surfaces,...extra]=process.argv.slice(2)
assert.equal(extra.length,0)
assert.ok(!command||command==='--record'&&artifacts&&times&&legacy&&gallery&&surfaces,
  'Run from root, optionally --record NEW_RUN PROFILE.json LEGACY.json GALLERY.zip SURFACES.json')
const media='library/flagships/'
const sites=base.sites
assert.equal(new Set(sites.map(s=>s.id)).size,86)
const roles={
  duty:'值班人員',operator:'操作員',guest:'訪客',member:'成員',recipient:'收件人',reader:'讀者',
  colorist:'調色師',captioner:'字幕編輯',editor:'編輯',director:'導播',mixer:'混音師',accountant:'會計',
  dispatcher:'調度員',cashier:'收銀員',manager:'管理人員',clerk:'承辦人',scheduler:'排程人員',
  admin:'管理員',reviewer:'審核者',client:'委託人',engineer:'工程師',designer:'設計師',visitor:'參觀者',
  buyer:'採購者',shipper:'託運人',consultant:'顧問',sales:'業務',organizer:'主辦人',analyst:'分析師',
  translator:'翻譯人員',lead:'負責人',agent:'客服',student:'學員',leader:'領隊',hiker:'健行者',
  photographer:'攝影者',runner:'跑者',listener:'聽眾',subscriber:'訂戶',family:'家庭使用者',
  participant:'參加者',sender:'寄件人',facilitator:'主持人',traveler:'旅客',owner:'擁有者'
}
const modes=['normal','recover','return']
const sequence=base.widths.flatMap(width=>modes.map(mode=>[width,mode]))
const shared=['examples/site.js','examples/site.css','gallery/data.js','tools/flagship-trust.json',
  'library/extended/sites.json','skills/designweave/assets/product-cases.json',dir+'baseline.json']
const checks=(await readdir(dir)).filter(s=>/^(?:p[2-7](?:-[a-z0-9]+)?|replay|legacy|helpers|profile|budget|surfaces|panels)\.mjs$/.test(s)).sort()
const signature=async files=>Object.fromEntries(await Promise.all(files.map(async p=>[p,await sha(p)])))
const generation=await signature(shared)
const harness=await signature(checks.map(f=>dir+f))
function identity(site){
  const r=db.entries.find(r=>r.id===site.id)
  assert.ok(roles[r.role])
  return {id:site.id,version:r.version,layout:r.layout??null,stage:site.stage,family:site.family,entry:site.entry,
    role:r.role,keys:r.keys,retention:site.retention,protected:site.protected,flows:site.flows}
}
function checkRun(r,s){
  assert.equal(r.id,s.id)
  assert.ok(r.steps.length>0&&r.checks.length>=2)
  assert.deepEqual(r.failures,[])
  for(const obs of r.checks){
    assert.ok(Object.hasOwn(obs,'expected')&&Object.hasOwn(obs,'actual')&&obs.name)
    assert.deepEqual(obs.actual,obs.expected,obs.name)
  }
  if(s.family==='login'){
    assert.ok(r.steps.every(step=>step.length===2))
    assert.deepEqual(r.checks.find(c=>c.name==='ephemeral login')?.actual,[0,0,0])
    assert.equal(r.files.length,0)
  }
  if(r.width===1440&&r.mode==='normal'){
    const c=r.control
    assert.ok(c?.detected&&c.field&&c.name&&c.expected)
    assert.notEqual(c.expected,c.injected)
    assert.ok(r.checks.some(obs=>obs.name===c.name&&obs.actual===c.expected))
  }else assert.equal(r.control,undefined)
  const names=r.images.map(v=>v.file)
  const prefix=[s.id,r.width,r.mode].join('-')+'-'
  assert.equal(new Set(names).size,names.length)
  assert.ok(names.includes(prefix+'result.png'))
  if(r.mode==='normal')assert.ok(names.includes(prefix+'entry.png'))
  for(const image of r.images){
    assert.ok(image.file.startsWith(prefix)&&/^[a-zA-Z0-9-]+\.png$/.test(image.file))
    hex(image.hash)
  }
  for(const f of r.files){
    assert.ok(f.bytes>0&&!/[\\/]/.test(f.name))
    hex(f.hash)
  }
}
const widths=[320,390,768,1024,1440]
const routeSet=sites.filter(s=>s.entry.startsWith('examples/'))
  .flatMap(s=>widths.flatMap(w=>s.views.map(v=>[s.id,w,v]))).sort()
const routeId=hash(JSON.stringify(routeSet))
assert.equal(routeSet.length,1910)
assert.equal(new Set(routeSet.map(String)).size,1910)
const sourceFiles=async s=>{
  if(!s.entry.startsWith('examples/'))return null
  const plan='examples/'+s.id+'/check.json'
  const files=(await json(plan)).files
  assert.ok(files.includes(s.entry)&&files.includes('examples/site.js'))
  const local=files.filter(p=>p.startsWith('examples/'+s.id+'/'))
  return hash(JSON.stringify(await signature([plan,...local])))
}
async function reduce(){
  const folder=resolve(artifacts),source=join(folder,'report.json')
  const raw=await json(source),profile=await json(times),old=await json(legacy)
  assert.equal(version,raw.version)
  assert.equal(version,profile.version)
  assert.equal(version,old.version)
  assert.equal(old.gallery,generation['gallery/data.js'])
  assert.equal(old.runtime,raw.source)
  assert.equal(raw.source,generation['examples/site.js'])
  assert.equal(raw.runs.length,516)
  checkBudget(profile,base)
  assert.equal(profile.host.at(-1),old.browser)
  assert.equal(profile.runtimeBytes,(await readFile('examples/site.js')).length)
  assert.equal(old.cases.flatMap(v=>v.scenarios).length,208)
  assert.deepEqual([old.extended.runs,old.named.flows,old.total],[162,50,420])
  const layout=await json(surfaces)
  assert.equal(layout.source,raw.source)
  assert.deepEqual(layout.errors,[])
  assert.equal(layout.sites,81)
  assert.equal(layout.routes,routeSet.length)
  assert.deepEqual(layout.visited,routeSet)
  const active=new Set(routeSet.map(String)),seenPanels=new Set()
  for(const p of layout.visible){
    assert.ok(active.has(String([p.id,p.width,p.hash])))
    assert.ok(p.w>=144&&p.h>=10&&p.spill<=2&&p.key)
    assert.deepEqual(p.issues,[])
    assert.ok(Number.isInteger(p.controls)&&Number.isInteger(p.actions)&&p.controls>=p.actions&&p.actions>=0)
    if(p.actions>=2)assert.ok(Number.isFinite(p.gap)&&p.gap>=5.99)
    else assert.equal(p.gap,null)
    seenPanels.add(JSON.stringify([p.id,p.width,p.hash,p.key]))
  }
  assert.equal(seenPanels.size,855)
  assert.equal(layout.visible.length,855)
  for(const width of widths){
    const panels=layout.visible.filter(p=>p.width===width)
    const total=k=>panels.reduce((n,p)=>n+p[k],0)
    assert.deepEqual([panels.length,total('controls'),total('actions')],[171,293,268])
  }
  const minimumGap=Math.min(...layout.visible.flatMap(p=>p.gap===null?[]:[p.gap]))
  const expected=sites.filter(s=>s.entry.startsWith(media)).flatMap(s=>
    ['index.html','site.css','app.js'].map(k=>media+s.id+'/site/'+k))
  expected.push(...['workspace.js','workspace.css','icons.js','palettes.js'].map(k=>media+'shared/'+k))
  assert.deepEqual(await signature(expected),raw.workspaces)
  const runs=[]
  for(const s of sites){
    const rows=raw.runs.filter(r=>r.id===s.id)
    assert.deepEqual(rows.map(r=>[r.width,r.mode]),sequence)
    for(const r of rows){
      checkRun(r,s)
      for(const shot of r.images){
        const b=await readFile(join(folder,shot.file))
        assert.equal(hash(b),shot.hash,shot.file)
        assert.equal(b.readUInt32BE(16),r.width)
        assert.equal(b.readUInt32BE(20),r.width===390?844:900)
      }
    }
    const native=old.cases.find(row=>row.id===s.id)
    if(s.entry.startsWith(media))assert.ok(!native)
    else assert.equal(native.check,await sha('examples/'+s.id+'/check.json'))
    runs.push({...identity(s),seed:await sha(s.entry),files:await sourceFiles(s),native:native?.scenarios??null,measurements:profile.sites[s.id],
      control:rows[0].control,journeys:rows.map(r=>({
        width:r.width,mode:r.mode,steps:r.steps,checks:r.checks.map(c=>[c.name,c.expected,c.actual]),
        images:r.images,downloads:r.files,receipt:hash(JSON.stringify(r))}))})
  }
  return {format:1,version,started:raw.started,reviewer:'Codex',host:profile.host,samples:profile.samples,
    runtimeBytes:profile.runtimeBytes,generation,harness,workspaces:raw.workspaces,
    screens:{widths,routes:layout.routes,regions:layout.visible.length,routeId,
      controls:layout.visible.reduce((n,p)=>n+p.controls,0),actions:layout.visible.reduce((n,p)=>n+p.actions,0),minimumGap},
    receipts:{surfaces:await sha(surfaces),gallery:await sha(gallery),journeys:await sha(source),legacy:await sha(legacy),profile:await sha(times)},
    previousChecks:{original:208,extended:old.extended,named:old.named},sites:runs}
}
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sum=(runs,field)=>runs.reduce((n,r)=>n+r[field].length,0)
function details(s){
  const obs=s.control
  const label=['主流程','復原','取消或返回']
  const compare=base.widths.map(w=>{
    const runs=s.journeys.filter(r=>r.width===w)
    const values=runs.map((r,i)=>label[i]+' '+r.checks.length+' 項').join('、')
    return '<li><strong>'+w+' px</strong>　'+values+'</li>'
  }).join('')
  const downloads=[...new Set(s.journeys.flatMap(r=>r.downloads.map(f=>f.name)))]
  const note=s.family==='login'?'未記錄登入輸入。未觀察到儲存寫入或檔案下載。':
    downloads.length?'讀回下載檔　'+downloads.map(esc).join('、'):'直接讀回頁面，未下載檔案。'
  return `<details class="run-results"><summary>驗收紀錄 · v${esc(s.version)} · 6 / 6</summary>
<p>${roles[s.role]}　依 ${s.keys.map(esc).join('、')} 核對</p>
<ul>${compare}</ul>
<p>主流程讀到 <strong>${esc(obs.expected)}</strong>。將畫面替換成 <del>${esc(obs.injected)}</del> 後，同一項檢查如期指出不一致。</p>
<p>${note}</p>
</details>`
}
function render(html,proof){
  let count=0
  const updated=html.replace(/<article class="site-plan" id="case-([a-z0-9-]+)"[\s\S]*?<\/article>/g,(block,id)=>{
    const row=proof.sites.find(s=>s.id===id)
    assert.ok(row,id)
    const clean=block.replace(/<details class="run-results">[\s\S]*?<\/details>\n/,'')
    assert.match(clean,/<div class="live-links">/)
    count++
    return clean.replace('<div class="live-links">',()=>details(row)+'\n<div class="live-links">')
  })
  assert.equal(count,86)
  return updated
}
function serialize(p){
  const {sites,...head}=p
  const rows=sites.map(({journeys,...s})=>'    '+JSON.stringify(s).slice(0,-1)+',"journeys":[\n'+
    journeys.map(j=>'      '+JSON.stringify(j)).join(',\n')+'\n    ]}')
  return JSON.stringify(head,null,2).trimEnd().slice(0,-2)+',\n  "sites":[\n'+rows.join(',\n')+'\n  ]\n}\n'
}
const proof=command?await reduce():await json(file)
assert.equal(proof.version,version)
assert.equal(proof.format,1)
assert.equal(proof.reviewer,'Codex')
assert.ok(Number.isFinite(Date.parse(proof.started)))
assert.equal(proof.sites.length,86)
assert.equal(proof.runtimeBytes,(await readFile('examples/site.js')).length)
checkBudget({...proof,sites:Object.fromEntries(proof.sites.map(s=>[s.id,s.measurements]))},base)
assert.deepEqual(proof.generation,generation)
assert.deepEqual(proof.harness,harness)
assert.deepEqual(proof.workspaces,await signature(Object.keys(proof.workspaces)))
assert.equal(Object.keys(proof.workspaces).length,19)
assert.deepEqual(proof.screens,{widths,routes:routeSet.length,regions:855,routeId,controls:1465,actions:1340,minimumGap:6})
for(const name of ['gallery','journeys','profile','legacy','surfaces'])hex(proof.receipts[name])
const {original,extended,named}=proof.previousChecks
assert.deepEqual([original,extended.runs,named.flows],[208,162,50])
hex(extended.log)
hex(named.evidence)
const totals={sites:86,journeys:0,controls:0,steps:0,checks:0,images:0,downloads:0}
for(const [i,s] of proof.sites.entries()){
  const info=identity(sites[i])
  for(const [k,v] of Object.entries(info))assert.deepEqual(s[k],v,s.id+' '+k)
  assert.equal(s.seed,await sha(s.entry),s.id+' entry')
  assert.equal(s.files,await sourceFiles(s),s.id+' original files')
  assert.deepEqual(s.journeys.map(r=>[r.width,r.mode]),sequence)
  if(s.entry.startsWith('examples/')){
    const plan=await json('examples/'+s.id+'/check.json')
    assert.deepEqual(s.native,plan.cases.flatMap(c=>base.widths.map(w=>[c.id,w,c.steps.length])))
  }else assert.equal(s.native,null)
  for(const [j,r] of s.journeys.entries()){
    hex(r.receipt)
    const origin={id:s.id,width:r.width,mode:r.mode,steps:r.steps,
      checks:r.checks.map(([name,expected,actual])=>({name,actual,expected})),
      images:r.images,files:r.downloads,failures:[],...j===0?{control:s.control}:{}}
    checkRun(origin,s)
    assert.equal(hash(JSON.stringify(origin)),r.receipt,s.id+' '+r.mode+' '+r.width)
    totals.journeys++
    if(origin.control)totals.controls++
  }
  for(const key of ['steps','checks','images','downloads'])totals[key]+=sum(s.journeys,key)
}
assert.deepEqual([totals.journeys,totals.controls],[516,86])
const html=await readFile(page,'utf8'),updated=render(html,proof),data=serialize(proof)
assert.deepEqual(JSON.parse(data),proof)
if(command){
  await writeFile(file,data)
  await writeFile(page,updated)
}else{
  assert.equal(hash(html),hash(updated),'Stale per-site report')
  assert.equal(await sha(file),hash(data),'Inconsistent receipt formatting')
}
console.log(command?'Reduced reviewed captures':'Verified recorded evidence only',JSON.stringify(totals),hash(data))
