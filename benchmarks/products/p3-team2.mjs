import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

const inbox={
  async normal(t){
    await t.visit('rules');await task(t,'test')
    await t.click(t.field('also'));await t.save()
    const r=await data(t)
    t.equal('unique mail',r.messageIds,[6,8,9])
    await link(t,'rules');await press(t,'read:6')
    await has(t,'threadLabels','設備清單.csv','待跟進')
    await control(t,'threadLabels','mail category','專案','留存')
  },
  async recover(t){
    await t.click('#mail-6');await t.click('#respond');await t.fill('#text','附上清單確認。');await t.click('#save')
    await t.see('#saved','展場設備核銷通知','附上清單確認。')
    await t.work();await t.click(t.field('protect'));await t.repair('重要信件');await t.save()
    await t.visit('rules');await press(t,'undo:0');await press(t,'read:6')
    await has(t,'threadLabels','待跟進','設備清單.csv')
    t.equal('rule removed',(await t.get(block('threadLabels'))).includes('專案'),false)
    await t.click('#respond');await t.wait('[data-page="reply"]')
    t.equal('draft reply URL',new URL(t.p.url()).hash,'#reply')
    await t.see('#to','陳彥');await t.see('#title','展場設備核銷通知');await t.see('#state','已儲存')
    await t.value('#text','附上清單確認。')
  },
  async return(t){
    await t.work();await t.review();await t.back();await t.visit('rules')
    await has(t,'runs','試跑目前條件')
    t.equal('no run',await t.loc(t.op('undo:0')).count(),0)
  }
}
const desk={
  async normal(t){
    await t.native();await t.work();await put(t,'prefix','校樣');await t.save()
    const r=await data(t)
    t.equal('stable IDs',r.renames.map(v=>[v.id,v.to]),[['plan','校樣-001.pdf'],['map','校樣-002.svg']])
    await t.visit('search');await t.fill('#search-box','校樣');await t.see('#matches','2 項')
    await t.click('#results [data-file="map"]');await t.click('#star')
    await t.visit('stars');await t.see('#starred','校樣-002.svg');await press(t,'restore:1')
    await t.see('#starred','海岸線.svg')
    await control(t,'versions','restoration','還原到 海岸線.svg','還原到 校樣-002.svg')
  },
  async recover(t){
    await t.work();await put(t,'prefix','夏日');await t.repair('同名檔案');await t.save()
    const r=await data(t)
    t.equal('occupied middle',r.renames.map(v=>v.to),['夏日-003.svg','夏日-004.png','夏日-005.svg'])
    await t.visit('stars');await press(t,'conflict:1');await press(t,'restore:1')
    await has(t,'versions','雲層封面 (復原 1).png','其他人已建立的檔案')
    await t.visit('search');await t.fill('#search-box','燕鷗')
    await t.see('#matches','沒有符合')
  },
  async return(t){
    await t.work();await put(t,'prefix','夏日');await t.reject('同名檔案')
    await t.back();await t.visit('search');await t.fill('#search-box','海岸線')
    await t.see('#results','海岸線.svg')
  }
}
const assistant={
  async normal(t){
    await t.visit('library');await t.fill('#note','無關的個人行程');await t.click('#new-note button')
    await task(t,'cite:4');await t.review();await t.click(t.field('confirmed'));await t.commit()
    const r=await data(t)
    t.equal('version link',r.paragraphs.map(v=>[v.id,v.version]),[['N-01',2],['N-02',1]])
    t.equal('private exclusion',JSON.stringify(r).includes('無關的個人行程'),false)
    await after(t,'tasks','verified','小原','週六')
    await press(t,'find:N-01:2')
    await control(t,'quotes','revised quote','● N-01 · 籌備會議 v2','● N-01 · 籌備會議 v1')
  },
  async recover(t){
    await t.work();await act(t,'withdraw');await t.reject('來源已撤回')
    await t.visit('tasks');await t.see('.task','待查')
    await t.work();await t.repair('來源已撤回');await t.review();await t.click(t.field('confirmed'));await t.commit()
    t.equal('revision',(await data(t)).paragraphs[0].quote,'小原改於週六試走河岸路線。')
  },
  async return(t){
    await t.work();await t.review();await act(t,'commit');await t.see('problem','請逐段對照')
    await t.visit('tasks');await t.see('.task','週四')
  }
}
async function invite(t){
  await t.click('[value="周盈"]');await t.click('#next');await t.click('[value="編輯者"]')
  await t.click('#invite');await t.see('#receipt','周盈');await t.visit('members')
}
const setup={
  async normal(t){
    await invite(t);await press(t,'accept:1:1');await task(t,'plan:1');await t.save()
    const {schedule}=await data(t)
    t.equal('prerequisites',schedule.every(v=>!v.after||schedule.find(x=>x.task===v.after).order<v.order),true)
    await link(t,'members');await press(t,'switch:1');await press(t,'done:1:0')
    await press(t,'transfer:1');await has(t,'welcome','收回編輯')
    await press(t,'confirm:1');await t.visit('activity')
    await control(t,'ownership','handover','3 件給 小禾','4 件給 小禾')
  },
  async recover(t){
    await invite(t);await press(t,'next');await press(t,'next');await press(t,'accept:1:1')
    await has(t,'welcome','已失效')
    await press(t,'renew:1');await press(t,'accept:1:1');await t.see('#stats','待接受 1 人')
    await press(t,'accept:1:2');await t.see('#stats','已加入 2 人')
    await task(t,'plan:1');await option(t,'dep0',3);await t.repair('循環');await t.save()
    t.equal('member',(await data(t)).schedule.at(-1).task,'同儕回顧')
  },
  async return(t){
    await invite(t);await press(t,'accept:1:1');await task(t,'plan:1');await t.save()
    await link(t,'members');await t.click('#members-list .soft')
    await t.visit('activity');await has(t,'ownership','周盈','5 件未完成 → 小禾')
  }
}
export default {inbox,'file-desk':desk,assistant,'team-setup':setup}
