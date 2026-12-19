import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const forma={
  async normal(t){
    await t.native();await t.wait(block('convert'));await task(t,'start');await t.click(t.field('lock0'));await put(t,'area2',70);await t.repair('超出')
    await t.save();const d=await data(t)
    t.equal('retained source',[d.sourcePing,d.reference,d.unit],[48,'library','m²'])
    t.equal('locked zone',d.rooms['共讀空間'],45)
    t.equal('sum',Object.values(d.rooms).reduce((a,b)=>a+b,0)+d.remaining+d.passage,158)
    await after(t,'summary','area-program','共讀空間','樹下閱覽室');await t.trap('original size','#scope','48 坪','158 坪')
  },
  async recover(t){
    await t.work();await put(t,'total',60)
    for(const i of [0,1,2,3])await t.click(t.field('lock'+i))
    await t.reject('鎖定區域');await t.click(t.field('lock0'));await t.click(t.field('lock1'))
    await t.repair('超出');await t.save()
    const d=await data(t);t.equal('locked',d.locked,['餐廚','服務區']);t.equal('remaining',d.remaining,0)
  },
  async return(t){
    await t.visit('roastery');await t.click('[data-brief="2"]');await t.fill('#area','31.5')
    await t.fill('#request','保留窯爐空間');await task(t,'start');await put(t,'total',150);await t.repair('委託坪數')
    await t.back();await t.value('#area','31.5');await t.value('#request','保留窯爐空間')
  }
}
async function bookmark(t){
  await t.visit('ferry');await t.click('[data-save=ferry]');await t.click('[data-page=ferry] .next');await t.visit('shelf')
  await t.see('#bookmarks','第 2 頁')
}
const paper={
  async normal(t){
    await bookmark(t);await task(t,'read');await t.pick('meet',1);await t.save()
    const d=await data(t)
    const pages=d.pages.flatMap(r=>Array.from({length:r.last-r.first+1},(_,i)=>i+r.first))
    t.equal('every remaining page',pages,Array.from({length:167},(_,i)=>i+2))
    await after(t,'events','club','末班船的郵差','2–25 頁');await press(t,'choose');await t.click('#event button')
    await t.see('#booking','4 月 10 日','海風與貓');await control(t,'club','final pages','146–168 頁','145–168 頁')
  },
  async recover(t){
    await bookmark(t);await task(t,'read');await put(t,'pace',16);await t.pick('meet',1)
    await t.repair('共讀日期');await t.save();const d=await data(t)
    t.equal('day 1',d.pages[0],{day:1,book:'ferry',first:2,last:17})
    await after(t,'events','club','4/24','旅行的顏色')
  },
  async return(t){
    await bookmark(t);await t.p.reload();await t.see('#bookmarks','第 2 頁')
    await t.p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('storage disabled')}}))
    await t.p.reload();await t.see('#persistence','未提供儲存空間')
    await bookmark(t);await task(t,'read');await t.save();await after(t,'shelf','calendar','海風與貓')
  }
}
export default {forma,'paper-isle':paper}
