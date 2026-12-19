import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const beacon={
  async normal(t){
    await t.visit('alerts');await t.click('#alerts [data-host="1"]')
    await has(t,'past','db-tpe-01','報表查詢堆積')
    await task(t,'relay');await t.save()
    const r=await data(t)
    t.equal('handoff',[r.sample.host,r.observed,r.operator],['db-tpe-01','17:15','李謙'])
    await after(t,'alerts','logbook','db-tpe-01','EV-02-1715')
    await press(t,'record:0')
    await t.trap('duty','ticket','EV-02-1715','EV-03-1715')
  },
  async recover(t){
    await t.work();await t.pick('node',2);await t.click(t.field('unknown'));await t.save()
    t.equal('lost sample',(await data(t)).sample.mem,null)
    await again(t);await act(t,'sample');await t.save();t.equal('new sample',(await data(t)).sample.mem,58)
    await act(t,'history:0');await t.see('ticket','未知','nas-khh-01')
  },
  async return(t){
    await t.visit('alerts');await t.click('[data-ack^="5-"]')
    await t.click('#alerts [data-host="5"]');await has(t,'past','沒有心跳訊號','離線')
    await task(t,'relay');await t.back();await t.visit('alerts')
    await has(t,'logbook','尚無已確認')
  }
}
const hostline={
  async normal(t){
    await t.visit('capacity');await has(t,'forecast','9 天後滿載','無成長','失聯')
    await task(t,'disk:2');await t.pick('to',3);await t.save()
    const r=await data(t)
    t.equal('disk snapshot',r.machines.map(v=>[v.id,v.used,v.end]),[['db-01',1820,1790],['db-02',470,500]])
    t.equal('day count',r.days.length,30)
    await after(t,'compare','changes','db-01','db-02')
    await control(t,'changes','disk end','1790 GB','1820 GB')
  },
  async recover(t){
    await t.visit('capacity');await task(t,'disk:1');await t.pick('to',2)
    await t.repair('預留空間');await t.save()
    const {machines:[a,b],days}=await data(t)
    t.equal('conservation',a.used-a.end,b.end-b.used)
    t.equal('offline day',days[7],null);t.equal('budget',b.end<=b.limit,true)
  },
  async return(t){
    await t.visit('capacity');await task(t,'ram:3');await t.review();await t.back()
    await t.see('#available','db-02','530 / 1000 GB')
    await t.visit('compare');await has(t,'changes','尚無已確認')
  }
}
const rackbay={
  async normal(t){
    await t.visit('round');await task(t,'plan:1')
    await t.save();const r=await data(t)
    t.equal('slots',[r.equipment.start,r.equipment.end,r.equipment.before,r.equipment.after],[3,4,959,1299])
    await after(t,'round','a03','WO-301','1299 W','16 U')
    await control(t,'a03','rack power','1299 W','959 W')
  },
  async recover(t){
    await t.work();await t.pick('start',4);await t.repair('重疊')
    await t.pick('model',3);await t.repair('總耗電');await t.save()
    await t.visit('round');await press(t,'cancel:WO-301')
    await has(t,'a03','復原 2 U','959 W','撤回')
  },
  async return(t){
    await t.visit('round');await task(t,'plan:2');await t.review();await t.back()
    await has(t,'a03','959 W','尚無已確認')
  }
}
const meshview={
  async normal(t){
    await t.visit('routes');await press(t,'phase:1');await has(t,'eras','108 ms','2.4%')
    await press(t,'phase:2');await task(t,'try');await t.save()
    const r=await data(t)
    t.equal('segments',r.segments.map(v=>[v.from,v.to,v.ms,v.mbps]),[['TPE','HKG',39,850],['HKG','SIN',43,660]])
    await after(t,'history','drills','17:55','經香港')
    await control(t,'drills','incident total','82 ms','78 ms')
  },
  async recover(t){
    await t.work();await t.pick('period',3);await t.see('main','最後可用為 17:45','無可用路線')
    await t.repair('兩路均中斷');await t.save()
    t.equal('recovered path',(await data(t)).segments.map(h=>h.ms),[78])
  },
  async return(t){
    await t.visit('routes');await press(t,'phase:1');await task(t,'try')
    await t.pick('route',1);await put(t,'demand',300);await t.review();await t.back()
    await has(t,'eras','尖峰','108 ms');await t.visit('history');await has(t,'drills','尚無已確認')
  }
}
const greenbar={
  async normal(t){
    await t.visit('jobs');await task(t,'plan');await t.save()
    t.equal('load',(await data(t)).need,10.5)
    await link(t,'jobs');await press(t,'start:0');await press(t,'detail:4')
    await has(t,'allocation','10.5 GB','執行中')
    await press(t,'done:0');await has(t,'allocation','0 GB','完成 4 筆')
    await t.see('#details','8 GB','16 GB')
    await control(t,'allocation','duration','36 s','12 s')
  },
  async recover(t){
    await t.work();await t.review();await act(t,'drop');await fix(t,'離線')
    await t.commit()
    t.equal('reassigned',(await data(t)).node,'gpu-a03')
    await t.visit('jobs');await press(t,'start:0');await press(t,'fail:0')
    await has(t,'runner','失敗')
    await press(t,'retry:0');await press(t,'start:0');await press(t,'done:0')
    await has(t,'runner','42 s','完成 4 筆')
  },
  async return(t){
    await t.visit('jobs');await task(t,'plan');await t.review();await t.back()
    await has(t,'runner','本班推論任務','Atlas')
    t.equal('no dispatched job',await t.loc(t.op('start:0')).count(),0)
  }
}
export default {beacon,hostline,rackbay,meshview,greenbar}
