import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const lumos={
  async normal(t){
    await t.work();await t.save();const r=await data(t);t.equal('target',[r.seconds,r.levels],[5,[73,96,12,0,0,22]])
    await link(t,'run');await press(t,'arm:0');await has(t,'lx','待命','86 · 32 · 81');await press(t,'step')
    await press(t,'go');await press(t,'go');await has(t,'lx','已暫停')
    await t.fill(block('lx')+' input',60);await press(t,'fix');await has(t,'lx','已調整至 4 秒')
    for(let i=0;i<4;i++)await press(t,'step')
    await t.visit('patch');await t.see('#fixtures','實際輸出 66%');await has(t,'log','4')
    await control(t,'log','output channels','66 · 86 · 11 · 0 · 0 · 20','66 · 80 · 11 · 0 · 0 · 20')
  },
  async recover(t){
    await t.work();await put(t,'fade',1);await t.repair('太快');await t.save();await after(t,'run','lx','86 · 32 · 81')
    await press(t,'arm:0');await press(t,'go');await press(t,'dark');await has(t,'lx','緊急全暗','0 · 0 · 0 · 0 · 0 · 0')
    await t.see('#onair','BLACKOUT')
  },
  async return(t){
    await t.visit('run');await t.work();await t.pick('scene',2);await t.back();await t.see('#onair','城市入夜');await has(t,'lx','86 · 32 · 81')
  }
}
const partition=(t,d)=>{
  const all=[...d.processing,...d.remaining,...d.finished].sort((a,b)=>a-b)
  t.equal('disjoint frames',all,Array.from({length:d.total},(_,i)=>i+1))
}
const renderbay={
  async normal(t){
    await t.native();await task(t,'audit');await act(t,'chunk:1');await t.save();const d=await data(t);partition(t,d)
    t.equal('first batch',d.sent,[14,15,16,17,18,19,20,21,22]);await link(t,'nodes');await press(t,'finish:1');await press(t,'retry:1')
    await t.save();const e=await data(t);partition(t,e);t.equal('remaining',e.sent,[35,36,37,38,39,40,41,42])
    await link(t,'nodes');await press(t,'finish:1');await t.visit('done');await t.see('#finished','Plush','80 / 80')
    await control(t,'results','reported gaps','F14–22、F35–42','F14–22、F36–42')
  },
  async recover(t){
    await t.visit('frames');await task(t,'audit');await t.save();await link(t,'nodes');await press(t,'tick:0')
    await press(t,'offline:0');await has(t,'workers','110 / 120','3 格');await press(t,'retry:0');await t.value(t.field('worker'),2)
    await t.save();const d=await data(t);partition(t,d);t.equal('no completed retry',d.sent,[18,19,20,21,45,46,47,48,49,50])
    await link(t,'nodes');await press(t,'finish:0');await press(t,'view:0');await t.see('#caption','120 / 120 格')
    t.equal('all pixels',await t.p.locator('#pixels .ok').count(),120)
  },
  async return(t){
    await t.visit('frames');await t.select('#project',3);await task(t,'audit');await t.review();await t.back()
    await t.see('#caption','60 / 60');await t.visit('done');await t.see('#finished','Fold')
  }
}
const cuecast={
  async normal(t){
    await t.native();await t.visit('rundown');await task(t,'break');await put(t,'seconds',22);await t.save()
    await after(t,'output','program','臨時現場','22 秒');await press(t,'restore');await t.save()
    const d=await data(t);t.equal('resume camera and title',[d.program,d.caption,d.shift],['鼓手','理空樂團 ／ 晚場',22])
    await after(t,'output','program','鼓手','晚場');await t.see('#feed','理空樂團','晚場');await t.visit('rundown');await has(t,'shows','00:52','主歌')
    await control(t,'shows','shift','22 秒','44 秒')
  },
  async recover(t){
    await t.visit('rundown');await task(t,'prepare');await t.pick('cue',3);await t.reject('訊號中斷')
    await t.see('main','PROGRAM','全景');await act(t,'fix');await t.save();await after(t,'output','program','主唱特寫')
    await t.visit('history');t.equal('one switch',await t.p.locator('#log li').count(),1)
  },
  async return(t){
    await t.visit('rundown');await task(t,'break');await put(t,'title','未播卡');await t.review();await t.back()
    await t.visit('output');await t.see('#outputLabel','全景');t.equal('no abandoned caption',(await t.get('#feed')).includes('未播卡'),false)
    await t.visit('history');t.equal('no log',await t.p.locator('#log li').count(),0)
  }
}
export default {lumos,renderbay,cuecast}
