import {act,field,see,select,route,role,exported,flag,reload} from './p7-shared.mjs'
async function lead(t){
  await role(t,'lead');await route(t,'cycle');await act(t,'open','W-12');await see(t,'W-12 · v1')
}
async function add(t,id,k){await select(t,'prerequisite',k);await flag(t,'add',id)}
const work={
  async normal(t){
    await lead(t);await add(t,'W-12','W-05');await add(t,'W-12','W-22')
    await route(t,'schedule');await flag(t,'plan','W-12');await select(t,'plan-owner','6')
    await select(t,'plan-day','2');await select(t,'plan-lane','1');await flag(t,'apply','W-12')
    await t.see('.time-row[data-record=W-12]','廷安 v4','開發中')
    await route(t,'people');await t.see('[data-member="6"]','W-12')
    await flag(t,'open','W-05');await flag(t,'done','W-05');await flag(t,'open','W-12')
    await see(t,'等待 1 項前置','W-05 · 已完成');await flag(t,'done','W-12');await see(t,'仍需完成 W-22')
    await flag(t,'open','W-22');await flag(t,'done','W-22');await flag(t,'open','W-12')
    await see(t,'無阻擋');await reload(t)
    for(const view of ['board','list','schedule']){
      await route(t,view);await t.see('[data-plan=W-12]','v4 / 廷安 · M-7 / 12 月 12 日')
    }
    await t.trap('assigned member','[data-plan=W-12]','廷安 · M-7','孟琪 · M-5')
  },
  async recover(t){
    await lead(t);await flag(t,'plan','W-12');await select(t,'plan-lane','1');await flag(t,'apply','W-12')
    await route(t,'list');await act(t,'open','W-09');await flag(t,'plan','W-09')
    await select(t,'plan-owner','7');await select(t,'plan-day','4');await select(t,'plan-lane','1')
    await flag(t,'apply','W-09');await see(t,'開發中已滿');await flag(t,'other','W-09');await reload(t)
    await see(t,'已保留草稿','v2');await t.value('#plan-day','4');await t.value('#plan-owner','7')
    await flag(t,'compare','W-09');await select(t,'plan-lane','0');await flag(t,'apply','W-09')
    await see(t,'v3 / 家齊 · M-8 / 12 月 14 日','待處理')
  },
  async return(t){
    await lead(t);await add(t,'W-12','W-09');await flag(t,'open','W-09');await add(t,'W-09','W-12')
    await see(t,'形成循環','無阻擋');await flag(t,'plan','W-09');await select(t,'plan-owner','7')
    await route(t,'cycle');await act(t,'sprint','5');await see(t,'未套用的排程草稿')
    await flag(t,'open','W-09');await t.value('#plan-owner','7')
    await route(t,'people');await flag(t,'cancel','W-09');await t.wait('body[data-view=issue]')
    await see(t,'W-09 · v1','M-7');await flag(t,'open','W-12');await flag(t,'drop','W-09');await see(t,'無阻擋')
    await role(t,'guest');t.equal('guest cannot schedule',await t.p.locator(field('product-plan')).count(),0)
  }
}
export default {work}
