import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const kite={
  async normal(t){
    await t.visit('program');await task(t,'design:1');await t.pick('paint',1);await put(t,'qty',3);await t.save()
    const svg=await t.download(t.cmd('download'));t.equal('paper swatch',svg.includes('#ff6245'),true)
    await after(t,'schedule','packages','1 包','3 包','13:00','14:15 · 主草地');await press(t,'map:0');await t.see('#location','野餐島');await has(t,'venue','珊瑚薄荷')
    await control(t,'venue','take three','3 包','4 包')
  },
  async recover(t){
    await t.work();await put(t,'qty',5);await put(t,'bows',7);await t.click(t.field('rain'));await t.repair('不足');await t.save()
    await after(t,'schedule','packages','15:00','7 結','手作棚','雨備');await press(t,'map:0');await t.see('#location','手作棚')
  },
  async return(t){
    await t.native();await t.work();await t.save();await link(t,'schedule');await press(t,'update:0');await put(t,'qty',1);await t.save()
    await after(t,'schedule','packages','1 包');await press(t,'remove:1');await t.visit('program');await has(t,'design','天空的臉 · 2 包')
  }
}
const parade={
  async normal(t){
    await t.visit('spots');await t.click('[data-story="1"]');await t.click('#mark');await t.visit('book');await task(t,'card')
    await t.pick('visit',2);await act(t,'walk');await option(t,'stamp',2);await t.review();await put(t,'hello','一起看海');await t.commit()
    const r=await data(t);t.equal('earned order',r.earned,['夏日冰菓室','橘色燈塔']);t.equal('postmark',r.postmark,'橘色燈塔')
    await after(t,'book','mail','一起看海','夏日冰菓室 → 橘色燈塔');await t.see('#badge','2／3');await control(t,'mail','earned stamp','橘色燈塔','坡上書房')
  },
  async recover(t){
    await t.work();await act(t,'walk');await option(t,'rest',2);await t.repair('休息');await act(t,'walk');await t.save()
    const r=await data(t);t.equal('itinerary',r.route,['坡上書房','夏日冰菓室']);t.equal('earned',r.earned,r.route)
  },
  async return(t){
    await t.native();await task(t,'card');await t.pick('visit',0);await t.save();await link(t,'book');await t.see('#badge','3／3')
    await has(t,'mail','坡上書房 → 夏日冰菓室 → 橘色燈塔')
  }
}
const soundcheck={
  async normal(t){
    await t.native();await task(t,'follow');await t.review();await t.pick('buffer',2);await t.commit()
    const r=await data(t);t.equal('other stage pass',r.shows.map(v=>[v.artist,v.stage,v.time]),[['Low Tide','B','18:40 — 19:15'],['合成樹','B','20:00 — 20:40']])
    await after(t,'playlist','special','18:10','2 組','45 分');await t.see('#order','Low Tide','合成樹')
    await control(t,'special','doors open','18:10','18:40')
  },
  async recover(t){
    await t.work();await t.click(t.field('delay'));await t.repair('還差 15 分');await t.save()
    const r=await data(t);t.equal('cancel clashing band',r.shows.map(v=>v.artist),['深夜游泳社','五分糖'])
    await after(t,'playlist','special','19:30','20:05')
  },
  async return(t){
    await t.native();await task(t,'follow');await t.pick('show1',true);await t.back();await t.see('#order','Low Tide','合成樹')
  }
}
const sprout={
  async normal(t){
    await t.native();await t.visit('pouch');await task(t,'match:2');await t.review();await t.pick('pick',1);await t.commit()
    const d=await data(t);t.equal('correct batch',d.batch,'B–03 / 0418-PM');await link(t,'slip');await press(t,'collect:0')
    await t.fill(block('garden')+' input','2027-04-27');await t.visit('pouch');await t.see('#balance','已選 1 包');await t.visit('slip')
    await has(t,'garden','已記下 2027-04-27','剩 0 份','金盞花');await control(t,'garden','sprout batch',d.batch,'B–02 / 0418-PM')
  },
  async recover(t){
    await t.work();await act(t,'reserved');await t.repair('額滿');await t.save()
    await after(t,'slip','garden','金盞花','向陽露臺','35 cm');await press(t,'collect:0');await has(t,'garden','已領取')
  },
  async return(t){
    await t.work();await t.save();await link(t,'slip');await press(t,'collect:0');await press(t,'record:0')
    await again(t);await t.reject('已領');await t.back();await has(t,'garden','剩 0 份')
  }
}
export default {kite,parade,soundcheck,sprout}
