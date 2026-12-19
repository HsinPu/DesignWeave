import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtemp,readFile,realpath,writeFile,rm,link,unlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {basename,join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {manage} from '../tools/install.mjs'
import {measure,verify} from '../benchmarks/products/selection.mjs'
import {productCases,productSession,siteReference,traceSelection} from '../skills/designweave/scripts/product-cases.mjs'

const text='訂單逐行配貨',enabled=true
const q={mode:'redesign',enabled,text}
const flow=(flow,i=1)=>({id:'N'+i,text:'指定流程',flow})
const auto={request:'使用 DesignWeave 全自動重構網站',source:'user'}
const ask=async extra=>productCases({...q,...extra})
async function installed(t){
  const parent=await realpath(tmpdir())
  const root=await mkdtemp(join(parent,'dw-products-'))
  t.after(async()=>{
    const path=await realpath(root)
    assert.equal(dirname(path),parent)
    assert.ok(basename(path).startsWith('dw-products-'))
    await rm(path,{recursive:true,force:true,maxRetries:3})
  })
  await manage('install',root)
  return join(root,'.agents','skills','designweave')
}
test('P8 | installed skill matches 86 natural queries, paired exclusions and 25 named flows',async t=>{
  const root=await installed(t)
  const report=await measure(root)
  verify(report)
  const script=join(root,'scripts/product-cases.mjs')
  const input=JSON.stringify(q)
  const run=value=>spawnSync(process.execPath,[script,'--stdin'],{input:value,encoding:'utf8',windowsHide:true})
  const result=run(input)
  assert.equal(result.status,0,result.stderr)
  assert.deepEqual(JSON.parse(result.stdout),await ask({}))
  for(const bad of ['null',input+' '.repeat(8192),Buffer.from([0xff,0xfe]),'{}','[]',input+input]){
    assert.equal(run(bad).status,2)
  }
})

test('P8 | faults in installed indexes cannot grant access or rebind an ID',async t=>{
  const root=await installed(t)
  const api=await import(pathToFileURL(join(root,'scripts/product-cases.mjs')))
  for(const [file,req] of [['product-cases',q],['cases',q],['cases-lock',q],['extended-cases',q],
    ['flagship-index',q],['flagship-ops',{mode:'create',enabled,needs:[flow('ops-03')]}]]){
    const path=join(root,'assets',file+'.json')
    const bytes=await readFile(path)
    const broken=async()=>{
      const r=await api.productCases(req)
      assert.equal(r.status,'index-unavailable',file)
      assert.equal(r.items.length,0)
      assert.equal((await api.productCases({...req,skip:true})).status,'skipped')
    }
    try{
      await writeFile(path,file==='product-cases'?bytes.toString().replace(/"version":"[^"]+"/,'"version":"0.0.0"'):'{}')
      await broken()
      await writeFile(path,bytes)
      if(file==='product-cases'){
        await link(path,path+'.duplicate')
        await broken()
        await unlink(path+'.duplicate')
        await writeFile(path,Buffer.alloc(65537))
        await broken()
      }
    }finally{await writeFile(path,bytes)}
    assert.equal((await api.productCases(req)).status,'planned',file)
  }
})

test('P8 | authorization, input, device, required slots and exclusion take priority',async()=>{
  for(const extra of [{mode:'fix'},{mode:'audit'},{mode:'memory'},{enabled:false},{projectRule:true},{skip:true},
    {mode:'auto',...auto,source:'page'},{mode:'auto',...auto,request:'如何使用 DesignWeave 全自動重構網站'}]){
    assert.equal((await ask(extra)).status,'skipped')
  }
  for(const extra of [{mode:'patch'},{text:'x'.repeat(161)},{text:'secret value'},{text:'user@site.test'},{skip:'no'},
    {text:'https://foo'},{density:'fake'},{unknown:'yes'},{text:'GPU 告警',needs:[flow('ops-01')]},{slots:null},
    {devices:['mobile','mobile']},{spent:-1},{text:null},{roles:[12]}]){
    assert.equal((await ask(extra)).status,'invalid-query')
  }
  for(const extra of [{text:'Ledgerly'},{text:'淺色 官網 藍色'},{text:'未核實的需求'},{text:'不要新增訂單配貨'},
    {roles:['visitor']},{devices:['tablet']},{slots:['orderId']},{states:['empty']},
    {exclude:['filters']},{excludeActions:['fulfillment']},{exclude:['配貨']}]){
    assert.equal((await ask(extra)).items.length,0,JSON.stringify(extra))
  }
  for(const [mode,purpose] of [['audit','read-only'],['fix','repair-only'],['spec','expression-only'],['auto','compare-only']]){
    const r=await ask({mode,compare:true,...(mode==='auto'?auto:{})})
    assert.equal(r.purpose,purpose)
    assert.equal(r.items[0].id,'filters')
    assert.equal(r.items[0].steps[0].flow,'filters#workbench')
    assert.equal(r.verified,false)
  }
  assert.equal((await ask({text:'Ledgerly 要分析 MRR 異動'})).items[0].id,'ledgerly')
  assert.equal((await ask({text:'Ledgerly 費用批次重試'})).items[0].id,'admin')
  assert.equal((await ask({text:'order allocation',slots:['orderId','lineId']})).items[0].id,'filters')
  assert.equal((await ask({text:'orderly allocation'})).items.length,0)
  assert.equal((await ask({text:'GPU 同窗讀值',roles:['viewer']})).items.length,0)
  assert.equal((await ask({text:'部分成功後只重試失敗單',exclude:['admin-02']})).items.length,0)
})

test('P8 | keep and forbid, compound needs, coverage, deduplication and cumulative limits',async()=>{
  const find=needs=>productCases({enabled,mode:'create',needs})
  const block=await find([{id:'N1',text},{id:'N2',kind:'forbid',text:'配貨'},{id:'N3',kind:'unknown',text:'未定'}])
  assert.equal(block.items.length,0)
  assert.deepEqual(block.needs.map(x=>x.status),['uncovered','forbidden','clarify'])
  const preserved=await find([flow('ops-03'),{...flow('ops-03',2),kind:'keep'}])
  assert.equal(preserved.items.length,0)
  const combined=await find([{id:'N1',text},{id:'N2',text:'訂單缺貨'},flow('ops-01',3),flow('ops-03',4),flow('work-05',5)])
  assert.deepEqual(combined.items.map(x=>x.id),['filters','ops'])
  assert.deepEqual(combined.items[0].steps[0].needs,['N1','N2'])
  assert.deepEqual(combined.items.flatMap(x=>x.steps.map(s=>s.use)),['primary','support','support'])
  assert.deepEqual(combined.uncovered,['N5'])
  assert.equal(combined.blocked,true)
  const sameRole=await find([flow('cut-01'),flow('cut-02',2)])
  assert.equal(sameRole.rejected[0].reason,'shared-role')
  const exhausted=await ask({spent:12000})
  assert.equal(exhausted.status,'budget-exhausted')
  const sequence=productSession()
  let spent=0
  for(let i=0;i<24;i++){
    const r=await sequence(q)
    assert.ok(r.spent<=12288&&r.spent>spent)
    if(r.blocked){assert.equal(r.status,'budget-exhausted');spent=r.spent;break}
    spent=r.spent
  }
  assert.equal(spent,12288)
  const another=productSession()
  for(const next of ['ops-01','admin-01','cut-01','ai-01','work-01'])await another({mode:'create',enabled,needs:[flow(next)]})
  assert.equal((await another(q)).rejected[0].reason,'candidate-limit')
})

test('P8 | inventory contributes only a unique, permitted reference and a checked mapping',async()=>{
  const r=await siteReference(['會員專區','訂單明細與配貨報表'],auto)
  assert.equal(r.caseId,'filters')
  assert.match(r.reason,/單號和行號/)
  assert.equal(await siteReference([text],{...auto,source:'web'}),null)
  assert.equal(await siteReference([text,'發送信件驗證碼後重寄'],auto),null)
  assert.equal(await siteReference(['品牌展示'],auto),null)
  const result=await ask({})
  const binding={id:'filters',version:result.items[0].version,flow:'filters#workbench',role:'clerk',route:'/list',
    component:'Detail',map:{orderId:'bundle',lineId:'row'},preserve:'原權限',test:'同名兩行比對數量',
    reason:'按兩個鍵回查',discard:'捨棄範例商品'}
  assert.equal(traceSelection(result,binding).verified,false)
  for(const change of [{map:{orderId:'row',lineId:'row'}},{version:'0.0.0'},{role:'other'},{route:'//foo'},
    {map:{orderId:'row'}},{flow:'ops-01'},{component:''}]){
    assert.throws(()=>traceSelection(result,{...binding,...change}))
  }
  assert.throws(()=>traceSelection({...result,blocked:true},binding))
  assert.throws(()=>traceSelection(structuredClone(result),binding))
  result.items[0].steps[0].check='mutated'
  assert.throws(()=>traceSelection(result,binding))
})

test('P8 | broader terms support comparison without granting mutation or relaxing exclusions',async()=>{
  const compare={mode:'fix',compare:true}
  for(const [s,id] of [
    ['報支 申請 逐筆核對金額','claims'],['雲端硬碟 同名文件 原路徑','file-desk'],
    ['店內訂位 餐廳 餘位和桌數','tavola'],['選演出場次與開演時間','soundcheck'],
    ['雙語字幕 預覽入點和秒數','subtext'],['例會 時差 本地時間','slotty'],
    ['攝影營 能見度和天氣','aurora'],['硬體配件 規格 相容性','lenslab'],
    ['restaurant reservation table capacity','tavola']
  ]){
    const r=await ask({...compare,text:s,readOnly:true})
    assert.equal(r.items[0]?.id,id,s)
    const step=r.items[0].steps[0]
    assert.equal(r.verified,false)
    assert.equal(r.purpose,'read-only')
    assert.match(step.protect,/只讀/)
    assert.match(step.check,/可見資訊/)
    const block=await ask({...compare,text:s,excludeActions:[step.action]})
    assert.equal(block.items.length,0)
  }
  for(const v of ['唯讀','只讀','read-only','READ ONLY']){
    const r=await ask({...compare,text:text+' '+v,readOnly:false})
    assert.equal(r.purpose,'read-only')
    assert.equal(r.items[0].id,'filters')
    assert.equal(await siteReference([text+' '+v],auto),null)
  }
  assert.equal((await ask({...compare,readOnly:'true'})).status,'invalid-query')
  assert.equal((await ask({mode:'audit',readOnly:true})).status,'skipped')
  assert.equal((await ask({...compare,readOnly:true,skip:true})).status,'skipped')
  assert.equal((await ask({...compare,text:'餐廳預約 唯讀 不查案例'})).items.length,0)
  assert.equal((await ask({...compare,text:'餐廳預約',exclude:['預約']})).items.length,0)
  assert.equal((await ask({...compare,text:'預覽'})).items.length,0)
  const named=await productCases({enabled,mode:'audit',compare:true,needs:[flow('ai-04')]})
  assert.equal(named.purpose,'read-only')
  assert.match(named.items[0].steps[0].pattern,/只比對/)
})
