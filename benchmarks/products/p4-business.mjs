import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const ledgerly={
  async normal(t){
    await t.visit('report');await t.select('#tier',0);await t.click('#table [data-i="0"]')
    await has(t,'subscriber','S-002','取消','31,500');await task(t,'simulate')
    await act(t,'review');await t.commit();const d=await data(t)
    const all=[...d.cancels,...d.promotes,...d.teamLoss]
    t.equal('disjoint accounts',new Set(all).size,all.length)
    t.equal('reconciled',d.opening+d.added*300-d.cancelled*300+d.upgraded*900-d.cancelledTeams*1200,d.closing)
    t.equal('posted total',d.actual,59100)
    await after(t,'plan','comparison','實際 NT$ 59,100');await control(t,'comparison','unchanged actual','假設 NT$ 56,700','假設 NT$ 59,100')
  },
  async recover(t){
    await t.visit('movement');await t.select('#month',6);await task(t,'simulate')
    await put(t,'new',21);await t.click(t.field('cancel'));await t.click(t.field('promote'))
    await t.repair('同月取消又升級');await t.value(t.field('new'),21)
    await t.save();const d=await data(t)
    t.equal('resolved collision',d.promotes.some(v=>d.cancels.includes(v)),false)
    t.equal('preserved new accounts',d.added,21)
  },
  async return(t){
    await t.visit('movement');const value=await t.get('#result');await task(t,'simulate');await put(t,'new',0);await t.back()
    await t.see('#result',value);await t.select('#month',0);await t.see('#result','59,100')
  }
}
const polyglot={
  async normal(t){
    await t.visit('editor');await t.fill('#target','歡迎 {name} 回家');await t.click('#save')
    await task(t,'check');await t.see('main','歡迎 Mina 回家')
    await put(t,'single0','{count} 個新檔');await t.save();const d=await data(t)
    t.equal('exported locale',d.locale,'zh-TW')
    t.equal('placeholders',Object.values(d.messages).flatMap(x=>x.match(/\{\w+\}/g)||[]).sort(),['{count}','{name}'])
    await after(t,'bundle','deliveries','繁體中文');await press(t,'preview:0')
    await has(t,'readback','1 個新檔','歡迎 小佳 回家')
    await press(t,'count:12');await control(t,'readback','other branch','你有 12 份檔案。','1 個新檔')
  },
  async recover(t){
    await t.visit('editor');await task(t,'missing');await t.see('main','缺譯','備援 Hello')
    await t.repair('變數不符');await put(t,'single0','單一檔案');await t.repair('one 分支')
    await t.save();const b=await data(t)
    t.equal('one restored',b.forms['files.count'].one,'只有 {count} 份檔案。')
    await link(t,'preview');await has(t,'readback','只有 1 份檔案。')
  },
  async return(t){
    await t.native();await t.work();await t.see('main','Minaさん、ようこそ！');await t.save()
    const b=await data(t);t.equal('Japanese unchanged',b.messages['welcome.close'],'あとで')
    await link(t,'preview');await t.visit('editor');await t.select('#lang',1)
    await t.value('#target','嗨，{name}！')
  }
}
const flowkit={
  async normal(t){
    await t.visit('simulate');await press(t,'try');await has(t,'trace','v1','NT$ 4,999','NT$ 5,000','NT$ 5,001')
    await t.visit('rules');await task(t,'build');await put(t,'limit',6000);await option(t,'yes',3);await t.pick('exit',2)
    await t.save();const d=await data(t)
    t.equal('each case has one terminal path',d.boundaries.map(e=>[e.amount,e.path[2],e.path.at(-1)]),[[5999,'直接登記','完成'],[6000,'財務覆核','完成'],[6001,'財務覆核','完成']])
    await after(t,'runs','trace','v2','留存收據','v1','主管審核')
    await control(t,'trace','earlier threshold','v1 · 門檻 5000','v1 · 門檻 6000')
  },
  async recover(t){
    await t.work();await t.pick('exit',1);await t.repair('循環')
    await t.click(t.field('extra'));await t.repair('孤立節點')
    await option(t,'no',0);await t.repair('尚未連接')
    await act(t,'boundary');await t.save();await after(t,'runs','trace','留存收據','完成')
  },
  async return(t){
    await t.native();await t.visit('rules');await task(t,'build');await put(t,'limit',650);await t.save()
    await link(t,'runs');await press(t,'rerun:2')
    await has(t,'trace','v3 · 門檻 650','v2 · 門檻 3000','直接登記','財務覆核')
  }
}
export default {ledgerly,polyglot,flowkit}
