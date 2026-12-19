import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const noteboard={
  async normal(t){
    await t.native();await task(t,'session');await option(t,'secondary',9);await act(t,'group')
    await act(t,'vote:9');await t.save()
    const r=await data(t)
    t.equal('merged authors',r.originals.map(v=>[v.id,v.by]),[[3,'林'],[9,'我']])
    await again(t);await t.review();await t.pick('owner',1);await t.commit()
    await after(t,'summary','actions','開一間靜音放映室','1 項')
    await control(t,'actions','owner','薇 ／ 12/24','安 ／ 12/24')
  },
  async recover(t){
    await t.work();await act(t,'group');await act(t,'vote:7');await act(t,'vote:3')
    await t.reject('五點');await act(t,'undo:7');await act(t,'unlink');await t.save()
    const r=await data(t)
    t.equal('designated removal',r.board[7].votes,0)
    t.equal('independent round',r.board[3].votes,3)
  },
  async return(t){
    await t.work();await act(t,'clear-ballot');await t.back()
    await t.visit('vote');await t.see('#balance','剩 3 票')
    await t.visit('summary');await has(t,'actions','0 項')
  }
}
const diffdesk={
  async normal(t){
    await t.click('#accept-0');await t.click('#change-2 a')
    await t.fill('#comment','核對日期');await t.click('form button')
    await task(t,'focus');await t.pick('take2',2);await put(t,'merged2','阿春接攤已滿二十年。')
    await t.save()
    const file=await t.download(t.cmd('download'))
    t.equal('ordered text',file.split('\n\n').map(s=>s.trim()).slice(0,3),['潮水與鐘聲之間','五點半，第一台載滿冰塊的貨車開進市場。','阿春接攤已滿二十年。'])
    await after(t,'draft','edition','手動合併','1 則討論')
    await control(t,'edition','approved draft','阿春接攤已滿二十年。','阿春接攤十年。')
  },
  async recover(t){
    await t.work();await t.pick('take1',0);await t.pick('row',2);await act(t,'concurrent');await t.repair('第 3 段')
    await t.pick('take2',2);await put(t,'merged2','保留人物。');await act(t,'resolve');await t.save()
    const f=await t.download(t.cmd('download'))
    t.equal('independent edits',f.includes('清晨，市場裡已經有很多人了。\n\n保留人物。'),true)
  },
  async return(t){
    await t.work();await t.pick('take1',0);await t.pick('row',2);await t.pick('take2',0)
    await act(t,'step-back');await t.review()
    await t.see('main','清晨，市場裡已經有很多人了。','從母親手裡接過攤位後')
  }
}
const habitbox={
  async normal(t){
    await t.visit('review');await task(t,'plan:2');await t.pick('week',27);await t.save()
    const r=await data(t)
    t.equal('dates',[r.dates[0][0],r.dates.at(-1)[0],new Set(r.dates.map(v=>v[0])).size],['2026-04-27','2026-05-03',7])
    await after(t,'review','targets','245 分鐘')
    await press(t,'pause:2026-04-27/0');await has(t,'targets','有效目標 240 分鐘','暫停，不列入目標')
    await press(t,'pause:2026-04-27/0')
    await control(t,'targets','resumed minutes','有效目標 245 分鐘','有效目標 250 分鐘')
  },
  async recover(t){
    await t.work();await act(t,'mark:2:0');await t.repair('週一超出')
    await t.save();const r=await data(t)
    t.equal('total preserved',r.dates.reduce((sum,[,m])=>sum+m,0),265)
    t.equal('daily ceiling',r.dates.every(([,m])=>m<=45),true)
  },
  async return(t){
    await t.work();await t.pick('budget',30);await t.reject('缺少')
    await t.back();await t.visit('review')
    await has(t,'targets','尚無已確認')
  }
}
const cartograph={
  async normal(t){
    await t.visit('route');await t.select('#hour','10:00');await t.work()
    await option(t,'closed',1);await t.repair('封路');await t.save()
    const r=await data(t)
    t.equal('walk schedule',r.schedule.map(v=>[v.name,v.walk,v.end]),[['榕樹園',0,630],['紅瓦館',8,683],['河口書店',16,739]])
    t.equal('no blocked edge',r.legs[1].roads.some(v=>v.includes('紅瓦館')&&v.includes('河口書店')),false)
    await link(t,'guide');await t.see('#end','12:19')
    await control(t,'walking','detour stop','港邊食堂','雲朵茶室')
  },
  async recover(t){
    await t.work();await t.pick('begin',810);await t.repair('閉館')
    await t.save();const r=await data(t)
    t.equal('new start',r.schedule[0].arrival,780)
    t.equal('within windows',r.schedule.every(s=>!s.late),true)
  },
  async return(t){
    await t.work();await t.pick('stop',4);await t.review();await t.back()
    await t.see('#qty','3 站');await t.visit('route');await t.see('#total','137 分鐘')
  }
}
export default {noteboard,diffdesk,habitbox,cartograph}
