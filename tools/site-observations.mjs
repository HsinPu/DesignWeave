// Use the same screenshot, navigation, workflow and content checks before
// promoting a candidate and when reviewing the complete release.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {json,sha,devices} from '../benchmarks/colors/replay.mjs'
import {reviewHash,reviewPath} from '../benchmarks/colors/site-review.mjs'
import {comparisons} from '../benchmarks/colors/site-comparisons.mjs'

const flowCounts={F2:3,F3:3,F4:4,F5:2,F6:6,regression:6,combined:1}
const hash=/^[0-9a-f]{64}$/
const modes=['original','light','dark','restored']
// A green count alone could hide a missing sample or a repeated viewport.
const early=new Set(['cutline','chroma','claims','foldform','folio','loopmill','stillwood','paper-isle',
  'tea-day','parade','sprout','lenslab','strataworks','counter','remit','polyglot','clayroom',
  'tavola','exhibition','market-cart','inbox','diffdesk','file-desk'])
const expectedCrops={
  cutline:['monitor','strip0','strip1','strip2','strip3','selected'],
  chroma:['still0','still1','still2','still3','wipe-original','wipe-graded'],
  foldform:['peach','lime','lilac'],folio:['print0','print1','print2'],
  loopmill:['sample0','sample1','sample2'],stillwood:['paper-chair','wood0','wood1','wood2'],
  'paper-isle':['cover'],parade:['postcard'],sprout:['front','plant','plant1','plant2','plant3','bag0','bag1','bag2'],strataworks:['project'],
  counter:['bread'],clayroom:['glaze'],tavola:['meal'],'file-desk':['file'],
  renderbay:['project'],pedal:['ride'],'wild-coast':['trail'],brine:['wave'],
  subtext:['caption'],lumos:['lights','blackout'],takebook:['storyboard'],
  aurora:['exposure-8','exposure-2'],parfum:['perfume'],orbital:['headphones'],
  'night-wave':['cover','second-cover'],moonmail:['stamp']
}
const exported={subtext:'glass.vtt',mixroom:'midnight-120.wav',moonmail:'moonmail-11.svg'}

async function checkImage(folder,group,item,width){
  assert.match(item.file,/^[a-z0-9-]+\.png$/)
  const png=await readFile(folder(group)+'/'+item.file)
  assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a')
  assert.equal(png.readUInt32BE(16),width,item.file)
  assert.equal(sha(png),group==='screens'?item.sha256:item.hash,item.file)
  if(group==='screens')assert.equal(png.length,item.bytes)
  return png.readUInt32BE(20)
}

async function checkScreens(scope,screen,folder){
  assert.equal(screen.palette,'deep-tide')
  const expected=new Set([...scope.keys()].flatMap(id=>devices.map(([w])=>id+'-'+w)))
  const index=await readFile(folder('screens')+'/index.html','utf8')
  let different=0
  assert.ok(index===comparisons(screen.rows),'Comparison index differs from capture list')
  for(const {id,width,priority,view,shots,same,diff} of screen.rows){
    const name=id+'-'+width
    assert.ok(expected.delete(name),'Unexpected capture '+name)
    const item=scope.get(id)
    assert.equal(priority,item.priority)
    assert.equal(view,item.states[priority])
    assert.deepEqual(Object.keys(shots),modes)
    let height
    for(const mode of modes){
      const shot=shots[mode]
      assert.equal(shot.file,name+'-'+mode+'.png')
      assert.ok(index.includes('src="'+shot.file+'"'))
      const h=await checkImage(folder,'screens',shot,width)
      assert.equal(h,shot.height)
      height??=h
      assert.equal(height,h)
    }
    assert.ok(height>=devices.find(([w])=>w===width)[1])
    assert.notEqual(shots.light.sha256,shots.dark.sha256)
    assert.equal(same,shots.original.sha256===shots.restored.sha256)
    if(!same)different++
    assert.ok(Number.isInteger(diff.different)&&Number.isInteger(diff.delta))
    assert.ok(diff.ok===true&&diff.different>=0&&diff.different<=Math.min(96,width*height/10000)&&diff.delta>=0&&diff.delta<=2)
    assert.equal(same,diff.different===0)
    assert.equal(same,diff.delta===0)
  }
  assert.equal(expected.size,0,'Missing captures')
  return different
}

async function checkNavigation(scope,navigation){
  const pending=new Set(scope.keys())
  let menus=0
  for(const {id,hasMenu,history,print} of navigation.rows){
    assert.ok(pending.delete(id))
    const file=await readFile('examples/'+id+'/index.html','utf8')
    assert.equal(hasMenu,file.includes('data-menu'),id)
    if(hasMenu)menus++
    assert.ok(history!=='home'&&scope.get(id).routes.includes(history))
    assert.match(print,hash)
  }
  assert.equal(pending.size,0,'Missing navigation checks')
  return menus
}

async function checkContent(scope,content,folder){
  const expectedPairs=new Set([...scope.values()].filter(row=>early.has(row.id)||['F5','F6'].includes(row.phase))
    .flatMap(({id})=>devices.map(([width])=>id+'-'+width)))
  const pairs=new Set()
  let crops=0,files=0
  for(const {id,w,art,files:outputs} of content.rows){
    assert.ok(scope.has(id)&&devices.some(([width])=>w===width))
    const key=id+'-'+w
    assert.ok(!pairs.has(key))
    pairs.add(key)
    assert.deepEqual(Object.keys(art),expectedCrops[id]||[],key)
    for(const [slug,shots] of Object.entries(art)){
      assert.deepEqual(Object.keys(shots),modes)
      for(const mode of modes){
        const item=shots[mode]
        assert.equal(item.file,key+'-'+slug+'-'+mode+'.png')
        assert.deepEqual(item.clip,shots.original.clip)
        assert.ok(item.clip.width>=10&&item.clip.height>=10,'Empty crop')
        assert.equal(item.hash,shots.original.hash)
        assert.equal(await checkImage(folder,'content',item,item.clip.width),item.clip.height)
      }
      crops++
    }
    if(Object.hasOwn(exported,id)){
      assert.deepEqual(Object.keys(outputs),['source',...modes])
      assert.equal(outputs.source.file,exported[id])
      assert.ok(Number.isInteger(outputs.source.bytes)&&outputs.source.bytes>0)
      assert.match(outputs.source.hash,hash)
      for(const mode of modes)assert.deepEqual(outputs[mode],outputs.source)
      files++
    }else assert.deepEqual(outputs,{})
  }
  assert.deepEqual(pairs,expectedPairs)
  return {crops,files,scenarios:pairs.size}
}

export async function verifyObservations({build,sites,environment,candidate}){
  const review=await reviewHash(build)
  const folder=kind=>reviewPath(build.runtime,kind,{candidate})
  const scope=new Map(sites.map(site=>[site.id,site]))
  assert.ok(scope.size&&scope.size===sites.length)
  if(candidate)assert.ok(sites.every(site=>site.phase===candidate))
  async function readGroup(group){
    const file=group==='screens'?'checks.json':(candidate||'all')+'.json'
    const data=await json(folder(group)+'/'+file)
    assert.equal(data.runtime,build.runtime)
    assert.equal(data.review,review,group+' tests changed')
    if(group!=='flows')assert.deepEqual(data.environment,environment)
    return data
  }
  const flows=await readGroup('flows')
  assert.equal(flows.palette,'deep-tide')
  assert.equal(flows.mode,'dark')
  const count=candidate?flowCounts[candidate]:Object.values(flowCounts).reduce((a,b)=>a+b,0)
  assert.equal(flows.names.length,count)
  assert.equal(new Set(flows.names).size,count)
  const screen=await readGroup('screens')
  const different=await checkScreens(scope,screen,folder)
  const menus=await checkNavigation(scope,await readGroup('navigation'))
  const content=await checkContent(scope,await readGroup('content'),folder)
  return {rows:screen.rows,stats:{captures:screen.rows.length*4,different,menus,flows:count,...content}}
}
