// This command only operates on its own newly created, offline monitoring site.
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {manage} from '../../tools/install.mjs'
const home=resolve('.artifacts')
await mkdir(home,{recursive:true})
const dir=await mkdtemp(join(home,'qa-demo-')),root=join(dir,'site'),work=join(dir,'session')
console.log('Private demo',dir)
await mkdir(root)
const {target,version}=await manage('install',root)
const load=name=>import(pathToFileURL(join(target,'scripts',name+'.mjs')))
const {startSession,session,summary}=await load('qa-session')
const {repair,selectRound}=await load('qa-repair')
const {apply,undo}=await load('qa-apply')
const {report}=await load('qa-report')
const {json,sha}=await load('spec-model')
const {starter}=await load('qa-plan')
const style=`:root{font:16px/1.55 "Segoe UI","Microsoft JhengHei",sans-serif;background:#edf3f2;color:#132f36}
*{box-sizing:border-box}body{margin:0}header{background:#0f323c;color:white;padding:20px}
.wrap{max-width:760px;margin:auto}main{padding:24px 16px}small{color:#425e62}
header .wrap,article,nav{display:flex;align-items:center;gap:12px}
header .wrap,article{justify-content:space-between}header span{color:#a8efda}
h1{font-size:26px;margin:6px 0 16px}h2,p{margin:0}h2{font-size:18px}
section{background:white;border-radius:14px;border:1px solid #d5e0e0;overflow:hidden}
article{padding:20px}article+article{border-top:1px solid #dfebeb}
nav{gap:2px}button{height:18px;width:18px;line-height:14px;color:white;background:#006252;border:0;padding:0;border-radius:3px;cursor:pointer}
button+button{background:#334759}button:focus-visible{outline:3px solid #ad4c00;outline-offset:3px}
output{display:block;background:#d4efe6;color:#114f42;margin:16px 0;padding:14px;border-radius:9px}
#stamp{color:#999;font-size:15px}#level{color:#a03418}
@media(max-width:380px){article{padding:14px;gap:6px}}`
const html=`<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>機房值班台</title><link rel="stylesheet" href="site.css"></head>
<body><header><div class="wrap"><b>North Dock</b><span>值班台 · 演練</span></div></header>
<main class="wrap"><small>台北機房　／　資料庫</small><h1>待處理的告警</h1>
<section><article><div><h2>db-01</h2><p>容量 82%</p></div><b id="neighbor">觀察中</b></article>
<article><div><h2>db-02</h2><p id="level">CPU 96%</p><p id="stamp">更新於 16:32</p></div>
<nav id="tools" aria-label="告警操作"><button id="ack" aria-label="接手" title="接手">✓</button><button id="mute" aria-label="靜音" title="靜音">−</button></nav></article></section>
<output id="result">尚未接手</output><small>模擬訊號，接手不會改變主機狀態。</small></main>
<script>document.getElementById('ack').onclick=()=>{document.getElementById('result').textContent='已接手 db-02';document.dispatchEvent(new CustomEvent('assigned',{detail:{host:'db-02'}}))};document.getElementById('mute').onclick=()=>document.getElementById('result').textContent='已靜音 db-02'</script></body></html>`
const check={files:['index.html','site.css'],sizes:[[390,844],[1440,900]],cases:[{
  id:'assign',path:'index.html',see:['#ack','#neighbor'],steps:[['click','#ack'],['text','#result','已接手 db-02'],
    ['text','#neighbor','觀察中'],['text','#level','CPU 96%']],events:{assigned:[{host:'db-02'}]}}]}
for(const [file,content] of Object.entries({'index.html':html,'site.css':style,'check.json':json(check)}))
  await writeFile(join(root,file),content,{flag:'wx'})
const plan={...starter(check),data:'synthetic',minimum:100,mode:'fix',writable:['site.css'],
  profiles:['monitoring'],roles:['operator'],design:{gap:8}}
Object.assign(plan.tasks[0],{goal:'接手 db-02，保留另一列與主機讀值',role:'operator',seed:'16-32',
  target:{group:'article',label:'db-02',role:'button',name:'接手',at:1},feedback:{selector:'#result',text:'已接手 db-02'}})
const options={root,driverRoot:process.cwd()}
await writeFile(join(dir,'plan.json'),json(plan),{flag:'wx'})
await startSession(plan,work,options)
const before=await report(join(work,'baseline','qa'),join(dir,'before'),{root,work})
console.log('Before',before)
assert.equal(before.exit,1)
const result=await repair(work,{...options,file:'site.css'})
assert.equal(result.exit,0,JSON.stringify(result))
const choice=await selectRound(work,options,'best')
const approved={...options,approval:choice.approval,write:true}
assert.equal((await apply(work,{...approved,write:false})).preview,true)
assert.equal(await readFile(join(root,'site.css'),'utf8'),style)
const applied=await apply(work,approved)
assert.ok(applied.applied&&applied.verified,JSON.stringify(applied))
const site=join(work,choice.name,'site','index.html')
assert.ok((await undo(work,{...options,write:true})).verified)
assert.equal(sha(await readFile(join(root,'site.css'))),sha(style))
const after=await report(join(work,choice.name,'qa'),join(dir,'after'),{root,work})
assert.equal(after.exit,0)
const history=summary(await session(work,options))
const receipt={version,before,after,rounds:history.used.rounds,screensReserved:history.used.screens,
  selected:choice.name,applied:true,verified:true,reverted:true,original:join(root,'index.html'),candidate:site}
await writeFile(join(dir,'demo.json'),json(receipt),{flag:'wx'})
console.log('Verified',receipt)
