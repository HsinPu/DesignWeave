import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

async function artwork(t){
  const svg=await t.download(t.cmd('download'))
  const readback=await t.p.evaluate(bytes=>{
    const doc=new DOMParser().parseFromString(bytes,'image/svg+xml')
    return {root:doc.documentElement.localName,words:doc.documentElement.textContent,images:[...doc.querySelectorAll('svg svg')].map(n=>n.getAttribute('aria-label')),title:doc.querySelector('title')?.textContent}
  },svg)
  t.equal('svg parse',readback.root,'svg')
  return readback
}
const moonmail={
  async normal(t){
    await t.native();await task(t,'use');await option(t,'zone',2);await t.repair('還差 8 月幣');await t.review();await put(t,'to','風&海');await t.commit()
    const a=await artwork(t);t.equal('only chosen motifs',a.images,['月兔 · 藍調','月兔 · 藍調'])
    t.equal('amount and address',a.words.includes('21 M')&&a.words.includes('風&海'),true)
    await after(t,'album','posted','月兔 · 藍調','風&海');await press(t,'send:0');await has(t,'posted','已投遞','1 封')
    t.equal('send only once',await t.p.locator(t.op('send:0')).count(),0);await control(t,'posted','mail id','LUNA-01','LUNA-02')
  },
  async recover(t){
    await t.work();await option(t,'zone',0);await t.repair('超出');await t.review();await put(t,'to','  ');await fix(t,'代號');await t.commit()
    await after(t,'album','posted','8 月幣','月兔')
  },
  async return(t){
    await t.native();await task(t,'use');await t.review();await t.back();await t.see('#chosen','月兔 · 藍調')
    await t.visit('album');await has(t,'posted','0 封');await t.see('#book','藍調')
  }
}
const exhibition={
  async normal(t){
    await t.click('.dates label:last-child');await t.click('.ticket:last-child');await t.click('#next');await t.click('#confirm')
    await t.visit('guide');await t.click('#save');await t.click('[data-piece="2"]');await t.click('#save');await t.visit('ticket');await task(t,'tour')
    await option(t,'start',900);await t.repair('與票券不同');await t.save();const r=await data(t)
    t.equal('floor changes',r.visits.map(v=>[v.room,v.enter,v.leave]),[['一樓',840,860],['二樓',868,883]])
    await after(t,'ticket','tour','14:43','學生票','沙洲 → 回聲');await t.see('#pass','4 月 10 日 14:00');await control(t,'tour','floor change time','14:28','14:23')
  },
  async recover(t){
    await t.work();await option(t,'closed',1);await t.repair('暫閉');await option(t,'start',1050);await t.repair('閉館');await t.save()
    const d=await data(t);t.equal('artworks',d.visits.map(v=>v.name),['沙洲','回聲']);t.equal('before closing',d.visits.at(-1).leave,1063)
  },
  async return(t){
    await t.visit('guide');await t.click('#save');await t.visit('ticket');await task(t,'tour');await act(t,'work:2');await t.back()
    await t.see('#saved','沙洲');t.equal('preserve selection',(await t.get('#saved')).includes('回聲'),false)
  }
}
const folio={
  async normal(t){
    await t.visit('edition');await t.select('#art','夜渡');await task(t,'frame');await put(t,'copy',7);await option(t,'paper',1)
    await t.pick('frame',1);await t.repair('寬少 13 cm');await t.save();const a=await artwork(t)
    for(const word of ['夜渡','No. 07 / 20','45 × 30 cm','60 × 45 cm','煙黑'])t.equal('edition '+word,a.title.includes(word),true)
    await link(t,'edition');await press(t,'use:0');await t.fill('#description','海邊讀書室');await t.click('form button')
    await t.see('#draft',a.title,'海邊讀書室');await t.trap('print no','#draft','No. 07 / 20','No. 02 / 20')
  },
  async recover(t){
    await t.work();await option(t,'paper',2);await put(t,'margin',10);await t.repair('寬少 40 cm');await t.value(t.field('paper'),2);await t.save()
    await t.see('ticket','80 × 60 cm','10 cm')
  },
  async return(t){
    await t.visit('edition');await t.select('#art','風過稜線');await t.click('#choose');await t.visit('edition');await task(t,'frame')
    await t.pick('print',2);await t.back();await t.value('#art','風過稜線');await t.visit('brief');await t.see('#reference','風過稜線')
  }
}
const studio={
  async normal(t){
    await t.visit('gallery');await t.click('[data-page="gallery"] [data-pick="1"]');await t.click('#quote');await t.select('#amount',3);await task(t,'build')
    await put(t,'stems',7);await t.repair('庫存不足');await t.save()
    const r=await data(t);t.equal('order quantities',r.shopping.map(v=>v.units),[21,15,12]);t.equal('material and service',[r.service,r.total],[960,3570])
    await after(t,'estimate','botanical','席間的小花園','21 枝','NT$ 3,570');await press(t,'carry:0');await t.see('#quote-note','3 桌','桔梗 × 21')
    await t.trap('quoted fee','#quote-note','3,570','9,600')
  },
  async recover(t){
    await t.work();await put(t,'limit',900);await t.repair('預算');await t.save()
    const r=await data(t);t.equal('approved cost',r.total,975);t.equal('original stem',r.shopping[0].name,'波斯菊')
  },
  async return(t){
    await t.visit('estimate');await t.select('#amount',2);await task(t,'build');await put(t,'tables',5);await t.back()
    await t.value('#amount',2);await t.see('#budget','3,600')
  }
}
const market={
  async normal(t){
    await t.click('#bundle');await t.click('[aria-label="增加線紋杯"]');await task(t,'pack');await put(t,'split1',1);await t.save()
    const r=await data(t);t.equal('exactly one carton',r.packages.map(v=>v.pieces),[[2,0,0],[0,1,0]])
    t.equal('shipping',r.shipping,240);await link(t,'basket');await t.see('#total','2,520');await t.click('#next');await t.see('#review','2 箱')
    await t.click('#next');await press(t,'return:0');await has(t,'gifts','已換 1 / 2','NT$ 2,520');await control(t,'gifts','two cartons','NT$ 240','NT$ 120')
  },
  async recover(t){
    await t.work();await put(t,'n2',2);await put(t,'split2',2);await t.repair('第 2 箱');await t.save()
    const r=await data(t);t.equal('two valid boxes',r.packages.map(v=>v.weight),[1020,1180]);t.equal('pickup',r.shipping,0)
  },
  async return(t){
    await t.click('#bundle');await task(t,'pack');await put(t,'n2',1);await t.repair('格數');await t.repair('件數')
    await t.back();await t.see('#total','NT$ 1,720');await t.see('#units','2 件')
  }
}
export default {moonmail,exhibition,folio,studio,'market-cart':market}
