import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {digest} from './protocol.mjs'
const jump=async({p,hit},f)=>{await p.fill('#jump',String(f));await hit('go')}
const range=($,id)=>$('.track [data-id="'+id+'"]').getAttribute('data-range')
const spans=($,track)=>$('.track[data-track="'+track+'"] .clip').evaluateAll(c=>c.map(el=>[el.dataset.id,el.dataset.range]))
async function split(t){
  await jump(t,150)
  await t.hit('split','V1-02')
}
async function invalid({p,hit}){
  await p.fill('#begin','205')
  await p.fill('#end','200')
  await hit('commit-caption','S-12')
}
async function changed(t,db){
  await t.p.fill('#volume-A2',String(db))
  await t.hit('gain','A2')
}
export const cases={
  'cut-01':{
    fault:['const from=(c,f)=>c.offset+f-c.start','const from=(c,f)=>c.offset+f-c.start+1'],
    async run(t,check){
      const {p,$,hit}=t
      await p.selectOption('#medium','M-09')
      await p.selectOption('#medium','M-08')
      await p.fill('#inside','300')
      await p.fill('#outside','988')
      await hit('place-clip')
      assert.match(await $('[role=alert]').innerText(),/範圍/)
      await p.fill('#outside','400')
      await p.selectOption('#placement','A1')
      await hit('place-clip')
      assert.match(await $('[role=alert]').innerText(),/鎖定/)
      await p.selectOption('#placement','V1')
      await hit('place-clip')
      await $('body[data-view=timeline]').waitFor()
      await jump(t,125)
      check(await $('#monitor-id').innerText()==='M-08 · 來源 325 幀')
      assert.equal(await range($,'V1-N161'),'100:200:300')
      const a1=await spans($,'A1')
      assert.equal(a1.length,14)
      assert.equal(await $('.track .clip').count(),160)
      const raw=async()=>digest(await $('#program').evaluate(e=>e.toDataURL()))
      const before=await raw()
      const selected=await $('#focus').innerText()
      await hit('theme')
      assert.equal(await raw(),before)
      assert.equal(await $('#focus').innerText(),selected)
      assert.equal(await $('#jump').inputValue(),'125')
      await hit('theme')
      await hit('play')
      await p.waitForFunction(()=>Number(document.querySelector('#jump').value)>127)
      await hit('play')
      assert.notEqual(await raw(),before)
      assert.deepEqual(await spans($,'A1'),a1)
      assert.equal(await $('#focus').innerText(),selected)
      await jump(t,125)
      assert.equal(await raw(),before)
    }
  },
  'cut-02':{
    fault:['{...c,end:f},right','{...c,end:f-1},right'],
    async run(t,check){
      const {hit,$,p}=t
      const original=await spans($,'V1'),locked=await spans($,'A1')
      await split(t)
      const after=await spans($,'V1')
      check(after[1][1]==='100:150:300'&&after[2][1]==='150:200:350')
      assert.equal(after.length,15)
      assert.deepEqual(after[3],original[2])
      assert.deepEqual(await spans($,'A1'),locked)
      await hit('undo')
      assert.deepEqual(await spans($,'V1'),original)
      await hit('redo')
      assert.deepEqual(await spans($,'V1'),after)
      await p.selectOption('#track','A1')
      assert.equal(await $('[data-do=split]').count(),0)
      assert.deepEqual(await spans($,'A1'),locked)
    }
  },
  'cut-03':{
    fault:['t>(next?.start??duration)','t>duration'],
    async run({p,$,hit,route},check){
      const set=async n=>{await p.fill('#trim',String(n));await hit('trim-end','V1-02')}
      await set(198)
      assert.equal(await $('#cut-range').innerText(),'[100, 198)')
      assert.equal(await $('#source-range').innerText(),'[300, 398)')
      await p.uncheck('#snap')
      await set(199)
      await set(201)
      check(await $('#cut-range').innerText()==='[100, 199)'&&await $('[role=alert]').count()===1)
      assert.equal(await $('#source-range').innerText(),'[300, 399)')
      await hit('undo')
      assert.equal(await $('#cut-range').innerText(),'[100, 198)')
      await route('timeline')
      assert.equal(await range($,'V1-03'),'200:300:58')
      assert.equal(await range($,'A1-02'),'100:200:55')
    }
  },
  'cut-04':{
    fault:["ms(c.start)+' --> '+ms(c.end)","ms(c.start)+' --> '+ms(c.end+1)"],
    async run(t,check){
      const {p,$,hit,route}=t
      await p.fill('#begin','150')
      await p.fill('#end','200')
      await p.fill('#words','列車出發')
      await p.press('#words','Enter')
      await p.keyboard.insertText('沿著海岸線')
      await p.press('#words','ArrowLeft')
      assert.equal(await $('#jump').inputValue(),'150')
      await hit('commit-caption','S-12')
      assert.equal(await $('#spoken').textContent(),'列車出發\n沿著海岸線')
      const [file]=await Promise.all([p.waitForEvent('download'),hit('srt')])
      const blocks=(await readFile(await file.path(),'utf8')).trim().split('\n\n')
      const [id,times,...lines]=blocks[11].split('\n')
      check(times==='00:00:06,000 --> 00:00:08,000')
      assert.deepEqual([id,lines,blocks.length],['12',['列車出發','沿著海岸線'],48])
      await invalid(t)
      await t.mark('invalid-interval')
      assert.equal(await $('#begin').inputValue(),'205')
      assert.ok(await $('[data-do=srt]').isDisabled())
      assert.equal(await $('[role=alert]').count(),1)
      await route('timeline')
      assert.equal(await $('[data-do=split]').count(),0)
      assert.equal(await range($,'V1-02'),'100:200:300')
    }
  },
  'cut-05':{
    fault:['JSON.stringify(job.data,null,2)','JSON.stringify(snapshot(s),null,2)'],
    async run(t,check){
      const {p,$,hit,route}=t
      let count=0
      p.on('download',()=>count++)
      await changed(t,-12)
      await hit('queue')
      await hit('queue')
      await changed(t,-5)
      await route('output')
      await hit('cancel-job','J-01')
      await hit('export','J-02')
      assert.equal(count,0)
      assert.match(await $('[data-job=J-02]').innerText(),/失敗/)
      const [file]=await Promise.all([p.waitForEvent('download'),hit('export','J-02')])
      const data=JSON.parse(await readFile(await file.path(),'utf8'))
      check(data.mix.A2.db===-12&&data.revision===2)
      assert.deepEqual(data.tracks,['V1','V2','A1','A2','V3','V4','A3','A4','V5','V6','A5','A6'])
      assert.equal(data.mix.A1.db,-8)
      assert.equal(data.clips.length,160)
      assert.equal(data.captions.length,48)
      assert.equal(data.fps,25)
      assert.equal(count,1)
      assert.equal(await $('[data-do=export]').count(),0)
      assert.match(await $('[data-job=J-01]').innerText(),/已取消/)
    }
  }
}

export const stills={
  active:['cut-02',split],
  error:['cut-04',invalid]
}
