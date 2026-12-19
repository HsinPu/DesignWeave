import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const strataworks={
  async normal(t){
    await t.visit('projects');await t.click('#choose button:nth-child(2)')
    await t.select('[data-key=phase]',1);await t.fill('[data-key=ask]','月台如何配合轉乘動線？');await task(t,'visit')
    await put(t,'people',11);await t.save();const d=await data(t)
    t.equal('open zones',d.route,['北站前廳','連通廊']);t.equal('stage',d.phase,'已有設計圖')
    await after(t,'brief','brief','南城轉運站','月台如何配合轉乘動線？','11 人')
    await control(t,'brief','same project','北站前廳 → 連通廊','市集廣場 → 戶外梯')
  },
  async recover(t){
    await t.work();await put(t,'people',13);await act(t,'area:1');await t.repair('封閉')
    await t.review();await t.click(t.field('blocked'));await fix(t,'上午臨時封閉');await t.commit()
    await after(t,'brief','brief','13 人','14:00','市集廣場 → 二樓展廳')
  },
  async return(t){
    await t.work();await t.save();await link(t,'brief');await t.select('#project','水岸景觀')
    await has(t,'brief','尚無訪客單');await t.select('#project','公共建築')
    await press(t,'record:0');await t.see('ticket','石岸文化中心','初步規劃')
  }
}
const loopmill={
  async normal(t){
    await t.visit('process');await task(t,'try:1');await put(t,'ratio',60);await put(t,'area',14)
    await t.pick('lot',1);await t.click(t.field('compared'));await t.save();const d=await data(t)
    t.equal('recovered kg',d.recycled,33.6);t.equal('total kg',d.base+d.recycled,56);t.equal('remaining',d.remaining,61.4)
    await after(t,'kit','batches','杏桃汽泡','60%','33.6 kg')
    await control(t,'batches','confirmed batch','LM-2B','LM-2A')
  },
  async recover(t){
    await t.work();await put(t,'area',22);await t.reject('不足');await t.pick('lot',1);await t.reject('批次色差')
    await t.click(t.field('compared'));await t.save();await after(t,'kit','batches','LM-1B','22 m²')
  },
  async return(t){
    await t.native();await t.work();await t.see('main','藍調積木');await t.save()
    await link(t,'kit');await has(t,'batches','LM-3A');await t.click('#tray [data-add="2"]')
    await has(t,'batches','從完工案例挑材料');await t.see('#tray','樣盒是空的')
  }
}
const arcspan={
  async normal(t){
    await t.visit('study');await t.click('#parts button:nth-child(2)');await task(t,'edit:1')
    await put(t,'position',81);await put(t,'memo','橋面吊索間距');await t.pick('variant',0);await t.value(t.field('position'),42)
    await t.pick('variant',1);await t.value(t.field('position'),81);await t.save()
    const svg=await t.download(t.cmd('download'))
    t.equal('annotated SVG',['橋面吊索間距','81 m','39 m'].every(x=>svg.includes(x)),true)
    await after(t,'walk','drawing','B · 近岸觀察');await t.click('#make');await t.see('#note','橋面上的節奏')
    await control(t,'guide','booked drawing','81 + 39 m','42 + 78 m')
  },
  async recover(t){
    await t.work();await put(t,'position',71);await t.reject('通航帶')
    await t.loc(t.field('position')).press('ArrowRight');await t.value(t.field('position'),72)
    await t.save();await after(t,'walk','drawing','72 + 48 m','上游')
  },
  async return(t){
    await t.work();await put(t,'memo','<備註> & 兩岸');await t.save()
    t.equal('SVG text escaped',(await t.download(t.cmd('download'))).includes('&lt;備註&gt; &amp; 兩岸'),true)
    await link(t,'walk');await t.select('#size',3);await t.see('#status','名額不足')
    await t.click('#slots [data-i="1"]');await t.click('#make');await has(t,'guide','<備註> & 兩岸')
  }
}
export default {strataworks,loopmill,arcspan}
