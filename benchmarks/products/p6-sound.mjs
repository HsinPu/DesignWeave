import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const audio=async(t,phrase)=>{
  const loc=t.loc('dw-workbench [data-audio-status]')
  await loc.filter({hasText:phrase}).waitFor()
  await t.see(loc,phrase)
}
const orbital={
  async normal(t){
    await t.click('#demo');await press(t,'target:1');await t.click('[data-profile="1"]');await t.click('#adjust');await task(t,'sample')
    await act(t,'flat');await audio(t,'原聲播放中');await act(t,'silence');await put(t,'band2',5);await act(t,'listen')
    await audio(t,'自訂音色播放中');await act(t,'silence');await t.save()
    const a=await data(t);t.equal('audio shelf',[a.gainDb,a.trimDb,a.referenceMix],[[6,-1,5],-6,[90,45,15]])
    await link(t,'profiles');await press(t,'load:0');await t.value(t.field('band2'),5);await t.value(t.field('trim'),-6);await audio(t,'已停止')
    await t.back();await has(t,'tones','O-02');await control(t,'tones','filter','+5 dB','+2 dB')
  },
  async recover(t){
    await t.work();await put(t,'band0',10);await act(t,'listen');await audio(t,'降低總增益');await t.repair('超過')
    await t.value(t.field('trim'),-10);await audio(t,'尚未播放');await act(t,'listen');await audio(t,'自訂音色播放中');await act(t,'silence')
  },
  async return(t){
    await t.native();await t.work();await t.pick('device',2);await t.save();t.equal('no device import',(await data(t)).canImport,false)
    await after(t,'profiles','tones','本機筆記');await t.see('#memory','90 / 45 / 65')
  }
}
const lodge={
  async normal(t){
    await t.native();await t.visit('trip');await task(t,'change');await t.pick('room',1);await t.review();await t.pick('slot',1)
    await t.click(t.field('ride'));await t.commit();const a=await data(t)
    t.equal('two nights and price',[a.roomNights,a.cost,a.checkout,a.seats,a.delta],[['1-4-18','1-4-19'],16800,'04 / 20',1,3200])
    await after(t,'trip','stay','2 房晚','09:00','+NT$ 3,200')
    await t.click('#edit');await t.pick('day',20);await t.save();t.equal('new nights',(await data(t)).roomNights,['1-4-20','1-4-21'])
    await after(t,'trip','stay','04 / 22','1 位');await control(t,'stay','checkout','04 / 22','04 / 21')
  },
  async recover(t){
    await t.work();await t.pick('stay',2);await t.repair('滿房');await t.see('main','04 / 18');await t.pick('day',19);await t.review()
    await t.click(t.field('ride'));await fix(t,'接駁已滿');await t.commit();t.equal('no seat',(await data(t)).seats,0)
    await after(t,'trip','stay','候補','2 房晚','0 位')
  },
  async return(t){
    await t.work();await t.pick('day',18);await t.save();await link(t,'trip');await t.click('#cancel');await t.click('#action')
    await t.see('#itinerary','還沒有');await has(t,'stay','查看整月房況');await task(t,'change');await t.see('main','舊預訂無')
  }
}
const sunzip={
  async normal(t){
    await t.click('#add');await t.click('#checkout-link');await task(t,'convert:6');await act(t,'minus:0');await act(t,'plus:2')
    await t.review();await t.pick('period',0);await t.commit();const d=await data(t);t.equal('first box',Object.values(d.quantities),[5,0,1])
    await link(t,'order');await press(t,'skip');await press(t,'lock');await task(t,'revise');await act(t,'minus:0');await act(t,'plus:1')
    await t.save();await after(t,'order','club','橙光氣泡 5 瓶','橙光氣泡 4 瓶','略過','NT$ 0','01 / 18');await t.see('#count','0')
    await control(t,'club','two bills','NT$ 840','NT$ 1,260')
  },
  async recover(t){
    await t.work();await t.click(t.field('out'));await t.repair('停供');await t.save()
    t.equal('replace only unavailable',Object.values((await data(t)).quantities),[5,0,1]);await after(t,'order','club','橙香濃縮 1 瓶')
  },
  async return(t){
    await t.click('#add');await t.click('#checkout-link');await task(t,'convert:6');await t.back();await t.see('#order-lines','1 箱')
    await t.click('#confirm');await t.see('#receipt','甜橙 6 罐裝');await has(t,'club','從口味開始')
  }
}
const wave={
  async normal(t){
    await t.visit('catalog');await t.click('[data-like="1"]');await t.click('[data-add="2"]');await t.visit('queue');await task(t,'mix')
    await t.pick('listen',1);await put(t,'fade',6);await act(t,'listen');await audio(t,'第 2 段轉場');await act(t,'silence');await t.save()
    const a=await data(t);t.equal('cue order',a.tracks.map(r=>[r.title,r.start,r.end]),[['Vesper',0,28],['Orbit',22,46],['Afterglow',40,60]])
    t.equal('last end',a.duration,60);await link(t,'queue');await press(t,'native:0');await t.see('#playlist','Vesper','Afterglow')
    await control(t,'mix','two transitions','01:00','00:54')
  },
  async recover(t){
    await t.work();await put(t,'length1',8);await put(t,'fade',9);await t.repair('交疊');await act(t,'down:1');await t.value(t.field('fade'),4)
    await t.save();await after(t,'queue','mix','00:48','Orbit · 8 秒')
  },
  async return(t){
    await t.work();await act(t,'up:2');await t.save();await link(t,'queue');await press(t,'load:0');await t.see('main','Afterglow → Vesper')
    await t.pick('listen',1);await t.see('main','Vesper → Orbit')
  }
}
export default {orbital,'mist-lodge':lodge,sunzip,'night-wave':wave}
