// Human-readable color proof. Screenshots and unredacted observations stay outside the release archives.
import {chromium} from 'playwright'
import {comparisons} from './site-comparisons.mjs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
import assert from 'node:assert/strict'
import {step} from '../../skills/designweave/scripts/check.mjs'
import {resolveEntry} from '../../skills/designweave/scripts/color-query.mjs'
import {pool,openPage,sha,devices,settle,json,environment} from './replay.mjs'
import {sources,scopeFor} from './site-sources.mjs'
import {reviewHash,reviewPath} from './site-review.mjs'

const {values:args}=parseArgs({options:{candidate:{type:'string'},batch:{type:'string'},
  ids:{type:'string'},jobs:{type:'string',default:'2'}}})
const {candidate}=args
if(candidate)assert.match(candidate,/^F[2-6]$/)
const dir=candidate?'.artifacts/colors/'+candidate+'/preview':'dist/colors'
const {baseline,catalog,palette,build}=await sources(dir)
const dest=reviewPath(catalog.runtime,'screens',args)
const selected=args.ids?.split(',')
const batch=args.batch||candidate
const items=baseline.inventory.filter(i=>catalog.cases[i.id].tier==='full'&&
  (!batch||i.phase===batch)&&(!selected||selected.includes(i.id)))
assert.ok(items.length&&(!selected||items.length===selected.length))
const colors=resolveEntry(palette.entries.find(e=>e.id==='deep-tide'))
const labels={original:'原色',light:'亮色',dark:'深色',restored:'還原'}
// Use complete raster tiles for pixel comparisons. Partial repaints of the
// same SVG filter can otherwise differ at the edges of unchanged tiles.
const browser=await chromium.launch({args:['--disable-partial-raster']})
const tasks=items.flatMap(i=>devices.map(([w,h])=>[i,w,h]))
// Native control corners occasionally differ by 1–2 channel levels after
// repaint. Keep both PNG hashes, quantify the deviation and reject larger edits.
async function pixels(page,shots){
  if(shots.original.sha256===shots.restored.sha256)return {different:0,delta:0,ok:true}
  const urls=await Promise.all(['original','restored'].map(async tag=>
    'data:image/png;base64,'+(await readFile(dest+'/'+shots[tag].file)).toString('base64')))
  return page.evaluate(async urls=>{
    const read=async url=>{
      const img=new Image()
      img.src=url
      await img.decode()
      const c=document.createElement('canvas')
      c.width=img.width
      c.height=img.height
      const g=c.getContext('2d')
      g.drawImage(img,0,0)
      return g.getImageData(0,0,img.width,img.height)
    }
    const [a,b]=await Promise.all(urls.map(read))
    if(a.width!==b.width||a.height!==b.height)throw Error('Restored image size changed')
    let different=0,delta=0
    for(let i=0;i<a.data.length;i+=4){
      let d=0
      for(let j=0;j<4;j++)d=Math.max(d,Math.abs(a.data[i+j]-b.data[i+j]))
      if(d)different++
      delta=Math.max(delta,d)
    }
    return {different,delta,ok:delta<=2&&different<=Math.min(96,a.width*a.height/10000)}
  },urls)
}
async function run([item,width,height]){
  const {id,priority}=item,entry=catalog.cases[id]
  const profile=await scopeFor(item,entry,candidate===item.phase)
  const row=await json('library/cases/'+id+'/case.json')
  const state=row.states.find(s=>s.id===priority)
  const plan=await json('examples/'+id+'/check.json')
  const test=plan.cases.find(t=>t.id===state.test)
  return openPage(browser,width,height,async page=>{
    const url=pathToFileURL(resolve(dir,'sites',id,'preview.html'))
    if(test.query)url.search=new URLSearchParams(test.query).toString()
    await page.goto(url.href)
    await page.evaluate(()=>document.fonts.ready)
    for(const sel of test.see)await step(page,['visible',sel],12000)
    // Hold the pending retry on its first chunk while saving all four shots.
    // Normal replay and completion use the original timers in the matrix.
    const streaming=id==='assistant'&&priority==='retrying'
    if(streaming){
      await page.clock.install({time:new Date('2026-04-01T00:00:00Z')})
      await page.clock.pauseAt(new Date('2026-04-01T00:01:00Z'))
    }
    const ready=()=>streaming?page.clock.runFor(38):settle(page)
    for(const action of test.steps.slice(0,state.step))await step(page,action,12000)
    if(state.assert)await step(page,state.assert,12000)
    await page.mouse.move(0,0)
    await ready()
    const identity=()=>page.evaluate(()=>JSON.stringify([location.hash,scrollX,scrollY,
      [...document.querySelectorAll('*')].indexOf(document.activeElement),document.body.textContent,
      [...document.querySelectorAll('input,select,textarea')].map(e=>[e.value,e.checked,e.disabled]),
      [...document.querySelectorAll('img,.plate,video')].map(e=>[e.getAttribute('src'),getComputedStyle(e).filter,e.getBoundingClientRect()])]))
    const before=await identity()
    assert.equal(await page.locator('[data-page]:visible').getAttribute('data-page'),profile.states[priority])
    const shots={}
    for(const [mode] of Object.entries(labels)){
      const val=colors[mode]
      const result=await page.evaluate(({mode,val})=>val?dwPreview.apply({mode,values:val}):dwPreview.clear(),{mode,val})
      assert.ok(result.ok)
      await ready()
      assert.equal(sha(await identity()),sha(before),id+' '+priority+' '+mode+' content or focus changed')
      const file=id+'-'+width+'-'+mode+'.png'
      const bytes=await page.screenshot({path:dest+'/'+file,animations:'disabled',caret:'hide',fullPage:true})
      // Chromium can move a focused field while it temporarily expands the
      // viewport for a full-page capture. Only undo the capture's own scroll.
      // The assertion above still compares each theme before any adjustment.
      await ready()
      const [,x,y]=JSON.parse(before)
      await page.evaluate(([x,y])=>{
        if(scrollX!==x||scrollY!==y)scrollTo({left:x,top:y,behavior:'instant'})
      },[x,y])
      await ready()
      assert.equal(sha(await identity()),sha(before),id+' '+mode+' capture changed page')
      shots[mode]={file,sha256:sha(bytes),bytes:bytes.length,height:bytes.readUInt32BE(20)}
    }
    assert.notEqual(shots.light.sha256,shots.dark.sha256,id+' unchanged')
    const same=shots.original.sha256===shots.restored.sha256
    const diff=await pixels(page,shots)
    if(!same)console.warn(id,width,'restore pixels',diff)
    return {id,width,title:entry.title,priority,view:profile.states[priority],shots,same,diff}
  })
}
try{
  await mkdir(dest,{recursive:true})
  const rows=await pool(tasks,Number(args.jobs),run)
  const html=comparisons(rows)
  await writeFile(dest+'/index.html',html)
  await writeFile(dest+'/checks.json',JSON.stringify({runtime:catalog.runtime,review:await reviewHash(build),environment:environment(browser),palette:'deep-tide',rows},null,2)+'\n')
  console.log(rows.length*4,'captures,',rows.filter(r=>!r.same).length,'restore differences in',dest)
  if(rows.some(r=>!r.diff.ok))process.exitCode=1
}finally{await browser.close()}
