const area=key=>'dw-section[data-section="'+key+'"] section'
const go=async(t,id)=>{await t.click(t.op('refund:'+id));await t.wait('main')}
async function sale(t){await t.native();await go(t,101)}
const data=async t=>JSON.parse(await t.download(t.cmd('download')))
const filters={
  async normal(t){
    const {click,op,wait,field,see,save,equal,trap,visit,snap}=t
    await click('tbody a')
    await see('#order','T-001')
    await see(area('lines'),'1 本','NT$ 120')
    await click(op('add'));await wait(field('pick0'))
    await click(field('pick1'))
    await snap('allocation',field('pick1'))
    await save()
    const order=await data(t)
    equal('order lines',order.orders.map(x=>[x.line,x.sku,x.qty,x.unitPrice]),[['T-001-1','A6',1,120],['T-003-1','TR',1,360]])
    await visit('stores')
    await see(area('ledger'),'T-003','T-001')
    await click(op('order:T-001'))
    await see('#state','已完成')
    await trap('order SKU',area('lines'),'A6 方格本','旅行筆組')
  },
  async recover(t){
    const {click,cmd,field,work,repair,save,equal,see}=t
    await work();await click(cmd('empty'));await click(field('pick12'))
    await repair('存量不足');await save()
    equal('partial',(await data(t)).orders.map(x=>x.line),['T-025-1'])
    await click(cmd('again'))
    await click(cmd('receive:T-025-2'));await click(cmd('restore-held'))
    await save()
    const retry=await data(t)
    equal('retry',retry.orders.map(x=>x.line),['T-025-2'])
    equal('untouched',retry.remaining,[0,24,29,50])
    await t.visit('stores')
    await see(area('ledger'),'T-025','收貨')
  },
  async return(t){
    await t.work();await t.review();await t.click(t.cmd('edit'))
    await t.visit('stores')
    await t.see(area('ledger'),'目前沒有異動','8 本','24 組')
  }
}
const counter={
  async normal(t){
    await sale(t);await t.save()
    const r=await data(t)
    t.equal('sale',[r.shop,r.invoice,r.gross,r.net],['南門店','101',255,185])
    t.equal('refund',r.refunds,[['原味可頌',1,70]])
    await t.visit('sales');await t.fill('[data-key=query]','101')
    await t.see(area('shift'),'R-1','NT$ 245')
    await t.snap('balance',area('shift'))
    await t.trap('net cash',area('shift'),'NT$ 185','NT$ 255')
  },
  async recover(t){
    await sale(t);await t.save()
    await t.visit('sales');await go(t,101)
    await t.click(t.cmd('qty:0:1'));await t.repair('超過可退數量')
    await t.save()
    t.equal('net after two lines',(await data(t)).net,100)
    await t.visit('sales')
    await t.click(t.op('find:0837'));await t.see(area('shift'),'小南門店','NT$ 440','NT$ 100')
  },
  async return(t){
    await sale(t);await t.review();await t.back()
    await t.see(area('receipt'),'NT$ 255')
    await t.visit('sales')
    await t.see(area('shift'),'已退 0','NT$ 255')
  }
}
const cutline={
  async normal(t){
    await t.native();await t.work()
    await t.fill(t.field('in'),125);await t.fill(t.field('out'),375);await t.save()
    await t.visit('export');await t.snap('delivery',area('range'))
    const r=JSON.parse(await t.download(t.op('json')))
    t.equal('range',[r.fps,r.frames,r.start,r.endExclusive],[25,250,125,375])
    t.equal('caption range',r.clips.filter(c=>c.caption==='向海走').map(c=>[c.from,c.toExclusive,c.outputFrom]),[[42,100,17]])
    t.equal('sum of frames',r.clips.reduce((n,c)=>n+c.length,0),250)
    const srt=await t.download(t.op('srt'))
    t.equal('SRT caption',srt.includes('00:00:00,680 --> 00:00:03,000\r\n向海走'),true)
    await t.trap('frames',area('range'),'250 格','400 格')
  },
  async recover(t){
    await t.work();await t.save();await t.visit('home')
    await t.fill('#end','2.00');await t.click('#edit button.primary')
    await t.see('#total','00:00:14:00')
    await t.work();await t.repair('原出點已超過成片')
    await t.save()
    const r=await data(t)
    t.equal('shorter edition',[r.frames,r.revision],[350,2])
    await t.click(t.cmd('history:0'));t.equal('unaltered edition',(await data(t)).frames,400)
  },
  async return(t){
    await t.work();await t.fill(t.field('in'),150);await t.review();await t.back()
    await t.see('#total','00:00:16:00')
    await t.visit('export');await t.see(area('range'),'選擇輸出區間')
    await t.work();await t.value(t.field('in'),150)
  }
}
const roastery={
  async normal(t){
    await t.visit('beans');await t.click(t.op('select:1'))
    await t.visit('supply');await t.select('#days',7);await t.select('[data-key=pack]',0)
    await t.see('#need','13 包');await t.see(area('pack'),'6,300 g','200 g')
    await t.click('#make');await t.click('#order a');await t.save()
    const r=await data(t)
    t.equal('wholesale',[r.blend,r.brew,r.count,r.remain],['街燈',6300,13,200])
    await t.click(t.cmd('show-sheet'));await t.see('#order','EM-422','整豆','餘 200 g')
    await t.snap('print','#order')
    await t.trap('grams per bag','#order','500 g 裝','1 kg 裝')
  },
  async recover(t){
    await t.work();await t.fill(t.field('cups'),62);await t.select(t.field('business'),7)
    await t.pick('pack',500);await t.pick('days',1);await t.repair('容量')
    await t.review();await t.see('main','8 + 8 包')
    await t.click(t.cmd('edit'));await t.fill(t.field('cups'),50);await t.pick('pack',1000);await t.save()
    const r=await data(t)
    t.equal('repack',[r.businessDays,r.count,r.remain,r.shipments.map(x=>x.bags)],[7,7,700,[4,3]])
  },
  async return(t){
    await t.native();await t.work();await t.pick('blend',2);await t.review()
    await t.back();await t.see('#order','街燈','9 包','備貨草稿')
  }
}
const lenslab={
  async normal(t){
    await t.visit('selector');await t.click(t.op('take:1'))
    await t.see(area('framing'),'480 mm')
    await t.work();await t.review();await t.fill(t.field('amount'),4);await t.commit()
    await t.click(t.cmd('request'));await t.see('#note','L-16','4 組');await t.value('#sku',1)
    await t.see(area('sample'),'12.8 mm','600 mm','420 mm')
    await t.snap('sample',area('sample'))
    await t.trap('horizontal field of view',area('sample'),'480 mm','960 mm')
  },
  async recover(t){
    await t.work();await t.fill(t.field('depth'),25);await t.repair('機構空間不足')
    await t.save();const r=await data(t)
    t.equal('mount',r.model,'L-08')
    t.equal('retained settings',[r.targetMm,r.depthMm,r.sensorMm,r.spanMm],[420,25,12.8,960])
  },
  async return(t){
    await t.native();await t.work();await t.repair('視野不足');await t.review();await t.back()
    await t.value('#count',3);await t.value('#sku',2)
    await t.see(area('sample'),'L-35','3 組')
  }
}
const daypost={
  async normal(t){
    await t.select('[data-key=letter]',1);await t.click('[data-key=delay]');await t.click('#send')
    await t.see('#sent','傳送中')
    await t.click('#again');await t.click(t.op('tick'));await t.click(t.op('tick'))
    await t.see(area('timeline'),'已撤銷','09:05 到期')
    await t.fill('#otp','413862');await t.click('#verify .action')
    await t.see('#error','驗證碼不符')
    await t.fill('#otp','413863');await t.click('#verify .action')
    await t.see('#account','morning@example.test')
    await t.snap('letter',area('letter'))
    await t.trap('requested letter',area('letter')+' h2','校對第 18 期封面','取回借出的畫冊')
  },
  async recover(t){
    await t.click('#send');await t.click(t.op('expire'))
    await t.fill('#otp','413862');await t.click('#verify .action');await t.see('#error','到期')
    await t.click('#again');await t.visit('home');await t.select('#recipient','late@example.test');await t.click('#send')
    await t.fill('#otp','413863');await t.click('#verify .action');await t.see('#error','不符')
    await t.fill('#otp','413864');await t.click('#verify .action');await t.see('#account','late@example.test')
  },
  async return(t){
    await t.native();await t.visit('code')
    t.equal('used request',await t.loc('#verify').isHidden(),true)
    await t.visit('letters');await t.click('#leave');await t.wait('#send');await t.visit('letters')
    await t.see('#account','請先登入')
    t.equal('logged out mailbox',await t.loc('#mailbox').isHidden(),true)
  }
}
export default {filters,counter,cutline,roastery,lenslab,daypost}
