import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const brine={
  async normal(t){
    await t.native();await t.visit('lessons');await task(t,'choose');await t.pick('people',2);await t.pick('slot',6);await t.save()
    const d=await data(t);t.equal('class and cost',[d.meet,d.time,d.coach,d.total],['11:40','12:00','小原',4800])
    await after(t,'plan','notice','2 人','1 位',d.place,d.coach,'NT$ 4,800');await t.see('#meet','11:40','北面涼亭')
    await control(t,'notice','surf date','06.08','06.09')
  },
  async recover(t){
    await t.work();await t.pick('people',3);await act(t,'storm');await t.repair('停課');await t.save()
    await after(t,'plan','notice','3 人','10:00');await t.see('#meet','09:40')
  },
  async return(t){
    await t.work();await t.save();await link(t,'plan');await press(t,'cancel:0');await has(t,'notice','尚未保留')
    await t.work();await t.see('main','6 位')
  }
}
const aurora={
  async normal(t){
    await t.native();await task(t,'apply:1');await put(t,'count',126);await t.save()
    const d=await data(t);t.equal('exposure start',[d.iso,d.exposures.length,d.exposures.at(-1).offsetSeconds],[1600,126,1250])
    await after(t,'album','nights','21:20:58','星野');await t.see('#frames','8 s','2 s')
    await control(t,'nights','original shot','#1 · 星野 · ISO 1600 · 8 s','#1 · 星野 · ISO 1600 · 4 s')
  },
  async recover(t){
    await t.work();await t.pick('condition',1);await t.repair('窗口');await t.save()
    const d=await data(t);t.equal('count',d.exposures.length,96);t.equal('within window',d.exposures.at(-1).offsetSeconds+12<=d.windowSeconds,true)
    await again(t);await t.pick('condition',2);await t.repair('沒有可用');await t.save()
    t.equal('no shots',(await data(t)).exposures,[]);await after(t,'album','nights','室內選片','21:22:22')
  },
  async return(t){
    await t.native();await task(t,'apply:2');await t.back();await t.click('#frames button');await t.see('#frames','#1')
    await task(t,'apply:1');await t.value(t.field('expose'),8);await t.save();await t.see('ticket','ISO 1600')
  }
}
const parfum={
  async normal(t){
    await t.visit('notes');await task(t,'pick:1');await t.click(t.field('lock2'));await put(t,'part0',35)
    await t.repair('合計');await t.review();await put(t,'name','森林初夏');await t.commit()
    t.equal('retained base',(await data(t)).blend.map(r=>r.part),[35,40,25])
    await link(t,'gift');await t.click('[data-band="2"]');await t.fill('#message','生日快樂');await t.click('#view');await press(t,'keep')
    await has(t,'labels','森林初夏','生日快樂','30 ml','NT$ 2,280','25%');await t.see('#summary','森林初夏')
    await control(t,'labels','gift version','Nº 1','Nº 2')
  },
  async recover(t){
    await t.work();await t.save();await link(t,'gift');await t.select('#volume','50 ml');await t.fill('#message','祝順心')
    await press(t,'stock');await press(t,'sample');await t.click('#view');await t.see('#words','祝順心');await has(t,'labels','10 ml','NT$ 980')
  },
  async return(t){
    await t.native();await t.work();await t.save();await link(t,'gift');await t.value('#message','送妳一場春天。')
    await t.click('#view');await has(t,'labels','50 ml','NT$ 3,380')
  }
}
const drift={
  async normal(t){
    await t.native();await t.visit('fit');await task(t,'pair');await put(t,'left',251);await t.save()
    const d=await data(t);t.equal('foot and shoe',[d.leftMM,d.rightMM,d.targetMM,d.sizeMM],[251,253,263,265])
    await link(t,'tryon');await t.fill(block('shoes')+' input','鞋頭舒適');await press(t,'swap:0');await t.pick('model',1)
    await t.pick('allowance',15);await t.repair('預留');await t.save();await after(t,'tryon','shoes','FLOAT R1','FLOAT R2','27.0 cm')
    await t.value(block('shoes')+' input','鞋頭舒適');await control(t,'shoes','first pair','26.5 cm','25.5 cm')
  },
  async recover(t){
    await t.work();await put(t,'right',255);await t.repair('預留');await t.repair('缺貨');await t.save()
    await after(t,'tryon','shoes','26.5 cm','寬楦','可試穿')
  },
  async return(t){
    await t.work();await put(t,'right',255);await t.repair('預留');await t.click(t.field('wait'));await t.save()
    await after(t,'tryon','shoes','標準楦','候補');await press(t,'swap:0');await t.value(t.field('size'),265)
  }
}
export default {brine,aurora,parfum,drift}
