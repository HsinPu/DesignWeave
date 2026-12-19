import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const chroma={
  async normal(t){
    await t.select('#preset','午夜藍');await t.fill('[data-param="2"]',68);await t.visit('contact');await task(t,'match')
    await t.click(t.field('sync2'));await act(t,'sync');await put(t,'ex1',113);await t.save()
    const a=await data(t)
    t.equal('reference and targets',a.shots.map(v=>[v.brightness,v.saturation,v.contrast]),[[94,68,120],[113,68,120],[94,68,120],[100,100,100]])
    await after(t,'wipe','sequence',a.shots[1].frame,'113 / 120 / 68 / 16')
    t.equal('same static frame',await t.loc('#raw').getAttribute('class'),await t.loc('#after').getAttribute('class'))
    await press(t,'step:1');await control(t,'sequence','edited frame','SC07-03','SC07-04')
  },
  async recover(t){
    await t.visit('contact');await task(t,'match');await t.pick('shot',3);await put(t,'ex3',155);await t.reject('高光')
    await act(t,'revert');await t.value(t.field('ex3'),100);await t.save();t.equal('re-measured peak',(await data(t)).shots[3].peak,92)
  },
  async return(t){
    await t.select('#preset','底片暖調');await t.visit('contact');await task(t,'match');await act(t,'sync');await t.back()
    await t.see('#grid','底片暖調');await has(t,'match','110 / 91 / 82 / -8','100 / 100 / 100 / 0')
  }
}
const vtt=async t=>{
  const file=await t.download(t.cmd('download'))
  const values=file.trim().split(/\r?\n\r?\n/)
  t.equal('format',values.shift(),'WEBVTT')
  return {file,entries:values.map(x=>x.split(/\r?\n/))}
}
const subtext={
  async normal(t){
    await t.native();await t.visit('proof');await task(t,'project');await t.pick('lang',0);await t.pick('voice',2);await t.pick('cue',1)
    await t.click(t.field('split1'));await put(t,'zhCut1',4);await put(t,'enCut1',2);await t.save()
    const {file,entries}=await vtt(t);t.equal('segments',entries.length,5)
    t.equal('first part',entries[1],['00:00:04.000 --> 00:00:06.000','光線沿著','Light flows'])
    t.equal('second part',entries[2],['00:00:06.000 --> 00:00:08.000','玻璃流動。','through glass.'])
    await link(t,'export');t.equal('matching WebVTT',await t.download('#download'),file)
    await has(t,'deliver','光線沿著','Light flows','玻璃流動。');await t.trap('split out point','#vtt','00:00:06.000','00:00:06.500')
  },
  async recover(t){
    await t.work();await t.pick('cue',1);await put(t,'en1','Daylight & glass.');await put(t,'start1',3)
    await t.repair('時間重疊');await t.value(t.field('en1'),'Daylight & glass.');await t.save()
    t.equal('second cue',(await vtt(t)).entries[1],['00:00:04.000 --> 00:00:08.000','透過顏色，讓光有了形狀。','Daylight &amp; glass.'])
  },
  async return(t){
    await t.work();await t.pick('lang',2);await t.save();await link(t,'export')
    const en=await t.get('#vtt');t.equal('English only',en.includes('每一件'),false);await press(t,'native');await t.see('#vtt','每一件玻璃')
    await press(t,'load:0');t.equal('reopen',await t.get('#vtt'),en)
  }
}
const aircut={
  async normal(t){
    await t.click('[data-id="1"]');await t.click('[data-id="4"]');await t.visit('notes');await t.fill('#titles label:nth-child(2) input','街聲 <B>')
    await t.visit('order');await task(t,'edl');await act(t,'reorder:2:-1');await act(t,'junction:0');await t.see('dw-workbench [data-junction]','S01 → S04');await act(t,'stop-audio')
    await t.save();const a=await data(t)
    t.equal('source order',a.edits.map(v=>[v.source,v.sourceIn,v.sourceOut,v.start,v.end]),[[1,0,18,0,18],[4,51,84,18,51],[3,30,51,51,72],[6,109,138,72,101]])
    await after(t,'proof','cut','街聲 <B>','S04');await t.see('#article','00:51','街聲 <B>')
    await control(t,'cut','chapter start','00:51–01:12','00:52–01:12')
  },
  async recover(t){
    await t.work();await act(t,'keep:0');await t.repair('開場');await t.pick('budget',95);await t.repair('播出長度')
    await t.save();const r=await data(t);t.equal('opening',r.edits[0].source,1);t.equal('under limit',r.edits.at(-1).end,72)
  },
  async return(t){
    await t.native();await t.visit('order');await task(t,'edl');await t.repair('開場');await t.back();await t.see('#sequence .item:first-child','從聲音開始')
    await t.visit('proof');await t.see('#article','豆漿的香氣')
  }
}
export default {chroma,subtext,aircut}
