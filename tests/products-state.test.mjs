import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'

const source=await readFile('library/products/journal.js','utf8')
const {createJournal,clipWindow,matchLines}=runInNewContext(source+'\n;({createJournal,clipWindow,matchLines})',{structuredClone})
const open=()=>createJournal({site:'filters',scenario:'day',initial:{stock:{A:2,B:5}},
  allow:(_,r)=>r.role==='staff'&&r.action==='ship',
  reduce(state,r){
    const {sku,qty}=r.payload
    if(!Object.hasOwn(state.stock,sku)||!Number.isSafeInteger(qty)||qty<1)return {error:'invalid'}
    state.stock[sku]-=qty
    return state.stock[sku]<0?{error:'short'}:{result:{sku,qty,remaining:state.stock[sku]}}
  }})
test('P1 | review, cancel, repeat, stale data, role change and reset are separate transitions',()=>{
  const j=open()
  const draft=(qty,unit='A')=>j.begin('staff','ship','T-001',{qty,sku:unit})
  const a=draft(2),b=draft(2,'B'),c=draft(1)
  assert.equal(j.cancel(c),true)
  assert.equal(j.commit(c,'staff').error,'cancelled')
  assert.equal(j.commit(a,'guest').error,'role')
  assert.equal(j.commit({...a,target:'T-002'},'staff').error,'changed')
  assert.equal(j.commit({...a,scenario:'night'},'staff').error,'scope')
  assert.equal(j.commit(draft(3),'staff').error,'short')
  assert.deepEqual(j.snapshot().data.stock,{A:2,B:5})
  const first=j.commit(a,'staff')
  assert.ok(first.ok&&!first.repeated)
  assert.equal(j.commit(b,'staff').error,'stale')
  assert.equal(j.commit({...a,payload:b.payload},'staff').error,'conflict')
  assert.equal(j.commit(a,'staff').repeated,true)
  assert.equal(j.commit(a,'other').error,'role')
  first.receipt.result.remaining=88
  j.history()[0].result.remaining=77
  j.snapshot().data.stock.A=66
  assert.equal(j.history().length,1)
  assert.equal(j.commit(a,'staff').receipt.result.remaining,0)
  assert.deepEqual(j.snapshot().data.stock,{A:0,B:5})
  j.reset()
  assert.equal(j.commit(a,'staff').error,'scope')
  assert.equal(j.history().length,0)
  assert.deepEqual(j.snapshot().data.stock,{A:2,B:5})
})
test('P1 | same total with wrong item, duplicates, missing units and quantities are rejected',()=>{
  const order=[{id:'T-001',line:1,sku:'A6',qty:1,unit:'本',amount:120},{id:'T-003',line:1,sku:'B',qty:3,unit:'包',amount:360}]
  const same=rows=>matchLines(order,rows,['id','line'],['sku','qty','unit','amount'])
  assert.ok(same(order.toReversed()))
  for(const change of [{sku:'海鹽'},{unit:'箱'},{qty:2},{amount:121},{line:null},{id:'T-005'}])
    assert.equal(same([{...order[0],...change},order[1]]),false)
  assert.equal(same([order[0],order[0]]),false)
  assert.equal(same(order.slice(1)),false)
})
test('P1 | source frames and output offsets stay distinct at a half-open cut',()=>{
  const clips=['a','b','c','d'].map(id=>({id,frames:100,start:10}))
  const cut=structuredClone(clipWindow(clips,125,375))
  assert.deepEqual(cut,[{id:'b',start:35,offset:0,frames:75},{id:'c',start:10,offset:75,frames:100},{id:'d',start:10,offset:175,frames:75}])
  assert.equal(clipWindow(clips,0,400).reduce((n,c)=>n+c.frames,0),400)
  assert.equal(clipWindow(clips,100,200).length,1)
  for(const args of [[1,1],[50,40],[0,401],[.2,10],[-1,300]])assert.throws(()=>clipWindow(clips,...args))
  const sound={name:'coast.json',items:cut}
  const wrong=structuredClone(sound)
  wrong.items[1].start++
  assert.ok(!matchLines(sound.items,wrong.items,['id','offset'],['start','frames']))
})
