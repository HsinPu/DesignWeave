import {createServer} from 'node:http'
import {execFile} from 'node:child_process'
import {once} from 'node:events'
import {promisify} from 'node:util'
import {dirname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from 'esbuild'

const component='queue.jsx'
const route='reports/06'
const html=`<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>月報處理</title>
<style>body{font:16px/1.5 system-ui;color:#142d40;margin:24px}.actions{margin:16px 0;display:flex;gap:8px;align-items:center}
button{font:inherit;padding:8px}@media(max-width:600px){.stack{display:grid;padding:12px;background:#edf2fb}.stack strong{font-size:22px}}</style>
<div id="root"></div><script src="/app.js"></script></html>`

// Serve two independent in-memory builds on loopback. No paths from HTTP are opened.
async function serve(file){
  const requests=[],delivered=[],pair=new Map()
  let bundle
  async function compile(inject=false){
    let src=await readFile(file,'utf8')
    if(inject){
      src=src.replace('if(v===version.current)','if(true)')
        .replace('{viewer?<span','{false?<span')
        .replace(/(document\.dispatchEvent\([^\n]+)/,'$1\n      $1')
    }
    const {outputFiles}=await build({stdin:{contents:src,loader:'jsx',resolveDir:dirname(fileURLToPath(import.meta.url))},
      bundle:true,platform:'browser',write:false,minify:true,define:{'process.env.NODE_ENV':'"production"'}})
    bundle=outputFiles[0].contents
  }
  await compile()
  const server=createServer((req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1')
    const reply=(type,body,status=200)=>{
      res.writeHead(status,{'content-type':type,'cache-control':'no-store'})
      res.end(body)
    }
    if(req.method==='GET'){
      if(url.pathname==='/'+route)return reply('text/html',html)
      if(url.pathname==='/app.js')return reply('text/javascript',bundle)
      if(/^\/(preview|data)\/R0[67]$/.test(url.pathname)){
        requests.push(req.url)
        const id=url.pathname.split('/').at(-1)
        const done=()=>reply('application/json',JSON.stringify({id}),url.searchParams.has('fail')?503:200)
        if(url.pathname.startsWith('/preview/'))return setTimeout(done,120)
        // Each serial switch test requests both months. Hold both until the new
        // selection is known, then release the newer result first on the wire.
        pair.set(id,done)
        if(pair.size===2){
          const newer=pair.get('R07'),older=pair.get('R06')
          pair.clear()
          newer()
          delivered.push('R07')
          setTimeout(()=>{older();delivered.push('R06')},35)
        }
        return
      }
    }
    reply('text/plain','No fixture',404)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {origin:'http://127.0.0.1:'+server.address().port,requests,delivered,compile,
    close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections()})}
}
const finished=['text','#status','完成 R06']
const submit=['click','#submit']
function contract(origin){
  const common={path:route,ready:'main',see:['#item','#submit'],protectWidths:[1440]}
  const cases=[
    {...common,id:'switch',steps:[['click','#first'],['click','#next'],['text','#status','資料已更新'],['text','#item','R07']]},
    {...common,id:'retry',query:{retry:'1'},steps:[submit,['text','#status','請重試'],submit,finished],events:{'report:done':['R06']}},
    {...common,id:'keyboard',steps:[['tabTo','#submit'],['press','#submit','Enter'],finished],events:{'report:done':['R06']}},
    {id:'viewer',path:route,query:{role:'viewer'},ready:'main',see:['#item','a'],protect:true,
      steps:[['hidden','#submit'],['text','#read','僅供檢視']],events:{'report:done':[]}}
  ]
  const claims=[
    ['從六月改選七月','舊回應到達後仍選中 R07','舊結果覆蓋新結果',[3,4]],
    ['首次失敗後重試','只完成一次 R06','重複通知或錯誤未清除',[4]],
    ['鍵盤建立預覽','只完成一次 R06','重複通知或無法聚焦',[3]],
    ['直接開啟唯讀頁','看不到建立按鈕，無預覽事件','放寬操作權限',[1,2]]
  ]
  return {schemaVersion:1,plan:{origin,cases,sizes:[[390,844],[1440,900]],timeoutMs:2500},flows:cases.map((c,i)=>{
    const [when,then,avoid,proof]=claims[i]
    return {id:c.id,test:c.id,role:c.protect?'viewer':'editor',priority:'P0',route:route+(c.query?'?'+new URLSearchParams(c.query):''),
      data:c.id,theme:'light',given:'本機報表 R06',allow:c.protect?'維持原狀':'手機動作區重排',when,then,avoid,proof}
  })}
}
async function inspectComparison(index,variant){
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage()
    const network=[]
    page.context().on('request',r=>{if(!r.url().startsWith('file:'))network.push(r.url())})
    await page.goto(pathToFileURL(index).href)
    await page.selectOption('select','viewer-390x844')
    const link=page.locator('.link:visible')
    const expected=variant.origin+'/'+route+'?role=viewer'
    assert.equal(await link.getAttribute('href'),expected)
    assert.deepEqual(network,[])
    const [copy]=await Promise.all([page.waitForEvent('popup'),link.click()])
    await copy.locator('#read').waitFor({timeout:5000})
    assert.equal(copy.url(),expected)
    assert.equal(await copy.locator('#submit').count(),0)
    assert.ok(network.length>=2&&network.every(url=>new URL(url).origin===variant.origin))
  }finally{await browser.close()}
}
async function integration(site){
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}})
    const url=site.origin+'/'+route
    await page.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort())
    await page.goto(url)
    await page.locator('#submit').waitFor()
    site.requests.length=0
    await page.evaluate(()=>{
      const b=document.getElementById('submit')
      b.click()
      b.click()
    })
    await page.getByText('完成 R06').waitFor()
    await page.locator('a').click()
    for(const op of ['reload','goBack','goForward']){
      await page[op]()
      await page.locator('main').waitFor()
      assert.equal(await page.locator('#submit').count(),op==='goBack'?1:0)
    }
    assert.deepEqual(site.requests,['/preview/R06'])
  }finally{await browser.close()}
}

export async function trial(project,target){
  const file=join(project,component)
  const source=await readFile(new URL('./queue.jsx',import.meta.url),'utf8')
  const edit=source.replace('className="actions"','className={viewer?"actions":"actions stack"}')
  const idea=join(project,'.ideas')
  await mkdir(join(idea,'A'),{recursive:true})
  await writeFile(file,source,{flag:'wx'})
  const copy=join(idea,'A',component)
  await writeFile(copy,edit,{flag:'wx'})
  const put=(name,data)=>writeFile(join(project,name),JSON.stringify(data),{flag:'wx'})
  const run=async(op,args=[],expected=0)=>{
    const cmd=[join(target,'scripts','redesign.mjs'),op,'.review',...args]
    const r=await promisify(execFile)(process.execPath,cmd,{cwd:project,windowsHide:true,timeout:120000})
      .catch(e=>{if(e.code!==expected)throw e;return e})
    assert.equal(r.code??0,expected,r.stdout)
    return JSON.parse(r.stdout)
  }
  const original=await serve(file)
  let variant
  try{
    variant=await serve(copy)
    await put('queue-brief.json',{schemaVersion:1,id:'queue',mode:'implement',directions:'single',chooser:'assistant',
      goal:'手機預覽動作與報表編號上下排列',roles:['editor','viewer'],files:[component],
      preserve:['桌面與唯讀版不變','保留非同步行為'],environment:'受控的 React 本機資料',recovery:'回復元件原始碼'})
    await put('queue-contract.json',contract(original.origin))
    await run('init',['queue-brief.json'])
    await run('guard',['queue-contract.json'])
    await integration(original)
    const base=await run('baseline')
    assert.equal(base.checks,8)
    await put('.ideas/layout.json',{schemaVersion:1,findings:[{problem:'動作辨識度不足',basis:'手機編號與按鈕並列',
      target:'報表預覽',measure:'識別碼、操作結果和桌面保護'}],options:[
      {id:'A',name:'上下排列',approach:'加大編號與預覽入口',tradeoff:'多用一行高度',files:[component],origin:variant.origin}]})
    const set=await run('propose',['.ideas/layout.json'])
    assert.equal(set.status,'passed')
    await inspectComparison(set.index,variant)
    await put('queue-choice.json',{schemaVersion:1,proposal:set.id,hash:set.hash,choice:'A',by:'assistant',
      reason:'測試指定的手機重排',rules:['保留桌面、唯讀畫面與操作']})
    await run('select',['queue-choice.json'])
    await run('apply',['pilot','--write'])
    assert.equal(await readFile(file,'utf8'),edit)
    // A broken build must not inherit approval from a passing preview.
    await original.compile(true)
    const broken=await run('verify',[],1)
    const bad=await run('report',[],1)
    assert.equal(bad.counts.failed,8)
    const evidence=JSON.parse(await readFile(broken.report,'utf8'))
    for(const row of evidence.cases){
      const reason=row.key.startsWith('switch-')?'step-4-text':row.key.startsWith('viewer-')?'step-1-hidden':'event-mismatch'
      assert.ok(row.issues.some(i=>i.reason===reason),JSON.stringify(row))
    }
    await original.compile()
    await integration(original)
    original.requests.length=0
    original.delivered.length=0
    const ok=await run('verify')
    const report=await run('report')
    assert.equal(report.counts.passed,8)
    for(const endpoint of ['/data/R06','/data/R07','/preview/R06?fail=1','/preview/R06'])
      assert.equal(original.requests.filter(r=>r===endpoint).length,endpoint==='/preview/R06'?4:2)
    assert.equal(original.requests.length,10)
    assert.deepEqual(original.delivered,['R07','R06','R07','R06'])
    await run('undo',['pilot','--write'])
    assert.equal(await readFile(file,'utf8'),source)
    await original.compile()
    const rollback=await run('verify')
    assert.equal(rollback.status,'passed')
    return {baseline:base.checks,rejected:bad.counts.failed,passed:ok.checks,restored:rollback.checks,scope:'Loopback React fixture only'}
  }finally{
    await variant?.close()
    await original.close()
  }
}
