// Local, self-contained contact sheet for the frozen synthetic acceptance sites only.
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {verify} from './verify.mjs'

const load=async path=>JSON.parse(await readFile(path))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
async function pictures(folder,receipt){
  const proof=await load(join(folder,'receipt.json'))
  assert.ok(!receipt||receipt===proof.id)
  const bytes=await readFile(join(folder,'observations.json'))
  assert.equal(sha(bytes),proof.files['observations.json'])
  const result={}
  for(const {point,images} of JSON.parse(bytes)){
    if(point.route!=='index.html')continue
    const {file,sha:hash}=images.find(i=>i.kind==='full')
    assert.match(file,/^images\/[a-f0-9]{24}-full\.png$/)
    const image=await readFile(join(folder,file))
    assert.equal(hash,proof.files[file])
    assert.equal(sha(image),hash)
    assert.equal(image.subarray(1,4).toString(),'PNG')
    result[point.size[0]+'-'+point.stage.id]='data:image/png;base64,'+image.toString('base64')
  }
  assert.equal(Object.keys(result).length,4)
  return result
}
export async function gallery(samples,path){
  const data={}
  assert.deepEqual(samples.map(r=>r.kind).sort(),['react','static','studio'])
  for(const {kind,site,report} of samples){
    const work=dirname(report)
    const stats=await verify({kind,root:site,work})
    const result=await load(join(work,'result.json'))
    const variants={original:await pictures(join(work,'qa','baseline','qa'))}
    const scores={}
    for(const option of ['A','B','C']){
      const name='option-'+option
      const item=result.attempts.find(s=>s.name===name)
      variants[option]=await pictures(join(work,'qa',name,'qa'),item.receipt)
      scores[option]={score:item.score,passed:item.qualified}
    }
    variants.final=await pictures(join(work,'verified',result.verified.stamp,'qa'),result.verified.receipt)
    const {choice,rounds,points,batches,score}=stats
    // Captions describe these frozen fixtures. Reject a drift in the outcomes they describe.
    assert.equal(choice,'A')
    assert.equal(rounds,kind==='static'?1:0)
    assert.equal(batches,kind==='static'?2:1)
    assert.ok(Object.values(scores).every(option=>option.passed===(kind!=='static')))
    assert.equal(score,100)
    const {actions,links}=result.verified.interactions
    data[kind]={choice,rounds,points,batches,score,actions,links,scores,variants}
  }
  const template=await readFile(new URL('./gallery.html',import.meta.url),'utf8')
  const html=template.replace('/*RESULTS*/null',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
  await writeFile(path,html,{flag:'wx'})
  return path
}
export async function checkGallery(path){
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()})
    await p.goto(pathToFileURL(path).href)
    for(const width of [320,390,900,1440]){
      await p.setViewportSize({width,height:900})
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
    }
    for(const site of ['static','react','studio']){
      await p.getByLabel('網站').selectOption(site)
      for(const type of ['390','1440'])for(const state of ['before','after'])for(const version of ['A','B','C','final']){
        for(const key of [type,state,version])await p.locator('button[value="'+key+'"]').click()
        const dimensions=await p.locator('figure img').evaluateAll(async nodes=>Promise.all(nodes.map(async img=>{
          await img.decode()
          return img.naturalWidth
        })))
        assert.deepEqual(dimensions,[+type,+type])
        assert.equal(await p.locator('img').first().getAttribute('alt').then(s=>s.length>0),true)
        assert.equal(await p.locator('button[aria-pressed=true]').count(),3)
        assert.ok((await p.locator('#note').innerText()).length>10)
      }
    }
    await p.setViewportSize({width:320,height:700})
    await p.locator('figure button').first().focus()
    await p.keyboard.press('Enter')
    assert.ok(await p.locator('dialog').isVisible())
    await p.locator('dialog img').evaluate(img=>img.decode())
    assert.equal(await p.locator('dialog img').evaluate(img=>img.clientWidth),1440)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
    await p.keyboard.press('Escape')
    assert.ok(!await p.locator('dialog').isVisible())
    assert.equal(await p.evaluate(()=>document.activeElement===document.querySelector('figure button')),true)
    await p.emulateMedia({media:'print'})
    assert.ok((await p.pdf({format:'A4'})).length>5000)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
