import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const reserve=async t=>{
  await t.visit('reserve');await t.select('#guests',4);await t.click('#slots input:enabled');await t.click('#review');await t.click('#finish')
  await t.see('#details','4 位','12:00')
}
const tavola={
  async normal(t){
    await reserve(t);await task(t,'meal');await t.click(t.field('noFish'));await t.repair('不符飲食偏好');await t.save()
    const d=await data(t)
    t.equal('reservation',d.table,'4 月 16 日（五） · 12:00 · 4 位 · 大桌')
    t.equal('shared portions',d.menu.map(r=>r.portions),[2,2,2,2]);t.equal('sum',d.cost,2440)
    await after(t,'ticket','group','12:00','爐烤時蔬','無魚')
    await control(t,'group','four guests','NT$ 2,440','NT$ 1,220')
  },
  async recover(t){
    await reserve(t);await task(t,'meal');await t.click(t.field('sold'));await t.repair('售罄');await t.save()
    const d=await data(t)
    t.equal('only sold pasta replaced',d.menu.map(v=>v.name),['牛番茄與布拉塔','羅勒野菇燉飯','檸檬奶油鮮魚','大桌提拉米蘇'])
    await after(t,'ticket','group','羅勒野菇燉飯','12:00','4 位')
  },
  async return(t){
    await t.work();await t.pick('guests',4);await t.review();await t.pick('table',1);await fix(t,'容納不下')
    await t.commit();await link(t,'reserve');await t.value('#guests',4);await t.click('#review');await t.click('#finish')
    await has(t,'group','12:00','2,800');await t.click('#cancel');await has(t,'group','還沒有可連結')
  }
}
const wild={
  async normal(t){
    await t.visit('rail');await t.click('[data-trail=rail]');await t.visit('gear');await t.click('#kit label:first-child')
    await press(t,'edit:1');await put(t,'pace',25);await t.pick('stop',2);await t.review();await t.pick('kit',1);await t.commit()
    const d=await data(t)
    t.equal('there and back',d.stops.map(r=>r.place),['林場','木橋','舊站','木橋','林場'])
    t.equal('distance',d.distance,4.2);t.equal('packed',d.equipment,['水壺'])
    t.equal('rest included',d.minutes,Math.ceil(.8*25+7)+Math.ceil(1.3*25+4)+Math.ceil(1.3*25)+Math.ceil(.8*25)+25)
    await after(t,'plan','back','水壺','舊站');await control(t,'back','return distance','4.2 km','2.1 km')
  },
  async recover(t){
    await t.visit('bluff');await task(t,'turn');await put(t,'pace',28);await t.click(t.field('closed'));await t.repair('封閉')
    await t.save();const d=await data(t)
    t.equal('short route',[d.distance,d.pace],[4.8,28]);t.equal('no closed section',d.stops.map(x=>x.place),['漁港','草坡','漁港'])
  },
  async return(t){
    await t.native();await task(t,'edit:0');await t.see('main','水壺');await t.pick('stop',1);await t.back()
    await t.see('#packed','1 / 7');await t.visit('plan');await t.see('#totals','6.8 km')
  }
}
export default {tavola,'wild-coast':wild}
