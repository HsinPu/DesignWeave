import {test} from 'node:test'
import assert from 'node:assert/strict'
import {roles,states,modes,scale,measure,strictJSON,hex,lab,lch,tone,contrast,distance,
  validatePalette,generate,requirePairs,engineVersion} from '../skills/designweave/scripts/color-core.mjs'

function fixture(){
  const item={schemaVersion:1,version:'1.0.0',engineVersion,id:'carbon-2',series:'neutral',
    name:'墨',aliases:['Charcoal'],tags:['版面'],seed:'#141414',
    source:{origin:'original',author:'DesignWeave',license:'MIT',purpose:'測試',original:'#141414'},
    review:{status:'review',date:'2026-12-14',evidence:'測試資料',release:'1.12.0'},modes:{}}
  for(const mode of modes){
    const light=mode==='light', fg=light?'#141414':'#EEEEEE',bg=light?'#FFFFFF':'#111111'
    const v=Object.fromEntries(roles.map(k=>[k,fg]))
    for(const k of roles)if(k.startsWith('surface.')||k.endsWith('.bg')||
      ['action.on-fill','action.disabled','focus.inner'].includes(k))v[k]=bg
    const greys=Array.from({length:6},(_,i)=>'#'+(light?['70','60','50','40','30','20']:['90','A0','B0','C0','D0','E0'])[i].repeat(3))
    v['action.hover']=greys[4]
    v['action.pressed']=greys[5]
    for(let i=0;i<6;i++){
      v['chart.cat.'+(i+1)]=greys[i]
      if(i<5){
        v['chart.seq.'+(i+1)]=greys[i]
        v['chart.div.'+(i+1)]=greys[Math.abs(i-2)]
      }
    }
    const refs=Object.fromEntries(roles.map((k,i)=>[k,'r'+i]))
    item.modes[mode]={base:Object.fromEntries(roles.map(k=>[refs[k],v[k]])),roles:refs}
  }
  return item
}
test('sRGB and OKLab fixed reference vectors, thresholds and quantisation',()=>{
  assert.equal(hex('#abc'),'#AABBCC')
  for(const x of ['#EEEEEEEE','#RGBA','#zz9','#0','#fff ','#fff\n','fff',undefined,0])assert.throws(()=>hex(x))
  assert.equal(contrast('#000','#fff'),21)
  assert.equal(contrast('#abc','#AABBCC'),1)
  assert.ok(contrast('#777','#fff')<4.5&&contrast('#767676','#fff')>4.5)
  assert.ok(Math.abs(contrast('#777','#fff')-4.478089453577214)<1e-12)
  assert.ok(Math.abs(distance('#f00','#00f')-.53709)<.0001)
  const red=lab('#F00')
  ;[.62795536,.22486306,.12584630].forEach((v,i)=>assert.ok(Math.abs(red[i]-v)<1e-7))
  assert.deepEqual(lch('#888').slice(1),[0,0])
  for(const x of ['#000','#FFF','#F00','#0F0','#00F','#0ff','#D8A986','#11274E','#808080'])assert.equal(tone(...lch(x)),hex(x))
  assert.equal(tone(.5,1,120),tone(.5,1,-240))
  assert.ok(lch(tone(.5,1,120))[1]<.25)
  for(const bad of [NaN,Infinity,-.01,1.01])assert.throws(()=>tone(bad,.1,300))
  assert.ok(scale('#777').every(x=>/^#(..)\1\1$/.test(x)))
})
test('strict input rejects duplicates, unsafe property names and malformed references',()=>{
  for(const raw of ['{"a":1,"\\u0061":2}','[{"b":{"a":1,"a":3}}]','{"__proto__":2}','{bad}', '['.repeat(25)+']'.repeat(25)])assert.throws(()=>strictJSON(raw))
  assert.deepEqual(strictJSON('[{"k":"{\\\"k\\\":1}"},{"k":3}]'),[{k:'{"k":1}'},{k:3}])
  const item=fixture(),values=validatePalette(item)
  assert.equal(roles.length,49)
  assert.equal(new Set(roles).size,49)
  assert.equal(states.length,5)
  requirePairs(values)
  for(const mutate of [
    x=>delete x.modes.dark.roles['text.muted'],x=>x.modes.light.roles.bad='r1',
    x=>x.modes.dark.roles['text.body']='light.r1',x=>x.modes.dark.base.r0='r1',
    x=>x.modes.light.roles['text.body']='text.body',x=>x.modes.dark.base.r0='#aa0000',
    x=>x.modes.dark.base.r0='url(x)',x=>x.review.date='2026-02-29',x=>x.seed='#abc',
    x=>x.id='../site',x=>x.id='x--y',x=>x.version='01.0.0',x=>x.tags=['ABC','abc'],
    x=>x.source.origin='unknown',x=>x.name='a\u202eb',x=>x.engineVersion='2.0.0',x=>x.extra=true
  ]){
    const bad=structuredClone(item)
    mutate(bad)
    assert.throws(()=>validatePalette(bad))
  }
})
test('component pairs, categorical uniqueness and directions fail independently',()=>{
  const {light}=validatePalette(fixture())
  const bad={...light,'action.hover':light['action.fill'],'chart.cat.2':light['chart.cat.1'],
    'chart.seq.1':'#000000','chart.div.3':'#000000','status.offline.fg':'#777777','border.control':'#EEEEEE'}
  const r=measure(bad)
  assert.deepEqual(r.issues,['chart.seq','chart.div','chart.cat','action.states'])
  assert.ok(r.pairs.some(k=>!k.pass&&k.fg==='status.offline.fg'))
  assert.ok(r.pairs.some(k=>!k.pass&&k.fg==='border.control'&&k.min===3))
})
test('brand generation is deterministic, immutable, and never unlocks a conflict',()=>{
  const base=validatePalette(fixture()),before=JSON.stringify(base)
  for(const seed of ['#fff','#000','#F0F','#777','#1C5144','#FFFF00']){
    const result=generate(seed,base)
    assert.equal(result.status,'draft',JSON.stringify(result.conflicts))
    assert.equal(result.seed,hex(seed))
    requirePairs(result.values)
    assert.equal(JSON.stringify(result),JSON.stringify(generate(seed,base)))
  }
  assert.equal(generate('#1C5144',base).values.light['action.fill'],'#1C5144')
  const yellow=generate('#F5DE69',base,{dark:{'action.fill':'#F5DE69'}})
  assert.equal(yellow.values.dark['action.fill'],'#F5DE69')
  assert.equal(yellow.status,'draft')
  const conflict=generate('#F5DE69',base,{dark:{'action.fill':'#F5DE69','action.on-fill':'#fff'}})
  assert.equal(conflict.status,'conflict')
  assert.equal(conflict.values.dark['action.on-fill'],'#FFFFFF')
  assert.ok(conflict.conflicts.some(p=>p.bg==='action.fill'&&p.actual<1.36&&!p.adjustable.length))
  assert.throws(()=>generate('#fff',base,{light:{bad:'#fff'}}))
  assert.throws(()=>generate('#fff',base,{night:{}}))
  assert.equal(JSON.stringify(base),before)
})
