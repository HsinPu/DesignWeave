import {act,field,see,select,route,role,exported,flag,reload} from './p7-shared.mjs'
async function choose(t,extra=false){
  await route(t,'expenses');await t.click('#pick-F-018')
  if(extra)await t.click('#pick-F-019')
  await act(t,'next');await act(t,'next');await t.click('#pick-F-061');await act(t,'bulk')
  await see(t,'F-018','F-061')
}
const admin={
  async normal(t){
    await choose(t);await t.fill('#memo-F-018','交通明細已補');await flag(t,'post')
    await t.see('[data-post=F-018]','v1 → v2','2027-01','1,680')
    await t.see('[data-post=F-061]','v2 → v3','2026-12','3,200')
    await flag(t,'send');await role(t,'auditor');await route(t,'audit');await reload(t)
    const d=await exported(t);t.equal('recalculate both months',d.budget.map(v=>[v.used,v.remaining]),[[3200,46800],[1680,48320]])
    t.equal('monthly field allowlist',d.rows.map(v=>Object.keys(v)),Array(2).fill(['id','month','source','v','amount']))
    await t.trap('January posting','[data-post=F-018]','2027-01','2026-12')
  },
  async recover(t){
    await choose(t,true);await t.fill('#memo-F-018','補收據');await t.fill('#memo-F-061','等候部門核對')
    await flag(t,'lock','F-061');await act(t,'open','F-018');await act(t,'update','F-018');await route(t,'bulk')
    await flag(t,'post');await see(t,'其他人正在處理','需先核對新版憑證','F-019 · v2 → v3')
    await flag(t,'diff','F-018');await t.wait('body[data-view="compare"]');await t.see('#content','RC-2058','AD-2-F-018','2,160')
    await flag(t,'accept','F-018');await t.wait('body[data-view=bulk]');await reload(t)
    await t.value('#memo-F-018','補收據');await t.value('#memo-F-061','等候部門核對')
    await flag(t,'lock','F-061');await flag(t,'month','F-061');await flag(t,'post');await flag(t,'send')
    await role(t,'auditor');await route(t,'audit')
    const d=await exported(t);t.equal('new revision only',d.rows.map(v=>[v.id,v.source,v.amount]),[['F-019',2,1680],['F-018',2,2160],['F-061',2,3200]])
    t.equal('reassigned posting',d.budget.map(b=>b.used),[1680,5360])
  },
  async return(t){
    await choose(t);await t.fill('#memo-F-018','限定核對');await flag(t,'lock','F-061')
    await flag(t,'post');await role(t,'applicant');await reload(t)
    t.equal('no draft access',await t.p.locator('#product').count(),0)
    await t.see('#content','僅審核員');await role(t,'auditor');await route(t,'audit')
    await see(t,'尚無分錄');await role(t,'reviewer');await route(t,'history')
    t.equal('only one approved',await t.p.locator('[data-post]').count(),1)
    await see(t,'限定核對','待交接')
  }
}
export default {admin}
