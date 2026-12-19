import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const tea={
  async normal(t){
    await t.visit('leaves');await task(t,'brew:0:1');await put(t,'ml',180);await t.pick('strength',2);await t.save()
    const d=await data(t);t.equal('winter recipe',d.seconds,[70,60,75])
    await link(t,'steep');await t.see('#time','01:10');await t.see('#name + p','180 ml','9 g')
    for(const [i,taste] of ['花香','梨香','微甜'].entries()){
      await press(t,'round:'+i);await t.see('#guide','93 °C',d.seconds[i]+' 秒');await press(t,'finish')
      await t.fill('#note',taste);await t.click('form .cta')
      if(i<2)await t.visit('steep')
    }
    await press(t,'edit:0:1');await t.fill('#note','蜜梨');await t.click('form .cta')
    await has(t,'tastings','花香','蜜梨','微甜','第 2 泡 · 93 °C · 60 秒')
    await control(t,'tastings','winter lot','T1W','T1S')
  },
  async recover(t){
    await t.visit('leaves');await task(t,'brew:2:0');await put(t,'ml',170);await put(t,'temp',80);await t.repair('超出')
    await t.save();await after(t,'steep','pot','170 ml','90 °C','T3S');await t.click('#play');await t.click('#reset');await t.see('#time','00:40')
  },
  async return(t){
    await t.native();await t.visit('steep');await task(t,'recipe');await t.save()
    await after(t,'journal','tastings','日月潭紅玉');await t.see('#entries','薄荷')
  }
}
const stillwood={
  async normal(t){
    await t.click('#start');await t.click('[data-tone="1"]');await task(t,'fit');await t.review();await t.click(t.field('mat'));await t.commit()
    const d=await data(t)
    t.equal('seat cost',d.chairs.reduce((n,v)=>n+v.unit,0),68280)
    await link(t,'list');await t.see('#subtotal','6 張','68,280');await press(t,'remove:1:3')
    await t.see('#subtotal','5 張','56,900');await has(t,'selection','胡桃木','5 組')
    await control(t,'selection','retained pads','NT$ 900','NT$ 1,080')
  },
  async recover(t){
    await t.visit('size');await task(t,'room');await put(t,'depth',240);await t.see('main','窗側1')
    await t.repair('椅背');await t.save();await link(t,'list');await t.see('#subtotal','4 張','33,600')
  },
  async return(t){
    await t.native();await task(t,'room');await t.save();await link(t,'list')
    await t.see('#subtotal','6 張','67,200');await t.click('#basket button')
    await has(t,'selection','NT$ 0');await t.see('#subtotal','清單還是空的')
  }
}
const clayroom={
  async normal(t){
    await t.native();await task(t,'create');await put(t,'temp',1210);await t.review();await put(t,'mark','海上');await t.commit()
    await after(t,'ticket','kiln','海洋藍 · 小花瓶','海上','1210 °C','09.19 · 3 位')
    await press(t,'delay');await t.select('[data-key=pickup]',2)
    for(let i=0;i<3;i++)await press(t,'next')
    await has(t,'kiln','可領件','09.28','10.05');await t.see('#receipt','3 位','3,600')
    await control(t,'kiln','same enrollment','K-401','K-402')
  },
  async recover(t){
    await t.native();await task(t,'create');await t.pick('body',0);await t.repair('共同溫區');await t.save()
    await after(t,'ticket','kiln','落日橙 · 小花瓶','1040 °C','09.19')
  },
  async return(t){
    await t.native();await task(t,'create');await t.save();await link(t,'ticket');await t.click('#drop')
    await t.see('#receipt','已取消');t.equal('stale pickup',await t.loc(t.op('next')).count(),0)
    await t.visit('studio');await has(t,'studio-tags','海洋藍')
  }
}
export default {'tea-day':tea,stillwood,clayroom}
