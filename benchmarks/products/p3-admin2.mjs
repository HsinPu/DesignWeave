import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const balances=(t,key='BP-142')=>t.p.locator(block('delivery')+' tbody tr').filter({hasText:key}).locator('td').allTextContents()
const stockroom={
  async normal(t){
    await t.visit('orders');await task(t,'pick:2');await t.save()
    const r=await data(t)
    t.equal('on road',[r.sku,r.before,r.after],['LT-213',[5,18,0,0],[5,15,3,0]])
    await link(t,'receive');await press(t,'short:0')
    t.equal('short delivery',(await balances(t,'LT-213')).map(Number),[7,15,0,1,23])
    await press(t,'find:0');t.equal('recovered',(await balances(t,'LT-213')).map(Number),[8,15,0,0,23])
    await control(t,'delivery','warehouse receipt','已收 3 件','已收 6 件')
  },
  async recover(t){
    await t.work();await put(t,'units',20);await t.repair('跌破');await t.save()
    t.equal('safety',(await data(t)).after,[8,9,14,0])
    await t.visit('receive');await press(t,'short:0');await has(t,'delivery','待查 1 件')
    await press(t,'find:0')
    t.equal('idempotent',await t.loc(t.op('find:0')).count(),0)
    t.equal('receipt',(await balances(t)).map(Number),[22,9,0,0,31])
  },
  async return(t){
    await t.visit('orders');await task(t,'pick:2');await t.review();await t.back()
    await t.visit('home');await t.see('#total','91')
    await t.visit('receive');t.equal('left stock',(await balances(t)).map(Number),[8,23,0,0,31])
  }
}
const ics=async t=>{
  const file=await t.download(t.cmd('download'))
  return [...file.matchAll(/UID:(.+)\r\nSEQUENCE:(\d+)[\s\S]*?DTSTART:(\d+T\d+Z)/g)].map(m=>m.slice(1))
}
const daymark={
  async normal(t){
    await t.work();await t.save();const prev=await ics(t)
    t.equal('week count',prev.length,4)
    await t.visit('published');await task(t,'change:DM-20261221')
    await act(t,'slot:1:14');await t.save()
    const now=await ics(t)
    t.equal('stable UID',now.map(v=>v[0]),prev.map(v=>v[0]))
    t.equal('exception revisions',now.map(v=>+v[1]),[1,2,1,1])
    t.equal('local Taipei hour',now[1][2],'20261221T060000Z')
    await after(t,'published','recurring','造型二組','14:00')
    await control(t,'recurring','exception version','DM-20261221 · v2','DM-20261221 · v1')
  },
  async recover(t){
    await t.work();await t.review();await act(t,'race');await fix(t,'12/28');await t.commit()
    const rows=await ics(t)
    t.equal('third date',rows[2][2],'20261228T090000Z')
    t.equal('unaffected week',rows[3][2],'20270104T080000Z')
  },
  async return(t){
    await t.work();await t.review();await put(t,'title','未發布新系列')
    await t.visit('published');await has(t,'recurring','0 場','尚無已確認')
    t.equal('no draft',(await t.get('#bookings')).includes('未發布新系列'),false)
  }
}
const gatehouse={
  async normal(t){
    await t.visit('preview');await t.select('#person',3)
    await press(t,'lease:1:1');await put(t,'hours',1);await t.save()
    await after(t,'preview','files','活動照片 · 編輯','專題封面 · 檢視')
    await press(t,'edit:1:1');await has(t,'files','可以編輯')
    await press(t,'hour')
    t.equal('expired action',await t.loc(t.op('edit:1:1')).count(),0)
    await control(t,'files','preserve original','活動照片 · 檢視','活動照片 · 編輯')
  },
  async recover(t){
    await t.visit('members');t.equal('last administrator',await t.loc('#members select').isDisabled(),true)
    await t.work();await put(t,'hours',10);await t.repair('超過 8 小時');await t.save()
    await t.visit('preview');await press(t,'revoke:G-91')
    for(let i=0;i<8;i++)await press(t,'hour')
    await t.visit('audit');await has(t,'leaseLog','提前撤銷')
    t.equal('no second close',(await t.get(block('leaseLog'))).includes('已到期'),false)
  },
  async return(t){
    await t.work();await t.review();await t.back();await t.visit('preview');await t.select('#person',3)
    await has(t,'files','專題封面 · 檢視','活動照片 · 檢視')
    t.equal('uncommitted',await t.loc(t.op('edit:1:0')).count(),0)
  }
}
const pulsegrid={
  async normal(t){
    await t.click('#alerts a:first-child');await task(t,'plan')
    await put(t,'start',16);await t.save();const r=await data(t)
    t.equal('incident',r.source,'PG-104')
    t.equal('notification scope',r.muted.map(e=>e.slice(0,2)),[[2,16],[3,17]])
    t.equal('end reading',r.readings[4][0],'18:00')
    await link(t,'log');await t.fill('[data-key="0"]','依閘道曲線追查後續逾時。')
    await press(t,'recordNote:0');await has(t,'postmortem','依閘道曲線','保留','PG-104')
    await control(t,'postmortem','incident reference','PG-104','PG-103')
  },
  async recover(t){
    await t.work();await put(t,'start',19);await t.repair('流量尖峰')
    await t.click(t.field('related'));await t.save()
    const r=await data(t)
    t.equal('unselected',r.muted,[])
    t.equal('window length',r.readings.length,11)
    await t.visit('home');await t.click('#alerts a:first-child');await t.see('#context','714 ms')
  },
  async return(t){
    await t.work();await t.review();await t.back()
    await t.see('#counter','2 件告警')
    await t.visit('log');await has(t,'postmortem','尚無已確認')
  }
}
export default {stockroom,daymark,gatehouse,pulsegrid}
