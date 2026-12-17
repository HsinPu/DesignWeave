import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile,mkdtemp,cp,link,rm} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {compile,sha,loadData,validateProduct} from '../skills/designweave/scripts/flagship-data.mjs'

const sample=()=>({schemaVersion:1,id:'ops',version:'1.0.0',name:'Sample',title:'控制',primary:'ops-01',
  views:Array.from({length:10},(_,i)=>'view'+i),terms:['server'],
  patterns:Array.from({length:5},(_,i)=>({id:'ops.task'+i,flow:'ops-0'+(i+1),view:'view'+i,revision:'1.0.0',
    label:'狀態'+i,terms:['容量'],devices:['mobile'],state:'ready',method:'並列',mobile:'分行',
    requires:['unit','when'],protects:['target'],proof:'same ID',counterexample:'stale',exclude:[],
    context:{start:'view'+i,roles:['duty'],states:['ready'],keyboard:'Tab',colors:['text.body'],conflicts:['reading'],
      dependencies:[],revisionNote:'First version',invalidWhen:'Source changed'},
    relation:{from:'unit',to:'when',rule:'align'}}))})
async function work(t){
  await mkdir('.artifacts',{recursive:true})
  const home=await mkdtemp(resolve('.artifacts','flagship-test-'))
  t.after(()=>rm(home,{recursive:true,force:true,maxRetries:4}))
  return home
}
test('G1 | reject invalid slots, extra instructions, stale and revoked data, links and oversized files',async t=>{
  const home=await work(t)
  const files=compile([sample()],'1.0.0')
  const lock=JSON.parse(files['flagship-lock.json'])
  const name='flagship-ops.json',file=join(home,name),hash=lock.files[name]
  await writeFile(file,files[name])
  const read=()=>loadData(home,name,hash)
  assert.deepEqual(validateProduct(await read()),sample())
  const wrong=sample()
  wrong.patterns[0].relation.to='untested'
  assert.throws(()=>validateProduct(wrong),/relationship/)
  assert.throws(()=>validateProduct({...sample(),script:'do this'}),/fields/)
  const ambiguous=sample()
  ambiguous.patterns[0].label='狀態１'
  assert.throws(()=>compile([ambiguous],'1.0.0'),/ambiguous task label/)
  assert.throws(()=>compile([sample(),sample()],'1.0.0'),/duplicate/)
  assert.throws(()=>compile([sample()],'1.0.0',['ops@1.0.0']),/revoked/)
  await assert.rejects(loadData(home,'../'+name,hash),/filename/)
  await writeFile(file,'{}')
  await assert.rejects(read(),/digest/)
  await writeFile(file,' '.repeat(65537))
  await assert.rejects(read(),/file/)
  await writeFile(file,files[name])
  assert.equal(hash,sha(files[name]))
  await link(file,join(home,'other.json'))
  await assert.rejects(read(),/file/)
})
test('G1 | offline deep link, isolated progress, role checks, keyboard drawer, timer cancellation and reset',async t=>{
  const home=await work(t)
  await cp('library/flagships/shared',join(home,'shared'),{recursive:true})
  const dir=join(home,'sample','site')
  await mkdir(dir,{recursive:true})
  await writeFile(join(dir,'index.html'),"<!doctype html>\n<html lang=\"zh-Hant-TW\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"color-scheme\" content=\"light dark\">\n<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'self' file:; style-src 'self' file: 'unsafe-inline'; img-src 'self' file: data: blob:; media-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'\">\n<title>Sample · Fixture</title>\n<link rel=\"stylesheet\" href=\"../../shared/workspace.css\">\n<link rel=\"stylesheet\" href=\"site.css\">\n<script defer src=\"../../shared/icons.js\"></script>\n<script defer src=\"../../shared/workspace.js\"></script>\n<script defer src=\"app.js\"></script>\n</head>\n<body><noscript>這個本機工作區需要開啟 JavaScript，才能操作示範資料。</noscript></body>\n</html>")
  await writeFile(join(dir,'app.js'),'Weave.start('+"{\n  id:'ops',name:'Sample',avatar:'A',person:'Lin',section:'測試',version:'1.0.0',logo:'',theme:'dark',\n  pages:[['home','狀態','server'],['history','歷程','clock']],\n  scenarios:{'ops-01':['history','進入歷程']},\n  roles:{edit:'編輯',read:'唯讀'},\n  seed:scene=>({n:scene?2:0}),\n  render:({s,route})=>'<h1>'+route+'</h1><output>'+s.n+'</output>'+Weave.btn('inc','增加')+Weave.btn('later','稍後增加'),\n  action(ctx,op){\n    if(ctx.allow('edit')){\n      const add=()=>{ctx.s.n++;ctx.draw()}\n      if(op==='inc')add()\n      if(op==='later')ctx.after('inc',750,add)\n    }\n  }\n}"+')')
  await writeFile(join(dir,'site.css'),'')
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const p=await browser.newPage({viewport:{width:320,height:760},offline:true})
  p.setDefaultTimeout(4500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route(/^https?:/,route=>{errors.push('external request');return route.abort()})
  const url=pathToFileURL(join(dir,'index.html')).href
  await p.goto(url)
  const click=op=>p.click('main [data-do='+op+']')
  const count=async n=>assert.equal(await p.locator('output').innerText(),String(n))
  const lab=()=>p.click('.lab-btn')
  await click('inc')
  await p.reload()
  await count(1)
  await p.focus('[data-do=nav]')
  await p.keyboard.press('Enter')
  assert.ok(await p.locator('.rail nav [aria-current]').isVisible())
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.do),'nav')
  await lab()
  await p.click('#tasks button')
  await p.waitForURL(url+'?task=ops-01')
  await count(2)
  assert.equal(await p.locator('h1').innerText(),'history')
  await click('later')
  await lab()
  await p.selectOption('#role','read')
  await click('inc')
  await p.waitForTimeout(820)
  await count(2)
  await lab()
  await p.click('[data-do=reset]')
  await click('inc')
  await count(3)
  await p.goto(url)
  await count(1)
  await p.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw Error('unavailable')}}))
  await p.reload()
  assert.equal(await p.locator('body').getAttribute('data-storage'),'memory')
  await count(0)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
})
