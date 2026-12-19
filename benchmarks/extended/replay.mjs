// User-visible inputs and independent expected results. No application imports.
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'

const dir=process.env.DESIGNWEAVE_EXTENDED
const base=dir?pathToFileURL(resolve(dir,'examples/extended/index.html')):new URL('../../examples/extended/index.html',import.meta.url)
const siteUrl=id=>new URL('../'+id+'/index.html#workbench',base).href
const cases=JSON.parse(await readFile(new URL('./scenarios.json',import.meta.url)))
const menu=JSON.parse(await readFile(new URL('../../library/extended/workflows.json',import.meta.url)))
assert.deepEqual(Object.keys(cases),menu.map(item=>item.id))
const selected=process.argv.slice(2)
const ids=selected.length?selected:Object.keys(cases)
assert.ok(ids.every(id=>Object.hasOwn(cases,id)) && new Set(ids).size===ids.length)
const browser=await chromium.launch({args:['--mute-audio']})
const failures=[]
const errors=[]
let downloads=0,count=0
const key=(page,cmd)=>page.locator('[data-cmd="'+cmd+'"]:visible').first()
async function actions(page,lines=[]){
  for(const instruction of lines){
    const [field,...tail]=instruction.split('=')
    const value=tail.join('=')
    if(field.startsWith('!'))await key(page,field.slice(1)).click()
    else if(field.startsWith('@'))await page.locator('[data-field="'+field.slice(1)+'"]').selectOption(value)
    else if(field.startsWith('#'))await page.locator('[data-field="'+field.slice(1)+'"]').fill(value)
    else if(field.startsWith('?'))await page.locator('[data-field="'+field.slice(1)+'"]').click()
    else await page.locator('[data-pick="'+field+'"][data-value="'+value+'"]').first().click()
  }
}
async function cleanLayout(page){
  const overflow=await page.evaluate(()=>[document.documentElement,document.body,...document.querySelector('dw-workbench').shadowRoot.querySelectorAll('main,.panel,.sheet,header,footer,.split,.stack,.titleblock,.actions,.seg')].filter(el=>
    el.clientWidth>0 && el.scrollWidth>el.clientWidth+2 && !el.closest('.scroll,[hidden]')).map(el=>[el.localName,el.className,el.scrollWidth,el.clientWidth]))
  assert.deepEqual(overflow,[],'Unexpected overflow '+JSON.stringify(overflow))
  assert.equal(await page.locator('dw-workbench main h1:visible').count(),1)
}
async function checkDownload(page,item,c){
  const waiting=page.waitForEvent('download')
  await key(page,'download').click()
  const download=await waiting
  const file=download.suggestedFilename()
  assert.equal(file,item.id+'-01.'+(c.ext||'json'))
  const bytes=await readFile(await download.path())
  if(!c.ext || c.ext==='json'){
    const exported=JSON.parse(bytes)
    assert.equal(exported.demo,true)
    assert.equal(exported.site,item.id)
    assert.equal(exported.task,item.task)
    assert.deepEqual(exported.items.map(([k,v])=>[String(k),String(v)]),await page.locator('.ticket .review-values>div').evaluateAll(nodes=>
      nodes.map(el=>[el.querySelector('dt').textContent,el.querySelector('dd').textContent])))
  }
  for(const part of c.file||[])assert.ok(bytes.includes(Buffer.from(part)),file+' lacks '+part)
  if(c.ext==='svg'){
    const decoded=await page.evaluate(async svg=>{
      const doc=new DOMParser().parseFromString(svg,'image/svg+xml')
      if(doc.documentElement.localName!=='svg'||doc.querySelector('script,foreignObject,parsererror,image,use'))return false
      const img=new Image()
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
      await img.decode()
      return img.naturalWidth>0&&img.naturalHeight>0
    },bytes.toString('utf8'))
    assert.ok(decoded,file+' is not a standalone SVG')
  }
  if(c.ext==='wav'){
    assert.equal(bytes.toString('ascii',0,4),'RIFF')
    assert.equal(bytes.toString('ascii',8,12),'WAVE')
    assert.equal(bytes.readUInt16LE(22),2)
    assert.equal(bytes.readUInt32LE(40),bytes.length-44)
    assert.ok(bytes.length>44100)
    let max=0,diff=false
    for(let i=44;i<bytes.length;i+=4){
      const l=bytes.readInt16LE(i),r=bytes.readInt16LE(i+2)
      max=Math.max(max,Math.abs(l),Math.abs(r))
      if(l!==r)diff=true
    }
    assert.ok(diff&&max>1000&&max<32767)
  }
  assert.ok(bytes.length>40)
  await download.delete()
  downloads++
}
async function run(page,id,width){
  const item=menu.find(row=>row.id===id),c=cases[id]
  await page.goto(siteUrl(id))
  const step=async name=>page.locator('html[data-step="'+name+'"] dw-workbench main h1').waitFor()
  await step('edit')
  await cleanLayout(page)
  assert.equal(await page.locator('html').getAttribute('data-site'),id)
  const login=await page.locator('html').getAttribute('data-family')==='access'
  const targets=await page.locator('dw-workbench .return, [data-work-link]').evaluateAll(nodes=>nodes.map(a=>a.href))
  assert.ok(targets.length>=3)
  assert.ok(targets.every(href=>href.split('#')[0]===siteUrl(id).split('#')[0]),id+' left its website')
  for(const url of targets){
    assert.equal(new URL(url).protocol,'file:')
    assert.ok((await stat(fileURLToPath(url))).isFile())
  }
  const primary=()=>page.locator('dw-workbench main [data-cmd="review"]').first()
  await actions(page,c.try)
  const before=await page.locator('dw-workbench main input, dw-workbench main select, dw-workbench main textarea').evaluateAll(nodes=>nodes.map(n=>[n.value,n.checked]))
  await key(page,'settings').click()
  assert.equal(await page.locator('dw-workbench #palette option').count(),121)
  await page.locator('dw-workbench #palette').selectOption({index:width===390?120:1})
  await page.keyboard.press('Escape')
  await key(page,'mode').click()
  assert.deepEqual(await page.locator('dw-workbench main input, dw-workbench main select, dw-workbench main textarea').evaluateAll(nodes=>nodes.map(n=>[n.value,n.checked])),before)
  await primary().focus()
  await page.keyboard.press('Enter')
  const alert=page.locator('dw-workbench #work-problem')
  await alert.waitFor()
  assert.ok((await alert.innerText()).includes(c.error),await alert.innerText())
  assert.ok(await alert.evaluate(el=>el===el.getRootNode().activeElement))
  await cleanLayout(page)
  await key(page,'fix').click()
  await actions(page,c.repair)
  await primary().click()
  await step('review')
  await cleanLayout(page)
  const text=()=>page.locator('#workspace').textContent()
  for(const part of c.check)assert.ok((await text()).includes(part),part+' missing in '+await text())
  if(width===1440){
    await key(page,'edit').click()
    await step('edit')
    await primary().click()
    await step('review')
    for(const part of c.check)assert.ok((await text()).includes(part))
  }
  await actions(page,c.adjust)
  if(c.reviewError){
    await key(page,'commit').click()
    assert.ok((await alert.innerText()).includes(c.reviewError))
    await key(page,'fix').click()
  }
  await key(page,'commit').click()
  await step('records')
  await cleanLayout(page)
  const ticket=await page.locator('dw-workbench .ticket').textContent()
  assert.ok(ticket.includes(item.result)&&ticket.includes(c.final),c.final+' missing in '+ticket)
  assert.equal(await page.locator('dw-workbench main .record').count(),1)
  if(login){
    for(const secret of ['1357','MINT-83','413863'])assert.ok(!ticket.includes(secret))
    await key(page,'logout').click()
    await step('edit')
    await key(page,'records').click()
    await step('records')
    assert.ok((await text()).includes('尚無'))
    await page.goto(siteUrl(id)+'-review')
    await step('edit')
  }else{
    await checkDownload(page,item,c)
    await key(page,'again').click()
    await step('edit')
    await actions(page,c.repeat)
    await primary().click()
    await step('review')
    await key(page,'commit').click()
    await step('records')
    await key(page,'history:0').click()
    assert.equal(await page.locator('dw-workbench .ticket').textContent(),ticket)
    await key(page,'reset').click()
    await key(page,'cancel-reset').click()
    assert.equal(await page.locator('dw-workbench main .record').count(),2)
    await key(page,'reset').click()
    await key(page,'confirm-reset').click()
    await step('edit')
  }
  await page.goto(siteUrl(id)+'-records')
  await page.reload()
  await step('records')
  assert.ok((await text()).includes('尚無'))
  assert.deepEqual(errors,[])
  count++
}
try{
  for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900},offline:true})
    page.setDefaultTimeout(3800)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))errors.push(r.url())})
    page.on('requestfailed',r=>errors.push(r.url()))
    for(const id of ids){
      try{await run(page,id,width)}
      catch(e){
        console.error(width,id,e.stack.slice(0,680),errors)
        errors.length=0
        failures.push(id+'-'+width)
      }
    }
    await page.close()
    console.log('Checked',width,'px',count,'runs so far',failures.length,'failures')
  }
}finally{await browser.close()}
console.log({sites:ids.length,runs:count,downloads,failures})
assert.deepEqual(failures,[])
