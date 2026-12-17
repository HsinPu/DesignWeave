// Independent acceptance. No product runner, QA decision, task selectors or generated build is used to drive the browser.
import assert from 'node:assert/strict'
import {readFile,readdir,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {join,relative,resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {originals,sourceId} from './sites.mjs'

const load=async path=>JSON.parse(await readFile(path))
const sha=data=>createHash('sha256').update(data).digest('hex')
const conditions={
  static:['unit0','unit1','接手','已接手','help.html'],
  react:['R14','R51','覆核','已覆核','help.html'],
  studio:['ink','bind','Reserve','Reserved','access.html']
}
export const fixtures={...originals,studio:await load(new URL('./studio.json',import.meta.url))}
export const frozen=await load(new URL('./frozen.json',import.meta.url))
for(const [name,files] of Object.entries(fixtures))assert.equal(sourceId(files),frozen.sources[name])

async function compile(files){
  if(!files['src/main.jsx'])return files
  // Rebuild directly from the tested project, independent of its candidate and dist folders.
  const dir=fileURLToPath(new URL('../react/',import.meta.url))
  const {build}=createRequire(join(dir,'package.json'))('esbuild')
  const out=await build({stdin:{contents:files['src/main.jsx'].toString(),resolveDir:dir,loader:'jsx'},
    bundle:true,write:false,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}})
  return {...files,'src/main.jsx':Buffer.from(out.outputFiles[0].contents)}
}
async function inspectReport(browser,work,result){
  const path=join(work,'report.html')
  assert.equal(sha(await readFile(path)),result.report)
  const p=await browser.newPage(),external=[]
  await p.route(/^https?:/,r=>{external.push(r.request().url());return r.abort()})
  await p.goto(pathToFileURL(path).href)
  assert.ok((await p.locator('h1').innerText()).includes(result.choice+' 案 · 已套用並通過驗收'))
  assert.equal(await p.locator('article.chosen').count(),1)
  assert.ok((await p.locator('article.chosen').innerText()).includes(result.version))
  assert.equal(await p.locator('article').count(),result.attempts.length)
  assert.ok((await p.locator('body').innerText()).includes(result.files.join('、')))
  assert.equal(await p.locator('nav a').count(),4)
  assert.equal(await p.locator('script,iframe').count(),0)
  for(const ref of await p.locator('a').evaluateAll(nodes=>nodes.map(n=>n.href))){
    const file=fileURLToPath(ref)
    assert.ok(!relative(work,file).startsWith('..')&&(await stat(file)).isFile(),file)
  }
  const detail=p.locator('summary').first()
  await detail.focus()
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('details').first().getAttribute('open'),null)
  await p.keyboard.press('Space')
  assert.equal(await p.locator('details').first().getAttribute('open'),'')
  await p.evaluate(()=>{for(const e of document.querySelectorAll('details'))e.open=true})
  for(const width of [320,390,1440]){
    await p.setViewportSize({width,height:900})
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  assert.ok(await p.locator('img').count()>=4)
  await p.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()})))
  await p.emulateMedia({media:'print'})
  assert.equal(await p.locator('nav').isVisible(),false)
  assert.ok((await p.pdf({format:'A4'})).length>1000)
  assert.deepEqual(external,[])
  await p.close()
}

async function photos(dir,expected){
  const receipt=await load(join(dir,'receipt.json'))
  if(expected)assert.equal(receipt.id,expected)
  const rows=await load(join(dir,'observations.json'))
  const map=new Map()
  for(const {point,images,gaps} of rows){
    assert.deepEqual(gaps,[])
    const image=images.find(v=>v.kind==='full')
    assert.match(image.file,/^images\/[a-f0-9]{24}-full\.png$/)
    const hash=sha(await readFile(join(dir,image.file)))
    assert.equal(hash,image.sha)
    assert.equal(hash,receipt.files[image.file])
    map.set([point.route,...point.size,point.stage.id].join('/'),hash)
  }
  assert.equal(map.size,rows.length)
  return map
}

async function exercise(browser,kind,files,expected){
  const [other,subject,before,after,protect]=conditions[kind]
  const assets=await compile(files)
  const origin='http://127.0.0.1:3491'
  const pages=Object.keys(files).filter(f=>f.endsWith('.html'))
  const records=[]
  for(const [width,height] of [[390,844],[1440,900]]){
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',colorScheme:'light',locale:'zh-TW',timezoneId:'UTC',serviceWorkers:'block'})
    const errors=[]
    await p.route('**/*',r=>{
      const u=new URL(r.request().url()),file=u.pathname.slice(1)
      if(u.origin!==origin||!Object.hasOwn(assets,file)){errors.push(file);return r.abort()}
      const contentType=file.endsWith('.css')?'text/css':file.endsWith('jsx')?'text/javascript':'text/html;charset=utf-8'
      return r.fulfill({contentType,body:assets[file]})
    })
    p.on('pageerror',e=>errors.push(e.message))
    const capture=async(file,phase)=>{
      const key=[file,width,height,phase].join('/')
      const hash=sha(await p.screenshot({animations:'disabled',fullPage:true,scale:'css'}))
      assert.equal(hash,expected.get(key),'Independent screenshot differs at '+key)
      records.push(key)
    }
    await p.goto(origin+'/index.html')
    assert.equal(await p.locator('button').count(),2)
    assert.equal(await p.locator('#'+subject).innerText(),before)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
    await capture('index.html','before')
    await p.locator('#'+subject).click()
    assert.equal(await p.locator('#'+subject).innerText(),after)
    assert.equal(await p.locator('#'+subject).isDisabled(),true)
    assert.equal(await p.locator('#'+other).innerText(),before)
    assert.equal(await p.locator('#'+other).isEnabled(),true)
    await capture('index.html','after')
    await p.reload()
    await p.locator('#'+subject).focus()
    await p.keyboard.press('Enter')
    assert.equal(await p.locator('#'+subject).innerText(),after)
    assert.equal(await p.locator('#'+other).innerText(),before)
    await p.reload()
    await p.locator('#'+other).click()
    assert.equal(await p.locator('#'+other).innerText(),after)
    assert.equal(await p.locator('#'+other).isDisabled(),true)
    assert.equal(await p.locator('#'+subject).innerText(),before)
    assert.equal(await p.locator('#'+subject).isEnabled(),true)
    for(const file of kind==='static'?['history.html',protect]:[protect]){
      await p.locator('a').click()
      assert.equal(p.url(),origin+'/'+file)
      assert.ok(await p.locator('h1').isVisible())
      await capture(file,'before')
      await capture(file,'after')
    }
    assert.deepEqual(errors,[])
    await p.close()
  }
  assert.equal(records.length,pages.length*4)
  assert.equal(records.length,expected.size)
}

export async function verify({kind,root,work}){
  const original=fixtures[kind],files={}
  assert.ok(original)
  const result=await load(join(work,'result.json')),decision=await load(join(work,'decision.json'))
  assert.equal(result.status,'applied')
  assert.equal(result.verified.status,'matched')
  assert.equal(result.verified.coverage,1)
  assert.equal(result.verified.interactions.actions,4)
  assert.equal(result.verified.interactions.links,kind==='static'?4:2)
  assert.deepEqual(result.verified.interactions,decision.interactions)
  assert.equal(result.verified.reference,decision.receipt)
  assert.equal(result.version,decision.version)
  assert.ok(result.attempts.some(a=>a.name===result.version&&a.qualified&&a.receipt===decision.receipt))
  assert.deepEqual(result.attempts.slice(0,3).map(a=>a.name).sort(),['option-A','option-B','option-C'])
  assert.equal(result.usage.rounds,result.attempts.length-3)
  assert.ok(result.usage.rounds<=3)
  if(kind==='static')assert.ok(result.usage.rounds>0)
  if(result.limits)assert.ok(result.usage.screens<=result.limits.screens)
  const names=Object.keys(original).sort()
  const found=await readdir(root,{recursive:true,withFileTypes:true})
  assert.deepEqual(found.filter(v=>v.isFile()).map(v=>relative(root,join(v.parentPath,v.name)).replaceAll('\\','/'))
    .filter(v=>!v.startsWith('.agents/')).sort(),names)
  assert.deepEqual(result.routes.slice().sort(),names.filter(k=>k.endsWith('.html')))
  assert.deepEqual(result.files.slice().sort(),names.filter(k=>k.endsWith('.css')))
  for(const name of names){
    files[name]=await readFile(join(root,name))
    if(result.files.includes(name)){
      assert.equal(sha(files[name]),decision.files[name])
      assert.ok(files[name].toString().startsWith(original[name]))
      assert.notEqual(sha(files[name]),sha(original[name]))
    }else assert.equal(files[name].toString(),original[name])
  }
  const baseline=await photos(join(work,'qa','baseline','qa'))
  const chosen=await photos(join(work,'qa',result.version,'qa'),decision.receipt)
  assert.match(result.verified.stamp,/^[0-9a-f-]{36}$/)
  const live=await photos(join(work,'verified',result.verified.stamp,'qa'),result.verified.receipt)
  assert.deepEqual(chosen,live)
  assert.equal(result.verified.points,live.size)
  const protect=conditions[kind][4]
  for(const [key,hash] of live)if(key.startsWith(protect+'/'))assert.equal(hash,baseline.get(key))
  assert.notEqual(live.get('index.html/390/844/before'),baseline.get('index.html/390/844/before'))
  const browser=await chromium.launch()
  try{
    await inspectReport(browser,work,result)
    await exercise(browser,kind,original,baseline)
    await exercise(browser,kind,files,live)
  }finally{await browser.close()}
  return {kind,choice:result.choice,rounds:result.usage.rounds,points:live.size,batches:result.done.length,
    screensReserved:result.usage.screens,seconds:Math.ceil(result.elapsedMs/1000),score:result.verified.score,
    output:sourceId(files),independent:'passed'}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [kind,root,work]=process.argv.slice(2)
  console.log(JSON.stringify(await verify({kind,root:resolve(root),work:resolve(work)})))
}
