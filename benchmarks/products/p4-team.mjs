import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
async function newCard(t){
  await t.visit('create');await t.fill('#title','校對空白頁');await t.select('#owner','小瑜');await t.click('#add button')
  await t.see('#number','REL-22');await t.fill('[data-key=comment]','記得驗收深色版本');await press(t,'post')
}
const relay={
  async normal(t){
    await newCard(t);await t.select('[data-key=dependency]',20);await t.select('#stage','進行中')
    await t.click('#change button');await has(t,'relations','前置工作尚未完成')
    await press(t,'card:20');await t.select('#stage','完成');await t.click('#change button')
    await t.click('[data-layout=list]');await t.click('#items a:has-text("REL-22")')
    await has(t,'relations','已解除阻擋','記得驗收深色版本');await task(t,'plan')
    await option(t,'who8',3);await t.save()
    const d=await data(t)
    t.equal('one row',d.assignments.filter(r=>r.id==='REL-22'),[{id:'REL-22',name:'校對空白頁',owner:'阿澤',points:2}])
    await link(t,'activity');await t.click('#log a:has-text("REL-22")')
    await t.value('#assignee','阿澤');await t.trap('same card','#number','REL-22','REL-20')
  },
  async recover(t){
    await newCard(t);await task(t,'plan');await option(t,'leave2',4);await t.repair('超出可用')
    await t.save();const d=await data(t)
    t.equal('next iteration',d.assignments.find(r=>r.id==='REL-22').owner,'待辦')
    await link(t,'board');await t.click('#items a:has-text("REL-22")');await has(t,'relations','記得驗收深色版本')
  },
  async return(t){
    await newCard(t);await t.select('[data-key=dependency]',20);await press(t,'card:20')
    await t.select('[data-key=dependency]',22);await has(t,'relations','不可循環相依')
    await t.visit('board');await press(t,'card:22');await has(t,'relations','REL-20 尚未完成')
  }
}
const signal={
  async normal(t){
    await t.visit('overview');await t.click('#devices button:last-child');await t.visit('funnel');await t.click('#prev')
    await press(t,'week');await t.select('[data-key=source]',2);await task(t,'make');await t.save()
    const d=await data(t)
    t.equal('campaign',d.steps[0],5710-Math.round(5710*.54))
    t.equal('prior week',d.previous[0],3000-Math.round(3000*.54))
    t.equal('last drop',d.detail[2][4],d.steps[1]-d.steps[2])
    t.equal('relative',d.detail[2][2],d.steps[1])
    await after(t,'saved','reports','手機','推廣連結','前一步');await task(t,'view:0')
    await t.value(t.field('segment'),2);await controlMain(t,'channel denominator',String(d.steps[0]),'1570')
  },
  async recover(t){
    await t.work();await t.pick('channel',3);await option(t,'start',1);await t.see('main','無法推算')
    t.equal('finite output',/NaN|Infinity/.test(await t.get('main')),false)
    await t.repair('分母為零');await t.value(t.field('start'),1);await t.save()
    await t.see('ticket','註冊 → 發佈')
  },
  async return(t){
    await t.native();await t.visit('funnel');await t.see('#bands section:last-child b','30.0%')
    await task(t,'make');await t.save();const d=await data(t)
    t.equal('restored segment',d.steps[0],5710);t.equal('retained base',d.relative,true)
  }
}
const controlMain=(t,n,a,b)=>t.trap(n,'main',a,b)
const sunday={
  async normal(t){
    await t.visit('inbox');await t.click('#mail a');await t.click('#private');await t.fill('#draft','同事請聯絡庫房')
    await t.click('#send');await press(t,'wait');await press(t,'work');await task(t,'pass')
    await option(t,'agent',1);await put(t,'reply0','可以保留，下週三見。');await t.save()
    await link(t,'thread');await t.value('#agent','阿漫');await t.click('#send')
    await has(t,'handling','可以保留，下週三見。','35 分鐘')
    t.equal('team note stays internal',(await t.get(block('handling'))).includes('同事請聯絡庫房'),false)
    await t.click('#resolve');await t.click('#resolve');await t.visit('report')
    await has(t,'weekly','4 張案件','重開 1 次');await control(t,'weekly','waiting excluded','35 分鐘','62 分鐘')
  },
  async recover(t){
    await t.visit('inbox');await t.click('#mail a');await t.click('#private');await t.fill('#draft','庫房編號 831');await t.click('#send')
    await t.click('#public');await t.fill('#draft','週三見！\n庫房編號 831');await t.click('#send');await t.see('#status','已阻擋')
    await task(t,'pass');t.equal('customer preview',await t.get('dw-workbench .customer p'),'週三見！')
    await t.repair('內部便條');await t.save();const d=await data(t)
    t.equal('customer text',d.customerReply,'週三見！');t.equal('internal text',d.privateNote,'庫房編號 831')
  },
  async return(t){
    await t.visit('report');await press(t,'thread:3');await t.see('#resolve','重新開啟')
    await t.click('#resolve');await task(t,'pass');await t.back();await t.see('#subject','已收到明信片')
    await t.click('#resolve');await t.visit('report');await t.see('#closedCount','1 封')
  }
}
const foldform={
  async normal(t){
    await t.visit('build');await t.fill('#question','週末選哪一堂課？');await t.fill('#a','濾杯沖煮')
    await task(t,'branch');await t.pick('answer0',1);await t.see('main','活版印刷','器材')
    await t.pick('answer0',0);await t.save();const d=await data(t)
    t.equal('published v2',d.version,2);t.equal('tested path',d.path.map(r=>r.idx),[0,1,2])
    await link(t,'fill');await t.click('#choices input[value="0"]');await press(t,'answer:1:0');await press(t,'answer:2:1')
    await t.click('#poll .cta');await t.click('#again');await t.click('#choices input[value="0"]')
    await press(t,'answer:1:0');await press(t,'answer:2:0');await press(t,'answer:1:1');await t.click('#poll .cta')
    await t.click('[data-page=thanks] .cta');await t.see('#amount','2 份');await has(t,'breakdown','濾杯沖煮','看過這一題 2 人','週六1 / 2','週日1 / 2','自備1 / 1')
    await control(t,'breakdown','only exposed answers','看過這一題 1 人','看過這一題 2 人')
  },
  async recover(t){
    await t.work();await t.pick('answer0',1);await t.click(t.field('required'));await option(t,'path00',0)
    await t.repair('迴圈');await t.repair('必要的 Q2');await t.save();const d=await data(t)
    t.equal('answer kept',d.path[0].answer,1);t.equal('required visited',d.path[1].idx,1)
    await link(t,'fill');await t.click('#choices input[value="1"]');await t.click('#poll .cta');await has(t,'questions','請回答')
    await press(t,'answer:1:1');await t.click('#poll .cta');await t.see('#success','已記下一票')
  },
  async return(t){
    await t.native();await t.visit('build');await t.fill('#question','要帶回哪種素材？')
    await task(t,'branch');await t.save();await link(t,'answers')
    await t.see('#name','要帶回哪種素材？');await t.select('#version','1-1')
    await t.see('#name','今天最想聊什麼？');await t.see('#amount','1 份回覆');await t.see('#comments','紙張的由來')
  }
}
export default {relay,signal,sunday,foldform}
