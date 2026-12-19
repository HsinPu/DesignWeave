import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const dealroom={
  async normal(t){
    await t.visit('forecast');await press(t,'lead:1');await t.see('#client','一月花藝')
    await t.fill('[data-key=follow]','週五核對發票');await press(t,'note')
    await task(t,'edit');await put(t,'chance1',65);await option(t,'month1',14);await t.pick('day1',26)
    await t.repair('另一季');await t.save();const d=await data(t)
    t.equal('only February deal',d.deals.map(v=>[v.idx,v.day,v.month,v.chance,v.follow,v.projected]),[[1,26,14,65,'週五核對發票',15600]])
    await after(t,'forecast','outlook','2027 Q1','一月花藝')
    await t.trap('weighted quarter','#estimate','NT$ 15,600','NT$ 12,000')
  },
  async recover(t){
    await t.visit('forecast');await press(t,'lead:0');await task(t,'edit')
    await option(t,'month0',13);await t.repair('另一季');await t.save();await link(t,'forecast')
    await t.see('#estimate','12,000');await press(t,'lead:0');await t.select('[data-key=reason]',2);await press(t,'close')
    await t.visit('forecast');await t.see('#estimate','NT$ 0')
    await t.visit('detail');await press(t,'undo');await has(t,'next-call','時程無法配合','撤回失單')
    await t.visit('forecast');await t.see('#estimate','12,000')
  },
  async return(t){
    await t.native();await press(t,'lead:1');await task(t,'edit')
    await t.see('main','一月花藝','19,200');await t.save();await link(t,'forecast')
    await press(t,'lead:1');await press(t,'close');await t.visit('forecast')
    await press(t,'record:0');const d=await data(t)
    t.equal('snapshot unaffected by loss',d.deals.find(v=>v.name==='一月花藝').projected,19200)
  }
}
const ics=async t=>{
  const raw=await t.download(t.cmd('download'))
  const list=raw.split('BEGIN:VEVENT\r\n').slice(1).map(v=>Object.fromEntries(v.split('END:VEVENT')[0].trim().split('\r\n').map(x=>[x.slice(0,x.indexOf(':')),x.slice(x.indexOf(':')+1)])))
  t.equal('one UID per meeting',new Set(list.map(v=>v.UID)).size,list.length)
  return list
}
const slotty={
  async normal(t){
    await t.visit('agenda');await task(t,'series');await t.see('main','倫敦忙碌')
    await t.repair('倫敦忙碌');await t.save()
    const original=await ics(t)
    t.equal('weekly instants',original.map(e=>e.DTSTART),['20270317T080000Z','20270324T080000Z','20270331T103000Z','20270407T080000Z'])
    await link(t,'agenda');await press(t,'edit:1');await t.pick('when1',35);await t.save()
    const revised=await ics(t)
    t.equal('kept meeting IDs',revised.map(e=>e.UID),original.map(e=>e.UID))
    t.equal('changed March 24 only',revised.map(e=>e.SEQUENCE),['0','1','0','0'])
    t.equal('new UTC',revised[1].DTSTART,'20270324T093000Z')
    await after(t,'agenda','invites','09:30 – 10:30','11:30 – 12:30','09:00 – 10:00')
    await t.select('[data-key=recipient]',1);await has(t,'invites','18:30 – 19:30','19:30 – 20:30')
    await t.select('[data-key=recipient]',0);await control(t,'invites','organizer time','17:30 – 18:30','18:30 – 19:30')
  },
  async recover(t){
    await t.visit('times');await t.click('[data-day="18"]');await t.click('[data-hour="15"]');await t.click('#prepare')
    await t.select('#topic','產品訪談');await task(t,'go');await t.repair('忙碌');await t.save()
    const [e]=await ics(t);t.equal('selected date',e.DTSTART,'20261218T080000Z')
    await after(t,'agenda','invites','產品訪談','2026-12-18');await t.visit('times')
    t.equal('agenda occupies host',await t.loc('[data-hour="16"]').isDisabled(),true)
  },
  async return(t){
    await t.work();await t.save();const [a]=await ics(t);await link(t,'agenda')
    await press(t,'edit:1');await t.pick('at',35);await t.back()
    await has(t,'invites','08:00 – 09:00');await press(t,'record:0')
    const [b]=await ics(t);t.equal('original invitation',b,a)
  }
}
export default {dealroom,slotty}
