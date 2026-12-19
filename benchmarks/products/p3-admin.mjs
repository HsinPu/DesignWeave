import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const claims={
  async normal(t){
    await task(t,'plan');await t.review();await t.pick('sendBack',1);await t.commit()
    await after(t,'archive','ledger','#1241','退回','尚未入帳')
    await task(t,'edit:0');await t.save()
    const r=await data(t)
    t.equal('revision',[r.claim,r.allocations,r.applied,r.revision],[1241,[3200,1640],true,2])
    await t.visit('budget');await has(t,'costs','NT$ 3,200')
    await control(t,'costs','launch allocation','NT$ 1,640','NT$ 3,280')
  },
  async recover(t){
    await t.work();await t.pick('proof',1);await put(t,'exhibit',4200)
    await t.repair('額度');await t.save()
    t.equal('second expense',(await data(t)).claim,1243)
    await t.visit('archive');await t.click('[data-undo="1243"]');await t.wait('#approve')
    await t.visit('budget');await has(t,'costs','NT$ 0')
  },
  async return(t){
    await t.work();await t.save();await again(t);await put(t,'exhibit',3000);await put(t,'launch',1840)
    await t.review();await t.back();await t.visit('budget')
    await has(t,'costs','NT$ 3,200','NT$ 1,640')
  }
}
const dispatch={
  async normal(t){
    await t.click('[data-i="1"]');await task(t,'make');await t.save()
    const run=await data(t)
    t.equal('joint route',[run.boxes,run.stops.map(v=>v[0])],[17,['02','04']])
    await after(t,'runs','sign','D-201','17 箱')
    await press(t,'sign:1');await press(t,'block:3');await task(t,'retry:3')
    await t.pick('truck',1);await t.save()
    t.equal('retry stop',(await data(t)).stops,[['04','中央劇場',5]])
    await t.visit('runs');await has(t,'sign','D-202','31 箱')
    await control(t,'sign','signed cargo','12 箱','17 箱')
  },
  async recover(t){
    await t.work();await act(t,'stop:1');await t.repair('超載');await t.save()
    t.equal('capacity',(await data(t)).boxes,18)
    await t.visit('runs');await press(t,'sign:0');await t.work()
    await t.reject('有效路單')
  },
  async return(t){
    await t.visit('load');await task(t,'make');await t.review();await t.back()
    await t.visit('runs');await has(t,'sign','43 箱','0 箱')
  }
}
const shiftbook={
  async normal(t){
    await t.click('[data-cell="0-0"]');await task(t,'swap');await t.save()
    const r=await data(t)
    t.equal('hours',r.after.map((h,i)=>h-r.before[i]),[-8,0,0,0,0,8])
    t.equal('following week',r.following[5],24)
    await t.visit('home')
    await t.see('[data-cell="0-0"]','休');await t.see('[data-cell="5-0"]','早')
    await t.visit('hours')
    await control(t,'weekly','duty names','蘇青 → 楊禾','蘇青 → 何原')
  },
  async recover(t){
    await t.work();await t.pick('cover',1);await t.repair('時間重疊')
    await t.pick('cover',3);await t.repair('40 小時');await t.save()
    await t.see('ticket','32 / 40 小時','蘇青 → 楊禾')
  },
  async return(t){
    await t.work();await t.review();await t.pick('decline',1);await t.commit()
    const r=await data(t);t.equal('unchanged',r.after,r.before)
    await t.visit('home');await t.see('[data-cell="0-0"]','早')
  }
}
const remit={
  async normal(t){
    await t.click('#invoices [value="2"]');await task(t,'plan');await t.save()
    const r=await data(t)
    t.equal('invoices',[r.payment,r.invoices,r.net],['PAY-230',['INV-230','INV-232'],6800])
    await after(t,'close','accounts','INV-232','PAY-230')
    await control(t,'accounts','paid amount','NT$ 6,800','NT$ 6,790')
  },
  async recover(t){
    await t.work();await act(t,'invoice:5');await t.repair('缺漏')
    await put(t,'fee',0);await t.repair('未平衡');await t.save()
    const r=await data(t);t.equal('cleared amount',[r.gross,r.fee,r.net],[980,10,970])
    await t.visit('close');await press(t,'undo:0');await has(t,'accounts','撤銷 PAY-234','NT$ 23,630')
  },
  async return(t){
    await t.work();await t.review();await t.back()
    await t.visit('matches');await t.see('#links','尚未配對')
    await t.visit('close');await has(t,'accounts','NT$ 23,630')
  }
}
export default {claims,dispatch,shiftbook,remit}
