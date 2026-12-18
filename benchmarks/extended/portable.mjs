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
const extracted=join(dir,'進階 案例')
const url=pathToFileURL(join(extracted,'index.html'))
const gallery=new URL('examples/extended/index.html',url)
const original=new URL('examples/index.html',url)
const errors=[]
let visits=0

async function journey(page,row,width){
  const start=new URL('examples/'+row.id+'/index.html',url)
  await page.goto(start.href)
  await page.waitForSelector('html[data-view=home]')
  const link=page.locator('#dw-route [data-workflow]')
  assert.equal(await link.innerText(),row.task+' →',row.id)
  const workflow=gallery.href+'?case='+row.id
  assert.equal(await link.evaluate(el=>el.href),workflow)
  const geometry=await page.evaluate(()=>{
    const bar=document.querySelector('#dw-route')
    const covers=[...bar.querySelectorAll('a')].map(el=>{
      const r=el.getBoundingClientRect()
      return r.width>=24&&r.height>=24&&r.left>=0&&r.right<=innerWidth+1&&
        el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
    return {fits:bar.scrollWidth<=bar.clientWidth+1,links:covers}
  })
  assert.deepEqual(geometry,{fits:true,links:[true,true]},row.id+' '+width)
  await link.focus()
  await page.keyboard.press('Enter')
  await page.waitForURL(workflow)
  await page.waitForSelector('html[data-step=edit] main h1')
  assert.equal(await page.locator('html').getAttribute('data-site'),row.id)
  const routes=await page.locator('#foot .links a').evaluateAll(links=>links.map(a=>a.href))
  assert.ok(routes.length>=2&&routes.every(s=>s.startsWith(start.href+'#')))
  await page.locator('#foot .links a').nth(1).click()
  await page.waitForURL(routes[1])
  assert.equal(await page.locator('html').getAttribute('data-view'),new URL(routes[1]).hash.slice(1))
  assert.equal(await page.locator('#dw-route a').first().evaluate(el=>el.href),gallery.href+'#'+row.id)
  if(row===cases[0]){
    await page.emulateMedia({media:'print'})
    assert.equal(await page.locator('#dw-route:visible').count(),0)
    await page.emulateMedia({media:'screen'})
    await page.locator('#dw-route a').first().click()
    await page.waitForSelector('#'+row.id+' .visual:focus')
  }
  visits++
}

async function visit(){
  const browser=await chromium.launch({args:['--mute-audio']})
  try{
    const intro=await browser.newPage({offline:true,viewport:{width:390,height:844}})
    intro.setDefaultTimeout(9000)
    await intro.goto(url.href)
    await intro.waitForSelector('.case')
    assert.equal(intro.url(),gallery.href)
    assert.equal(await intro.locator('.case').count(),cases.length)
    await intro.locator('#beacon [data-cmd=compare]').click()
    for(const mode of ['desktop','mobile']){
      await intro.locator('[data-cmd=compare-'+mode+']').click()
      const images=await intro.locator('#compare .pair img').evaluateAll(async list=>{
        await Promise.all(list.map(img=>img.decode()))
        return list.map(img=>img.naturalWidth)
      })
      assert.deepEqual(images,Array(2).fill(mode==='desktop'?1440:390))
    }
    await intro.keyboard.press('Escape')
    await intro.waitForSelector('#beacon [data-cmd=compare]:focus')
    await intro.locator('.originals').click()
    await intro.waitForURL(original.href)
    await intro.locator('#dw-route [data-workflow]').click()
    await intro.waitForSelector('.case')
    assert.equal(intro.url(),gallery.href)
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
  await run('python',['-B','-X','utf8','tools/extended_pack.py','--verify','--extract',extracted],{cwd:root})
  await visit()
  console.log(JSON.stringify({visits,errors:errors.length,first:errors.slice(0,12)}))
  assert.deepEqual(errors,[])
  assert.equal(visits,cases.length*2)
  const replay=await run(process.execPath,[join(root,'benchmarks','extended','replay.mjs')],{
    cwd:dir,env:{...process.env,DESIGNWEAVE_EXTENDED:extracted}})
  console.log(replay.stdout.trim())
}finally{
  const location=await realpath(dir)
  assert.equal(dirname(location),parent)
  assert.ok(basename(location).startsWith('dw-offline-'))
  await rm(location,{recursive:true,force:true,maxRetries:3})
}
