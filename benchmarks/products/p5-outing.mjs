import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const pedal={
  async normal(t){
    await t.visit('routes');await t.click('[data-route="2"]');await t.click('#plan');await t.click('[data-speed="24"]');await t.select('#rest',30)
    await task(t,'split');await t.pick('team',2);await t.save();const d=await data(t)
    t.equal('elevations',d.elevation,[6,60,94,45,235,189,320,85,6])
    t.equal('stations',d.stages.map(v=>v.km),[18,36,54,72])
    t.equal('riding and breaks',d.stages.at(-1).time,d.depart+d.rest+d.stages.reduce((n,v)=>n+v.minutes,0))
    await after(t,'ride','stops','茶亭','稜線');await t.see('#brief','210 分鐘')
    await control(t,'stops','return time','10:30','10:00')
  },
  async recover(t){
    await t.work();await t.pick('team',1);await t.click(t.field('closure'));await t.repair('封閉')
    await t.save();const d=await data(t)
    t.equal('preserve group',[d.team,d.depart,d.stages.at(-1).km],['慢騎組',420,24]);await after(t,'ride','stops','北橋','河堤')
  },
  async return(t){
    await t.native();await t.visit('pace');await task(t,'split');await t.pick('route',0);await t.back()
    await t.see('#eta','10:30');await t.visit('ride');await t.see('#course','山線環道');await t.see('#packed','1 / 3')
  }
}
const sonata={
  async normal(t){
    await t.click('#read');await t.click('details:nth-child(2) summary');await t.click('#pick')
    await t.click('#seat-A4');await t.click('#seat-A5');await has(t,'angles','弓弦細節');await task(t,'pair')
    await t.review();await t.pick('ticket',1);await t.commit();const d=await data(t)
    t.equal('pair',[d.night,d.seats,d.amount],[0,['A4','A5'],1920])
    await after(t,'pass','bookings','A4 · A5','雙人套票');await t.trap('ticket total','#ticket','1,920','2,400')
  },
  async recover(t){
    await t.work();await t.review();await act(t,'taken');await fix(t,'被選走');await t.commit()
    await after(t,'seats','angles','兩人連席')
    for(const id of ['A4','A5','A6'])t.equal('occupied '+id,await t.loc('#seat-'+id).isDisabled(),true)
    await t.select('#event','10.17　15:00');t.equal('other performance',await t.loc('#seat-A5').isEnabled(),true)
  },
  async return(t){
    await t.work();await t.save();await link(t,'pass');await press(t,'release:0');await has(t,'bookings','沒有雙人預選')
    await t.visit('seats');t.equal('released pair',await t.loc('#seat-A4').isEnabled()&&await t.loc('#seat-A5').isEnabled(),true)
  }
}
export default {pedal,sonata}
