// Check the archive in a fresh directory with spaces and non-ASCII characters.
import assert from 'node:assert/strict'
import {mkdtemp,readFile,realpath,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {basename,dirname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {chromium} from 'playwright'

const run=promisify(execFile)
const root=fileURLToPath(new URL('../../',import.meta.url))
const cases=JSON.parse(await readFile(join(root,'library','extended','workflows.json')))
const parent=await realpath(tmpdir())
const dir=await mkdtemp(join(parent,'dw-offline-'))
const sourceOnly=process.argv.includes('--source')
const extracted=sourceOnly?root:join(dir,'整合網站 案例')
const url=pathToFileURL(join(extracted,'index.html'))
const legacy=new URL('examples/extended/index.html',url)
const errors=[]
let visits=0,roundTrips=0

async function journey(page,row,width){
  const start=new URL('examples/'+row.id+'/index.html',url)
  const task=start.href+'#workbench'
  await page.goto(start.href)
  await page.waitForSelector('html[data-view=home]')
  await page.evaluate(()=>{window.sameSiteDocument=true})
  const entry=page.locator('dw-next .dw-task')
  const nav=page.locator('[data-work-link]')
  assert.equal(await entry.locator('strong').innerText(),row.task,row.id)
  for(const link of [entry,nav])assert.equal(await link.evaluate(el=>el.href),task)
  const stores=row.id==='filters'
  const chooser=row.id==='daypost'?page.locator('#recipient'):
    page.locator('dw-next [data-home-field]'+(stores?'[aria-pressed=true]':''))
  const read=()=>stores?chooser.getAttribute('value'):chooser.inputValue()
  const key=row.id==='daypost'?'address':await chooser.getAttribute('data-home-field')
  for(const link of [entry,chooser]){
    await link.scrollIntoViewIfNeeded()
    const reachable=await link.evaluate(el=>{
      const r=el.getBoundingClientRect()
      const target=el.getRootNode().elementFromPoint(r.x+r.width/2,r.y+r.height/2)
      return r.width>=24&&r.height>=24&&r.left>=0&&r.right<=innerWidth+1&&el.contains(target)
    })
    assert.ok(reachable,row.id+' '+width+' '+key+' reachable')
  }
  // Re-enter the same document. Try a second choice, then a far option or range endpoint.
  for(const edge of [false,true]){
    const before=await read()
    // Change a real control on the site, then inspect the underlying task draft.
    if(stores){
      const options=page.locator('dw-next [data-home-field][aria-pressed=false]')
      await (edge?options.last():options.first()).click()
    }else if(await chooser.evaluate(el=>el.tagName==='SELECT')){
      const index=await chooser.evaluate((el,edge)=>{
        const available=v=>!v.disabled&&!v.selected
        const choices=Array.from(el.options)
        return edge?choices.findLastIndex(available):choices.findIndex(available)
      },edge)
      assert.ok(index>=0,'no second choice for '+key)
      await chooser.selectOption({index})
    }else{
      await chooser.focus()
      const atEnd=await chooser.evaluate(el=>el.value===el.max)
      await page.keyboard.press(edge?(atEnd?'Home':'End'):(atEnd?'ArrowLeft':'ArrowRight'))
    }
    const value=await read()
    assert.notEqual(value,before,key)
    const expected=row.id==='daypost'?await chooser.evaluate(el=>String(el.selectedIndex)):value
    await entry.focus()
    await page.keyboard.press('Enter')
    await page.waitForURL(task)
    await page.waitForSelector('html[data-step=edit] dw-workbench #workspace h1')
    assert.equal(await page.locator('html').getAttribute('data-site'),row.id)
    assert.equal(await page.locator('iframe').count(),0)
    const result=await page.locator('dw-workbench #workspace').evaluate((root,key)=>{
      const input=root.querySelector('[data-field="'+key+'"]')
      return input?.value??root.querySelector('[data-pick="'+key+'"][aria-pressed=true]')?.dataset.value
    },key)
    assert.equal(result,expected,row.id+' '+width+' '+key+' handoff')
    await page.locator('dw-workbench .product.return').click()
    await page.waitForSelector('html[data-view=home] dw-next .dw-task')
    assert.equal(await read(),value,'home state '+row.id)
    assert.equal(await page.evaluate(()=>window.sameSiteDocument),true)
    roundTrips++
  }
  if(row===cases[0]){
    await page.emulateMedia({media:'print'})
    assert.equal(await page.locator('dw-next:visible').count(),0)
    await page.emulateMedia({media:'screen'})
    await page.goto(legacy.href+'?case='+row.id)
    await page.waitForURL(task)
    await page.waitForSelector('dw-workbench #workspace h1')
  }
  visits++
}

async function visit(){
  const browser=await chromium.launch({args:['--mute-audio']})
  try{
    const intro=await browser.newPage({offline:true,viewport:{width:390,height:844}})
    intro.setDefaultTimeout(9000)
    await intro.goto(url.href+'?view=advanced')
    await intro.waitForSelector('#site-beacon .cover')
    assert.equal(intro.url(),url.href+'?view=site')
    assert.equal(await intro.locator('#grid .cover').count(),cases.length+5)
    await intro.locator('#site-beacon .cover').click()
    for(const [i,w] of [[0,1440],[1,390]]){
      const variants=intro.locator('.preview-controls .variants')
      await variants.last().locator('button').nth(i).click()
      for(const j of [0,1]){
        await variants.first().locator('button').nth(j).click()
        assert.equal(await intro.locator('#full img').evaluate(async img=>{await img.decode();return img.naturalWidth}),w)
      }
    }
    await intro.keyboard.press('Escape')
    await intro.waitForSelector('#site-beacon .cover:focus')
    await intro.goto(legacy.href+'?case=../../private')
    await intro.waitForSelector('#site-beacon .cover')
    assert.equal(intro.url(),url.href+'?view=site')
    await intro.close()
    await Promise.all([390,1440].map(async width=>{
      const page=await browser.newPage({viewport:{width,height:width===390?844:900},offline:true})
      page.setDefaultTimeout(8000)
      page.on('pageerror',error=>errors.push([page.url(),error.message]))
      page.on('requestfailed',req=>{if(req.failure()?.errorText!=='net::ERR_ABORTED')errors.push([page.url(),req.url()])})
      page.on('request',req=>{if(!/^(file|data|blob):/.test(req.url()))errors.push([page.url(),req.url()])})
      for(const row of cases){
        try{await journey(page,row,width)}
        catch(e){errors.push([row.id,width,e.message.slice(0,220)])}
      }
      await page.close()
    }))
  }finally{await browser.close()}
}

try{
  if(!sourceOnly)await run('python',['-B','-X','utf8','tools/extended_pack.py','--verify','--extract',extracted],{cwd:root})
  await visit()
  console.log(JSON.stringify({visits,roundTrips,errors:errors.length,first:errors.slice(0,12)}))
  assert.deepEqual(errors,[])
  assert.equal(visits,cases.length*2)
  assert.equal(roundTrips,visits*2)
  if(!sourceOnly){
    const replay=await run(process.execPath,[join(root,'benchmarks','extended','replay.mjs')],{
      cwd:dir,env:{...process.env,DESIGNWEAVE_EXTENDED:extracted}})
    console.log(replay.stdout.trim())
  }
}finally{
  const location=await realpath(dir)
  assert.equal(dirname(location),parent)
  assert.ok(basename(location).startsWith('dw-offline-'))
  await rm(location,{recursive:true,force:true,maxRetries:3})
}
