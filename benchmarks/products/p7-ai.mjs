import {act,field,see,select,route,role,exported,flag,reload} from './p7-shared.mjs'
async function manual(t){
  await route(t,'loading');await flag(t,'auto');await flag(t,'hold')
}
async function send(t,v){
  await t.fill('#draft',v);await t.click('#send-now')
}
const ai={
  async normal(t){
    await manual(t);await see(t,'服務 M-A / G0','候選 M-B / G0','差 4 GiB','剩 4 GiB')
    await select(t,'device','G1');await act(t,'load','M-B');await flag(t,'resolve','L-1')
    await see(t,'服務 M-B / G1','新增 0 GiB')
    await route(t,'chat');await send(t,'請畫出資源圖');await act(t,'next','R-7');await act(t,'stop','R-7')
    await act(t,'regen','C-42-Q2');await send(t,'在這個分支重新估算')
    for(let i=0;i<5;i++)await act(t,'next','R-8')
    await route(t,'requests');await reload(t)
    await t.see('[data-trace=R-7]','C-42-A2','已停止','已釋放 1 次')
    await t.see('[data-trace=R-8]','C-42-A3','首段 1 秒','已完成','已釋放 1 次')
    const d=await exported(t);t.equal('only operational fields',d.items.map(i=>[i.id,i.device,i.count,i.elapsedSeconds,'text' in i,'chunks' in i]),[['R-8','G1',5,5,false,false],['R-7','G1',1,2,false,false]])
    await t.trap('branch destination','[data-trace=R-8]','C-42-A3','C-42-A2')
  },
  async recover(t){
    await manual(t);await act(t,'load','M-B');await flag(t,'resolve','L-1')
    await t.see('.load-error','未切換服務');await select(t,'device','G1');await act(t,'load','M-B')
    await reload(t);await t.see('.load-error','載入中斷');await act(t,'late-load','L-2')
    await see(t,'服務 M-A / G0','候選 M-B / G1')
    await route(t,'chat');await act(t,'confirm','M-A');await send(t,'原對話');await act(t,'next','R-7');await act(t,'stop','R-7')
    await route(t,'threads');await act(t,'switch','C-43');await send(t,'新對話');await act(t,'next','R-8')
    await route(t,'resources');await flag(t,'late','R-7');await flag(t,'late','R-7')
    await t.see('[data-device=G0]','19 / 24 GiB');await t.see('[data-trace=R-7]','已釋放 1 次','忽略 2 段')
    await t.see('[data-trace=R-8]','C-43-A2','已收 1 段','快取 使用中')
    await flag(t,'branch','R-7');await t.wait('body[data-view=branches]');await t.see('[data-message=R-7]','已停止','收到問題。')
    t.equal('discard late content',(await t.get('[data-message=R-7]')).includes('遲到資料'),false)
  },
  async return(t){
    await manual(t);await route(t,'chat');await send(t,'待完成');await act(t,'next','R-7')
    await reload(t);await route(t,'running');await see(t,'生成快取 1 GiB')
    await act(t,'unload','M-A');await t.see('[role=alert]','R-7')
    await route(t,'requests');await act(t,'stop','R-7');await role(t,'viewer')
    await see(t,'已釋放 1 次');t.equal('private trace download',await t.p.locator(field('product-export')).count(),0)
    await route(t,'resources');await t.see('[data-device=G0]','18 / 24 GiB')
  }
}
export default {ai}
