import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const portlane={
  async normal(t){
    await t.select('#from','基隆');await t.select('#to','釜山');await t.click('#search button');await t.click('#sailings .go')
    await task(t,'pack');await put(t,'qty',115);await t.repair('單櫃上限');await t.save();const d=await data(t)
    t.equal('preserved route',d.voyage,{id:'PL-2201',day:3,eta:8,from:'基隆',to:'釜山'})
    t.equal('packed',d.loads,[{pieces:58,m3:26.1,kg:6380},{pieces:57,m3:25.65,kg:6270}])
    await after(t,'track','shipments','PL2001','PL-2201','57 件');await press(t,'arrive')
    await t.see('#progress','5 月 8 日','5 月 9 日');await control(t,'shipments','net mass','6380 kg','6270 kg')
  },
  async recover(t){
    await t.work();await t.save();await again(t);await t.click(t.field('missed'));await t.repair('錯過截關')
    await t.save();const d=await data(t)
    t.equal('shipping change',[d.prior.eta,d.voyage.eta],[8,13]);t.equal('load kept',d.loads[0].pieces,52)
    await link(t,'track');await t.see('#progress','原預計 5 月 8 日','預計 5 月 13 日')
    await press(t,'track:PL2001');await t.see('#progress','PL-1101','預計 5 月 8 日')
  },
  async return(t){
    await t.visit('schedule');await t.click('#sailings .sailing:nth-child(2) a');await t.click('#fav')
    await task(t,'pack');await put(t,'qty',61);await t.back()
    await t.see('#vessel','PL-1102');await t.see('#total','1');await t.visit('track');await has(t,'shipments','查詢船期')
  }
}
const margin={
  async normal(t){
    await t.visit('work');await t.click('[data-industry=mill]');await t.click('#cases a:visible')
    await t.click('[data-page=mill] .more');await t.select('#size',12);await task(t,'plan')
    await t.pick('pause',10);await t.pick('budget',90);await t.save();const d=await data(t)
    t.equal('working + break',d.minutes,70);t.equal('traceable',d.evidence.every(r=>r.caseId==='mill'&&r.evidence.includes('紙樣')),true)
    await after(t,'brief','evidence','北巷織造','休息','試寫修改卡');await t.see('#booking','6 月 15 日')
    await control(t,'evidence','time including break','14:55 — 15:10','14:45 — 15:00')
  },
  async recover(t){
    await t.work();await t.pick('pause',10);await t.pick('budget',45);await t.repair('超過場次時間')
    await t.save();const d=await data(t)
    t.equal('included all rounds',d.agenda.length,4);t.equal('on time',d.minutes,45);await after(t,'brief','evidence','14:45','休息')
  },
  async return(t){
    await t.visit('hotel');await t.click('[data-page=hotel] .more');await task(t,'plan');await t.save();await link(t,'brief')
    await t.see('#result','服務試作');await t.click('#clear');await t.see('#result','目前沒有預約')
    await press(t,'record:0');await t.see('ticket','木下旅店')
  }
}
export default {portlane,margin}
