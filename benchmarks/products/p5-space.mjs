import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const aerfield={
  async normal(t){
    await t.visit('hill');await t.click('[data-source=hill]');await t.fill('#usage',310000000);await t.fill('#target',35)
    await task(t,'model:1');await put(t,'units',10);await t.save();const d=await data(t)
    t.equal('facility',d.facility,'青丘陸域風場');t.equal('capacity',d.capacity,40)
    t.equal('annual',d.months.reduce((n,m)=>n+m.generation,0),108620000)
    t.equal('demand',d.months.reduce((n,m)=>n+m.demand,0),108500000)
    t.equal('no cross-month credit',d.shortfall,d.months.reduce((n,m)=>n+Math.max(0,m.demand-m.generation),0))
    t.equal('seasonal shortage',d.shortfall>0,true)
    await after(t,'plan','monthly','青丘陸域風場','108,620,000 kWh')
    await control(t,'monthly','power units','40 MW','40 GWh')
  },
  async recover(t){
    await t.visit('sun');await task(t,'model');await put(t,'units',18);await t.repair('併網上限')
    await t.save();const d=await data(t)
    t.equal('solar output',d.capacity,24);t.equal('annual kWh',d.generation,37840000)
    await after(t,'plan','monthly','南野光電站','24 MW')
  },
  async return(t){
    await t.native();await task(t,'model:1');await put(t,'units',4);await t.back()
    await t.value('#usage',250000);await t.value('#mix','blend')
    await t.visit('plan');await t.see('#energy','60,000 度')
  }
}
const hushform={
  async normal(t){
    await t.visit('solo');await t.click('[data-page=solo] [data-add]');await t.visit('compare')
    await task(t,'arrange:1');await put(t,'n',2);await t.pick('turn',1);await t.review();await t.click(t.field('service'));await t.commit()
    const d=await data(t)
    t.equal('single fee',d.total,d.lines.reduce((n,v)=>n+v.qty*v.price,6000))
    t.equal('rotated widths',d.layout.margin,330);await after(t,'quote','fit','Duo · 2 座','旋轉 90°')
    await t.see('#due','370,000');await control(t,'fit','one installation fee','NT$ 6,000','NT$ 12,000')
  },
  async recover(t){
    await t.visit('compare');await task(t,'arrange:1');await put(t,'n',2);await put(t,'door',150)
    await t.repair('搬運通道');await t.save()
    await after(t,'quote','fit','旋轉 90°','Duo · 2 座')
    await t.select('[data-count="1"]',3);await has(t,'fit','數量待核對')
  },
  async return(t){
    await t.work();await t.save();await link(t,'quote');await t.click('#move')
    await t.click('[data-remove="1"]');await t.see('#badge','0');await has(t,'fit','從規格表','NT$ 0')
  }
}
export default {aerfield,hushform}
