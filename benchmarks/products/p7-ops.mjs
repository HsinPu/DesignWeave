import {act,field,see,select,route,role,exported,flag,reload} from './p7-shared.mjs'

async function pin(t,card='E-205'){
  await route(t,'events');await act(t,'timeline',card);await flag(t,'inspect',card)
  await act(t,'at',575);await flag(t,'pin',card);await t.wait('body[data-view=maintenance]')
}
const ops={
  async normal(t){
    await pin(t);await see(t,'H-07 / G1','09:25–09:35','缺樣','H-10 / G0')
    await role(t,'admin');await flag(t,'schedule');await flag(t,'handoff');await t.wait('body[data-view=log]')
    await role(t,'duty');await flag(t,'probe','E-205');await reload(t)
    await t.see('[data-trace="E-205"]','20/20','84 °C');await t.see('[data-trace="E-199"]','待複查')
    const d=await exported(t);t.equal('event and window',d.rows.map(v=>[v.host,v.card,v.ticket,v.at]),[['H-07',1,'M-1',575],['H-10',0,'M-2',575]])
    t.equal('preserve gap',d.rows[0].points[2].v,null)
    await flag(t,'card','E-205');await t.see('.trend output','09:35');await t.see('[data-card=G1]','上次回報 09:30','缺樣');await route(t,'log')
    await t.trap('trace host and card','[data-trace="E-205"]','H-07 / G1','H-07 / G0')
  },
  async recover(t){
    await role(t,'admin');await route(t,'maintenance');await t.click('#plan button');await pin(t)
    await flag(t,'late','E-205');await flag(t,'schedule');await see(t,'未改寫原樣本','與 M-1 衝突','M-2')
    await t.fill('#begin','11:00');await t.fill('#end','11:30');await flag(t,'schedule')
    const d=await exported(t);t.equal('retry only conflict',d.rows.map(v=>v.ticket),['M-3','M-2'])
    t.equal('late is independent',[d.rows[0].points.at(-1).v,d.late['E-205'].value],[null,8.4])
    await flag(t,'handoff');await route(t,'history');await act(t,'pause','H-07');await flag(t,'probe','E-205');await see(t,'探測 0/20')
    await act(t,'pause','H-07');await flag(t,'probe','E-205');await see(t,'服務已恢復 · 20/20')
    t.equal('retain unsuccessful probes',(await exported(t)).rows[0].attempts.map(a=>a.success),[0,20])
  },
  async return(t){
    await route(t,'events');await act(t,'ack','E-204');await pin(t,'E-204');await role(t,'viewer')
    t.equal('viewer cannot schedule',await t.p.locator(field('product-schedule')).count(),0)
    await route(t,'events');await t.see('[data-event="E-204"]','已確認','過熱');await t.see('[data-event="E-205"]','未確認')
    await see(t,'服務降載')
  }
}
export default {ops}
