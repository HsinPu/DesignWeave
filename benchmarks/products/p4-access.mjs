import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'
const cove={
  async normal(t){
    await task(t,'login:1');await t.pick('device',1);await t.review();await t.pick('days',1);await t.commit()
    await after(t,'stay','journey','W06','A7','K6')
    await t.see('#private','西嶼小屋');await press(t,'revoke:M3')
    await has(t,'journey','M3 已撤銷','家用電腦','個人筆電')
    await control(t,'journey','destination after device approval','外垵站','馬公港')
  },
  async recover(t){
    await task(t,'login:0');await t.pick('device',2);await t.repair('無法識別')
    await t.review();await t.pick('days',1);await fix(t,'共用裝置')
    await t.commit();await after(t,'stay','journey','C18','共用平板')
    await t.visit('home');await t.visit('stay')
    await t.see('#locked','請先登入');await task(t,'login');await t.see('main','已拒絕')
  },
  async return(t){
    await t.click('#fill');await t.click('#sign .primary');await t.see('#private','海灣別館')
    await press(t,'trip:1');await t.see('#private','西嶼小屋')
    await t.click('#out');await t.wait('#fill');await t.visit('stay')
    t.equal('trip after logout',await t.loc('#private').isHidden(),true)
    await t.see('#locked','先登入')
  }
}
const noToken=async(t,selector)=>t.equal('no practice code on '+selector,/(ORBIT|MINT|DUSK)-/.test(await t.get(selector)),false)
const keyring={
  async normal(t){
    await t.visit('verify');await t.click('#cancel');await t.visit('backup')
    await t.click('[data-code="MINT-83"]');await t.see('#session','備用碼')
    await has(t,'vault-log','2 組','名額 2');await noToken(t,block('vault-log'))
    await press(t,'end');await control(t,'vault-log','used quota','1 / 3 已用','2 / 3 已用')
  },
  async recover(t){
    for(const code of ['ORBIT-45','MINT-83','DUSK-67']){
      await t.visit('backup');await t.click('[data-code="'+code+'"]');await t.click('#lock');await t.wait('[data-page=home]')
    }
    await t.visit('backup');await t.click('[data-code="DUSK-67"]');await t.see('#result','已使用')
    await noToken(t,'#codes');await press(t,'recover');await press(t,'approve');await has(t,'allowance','仍需裝置確認')
    await t.visit('vault');await t.see('#session','已鎖定')
    await t.visit('verify');await t.click('#confirm');await has(t,'vault-log','3 / 3','身分審核完成')
  },
  async return(t){
    await t.work();await act(t,'abort');await act(t,'fill:0');await t.save()
    await t.see('ticket','1 / 3');await noToken(t,'ticket');await link(t,'vault');await t.click('#lock')
    await t.wait('[data-page=home]');await t.work();await t.pick('mode',1);await put(t,'code','ORBIT-45')
    await t.repair('使用過');await t.save();await t.see('ticket','2 / 3');await noToken(t,'ticket')
  }
}
const portal={
  async normal(t){
    await t.click('[data-org=north]');await task(t,'verify');await t.save()
    await after(t,'apps','desk','春季導覽','4 / 6');await press(t,'switch')
    await t.see('#tenant','橋川工程');await t.select('#who','guest');await t.click('#consent')
    t.equal('no previous organization',/春季|燙金|製作小組|工時/.test(await t.get(block('desk'))),false)
    await control(t,'desk','current team document','橋面配置 D-06','春季導覽')
  },
  async recover(t){
    await t.click('[data-org=arch]');await task(t,'verify');await act(t,'expire')
    await t.repair('受邀組織');await t.repair('到期')
    await t.pick('role',1);await act(t,'request');await t.reject('內部成員')
    await t.visit('guide');await has(t,'requests','北辰設計','專案清單','待審')
    await task(t,'resume');await t.repair('內部成員');await t.save();await after(t,'apps','desk','春季導覽')
  },
  async return(t){
    await t.work();await t.save();await link(t,'apps');await press(t,'view:0:2')
    await has(t,'desk','製作小組');await t.click('#exit');await t.wait('#org');await t.visit('apps')
    await t.see('#welcome','請先選擇組織')
    t.equal('shortcut retired',await t.loc(t.op('view:0:2')).count(),0)
  }
}
const enterPin=async(t,i,pin)=>{
  await t.click('[data-profile="'+i+'"]:visible')
  for(const a of pin)await t.click('#pad [data-key="'+a+'"]')
}
const hearth={
  async normal(t){
    await enterPin(t,1,'4242');await t.click('#next');await press(t,'tick');await press(t,'pause')
    await has(t,'family-time','25 分鐘');await enterPin(t,0,'1212')
    await t.see('#book','島上的鳥');await t.see('#page','1 / 3');await press(t,'pause')
    await enterPin(t,1,'4242');await t.see('#page','2 / 3');await control(t,'clock','per reader quota','25 分鐘','30 分鐘')
  },
  async recover(t){
    await t.work();await t.pick('reader',2);await t.pick('duration',30);await put(t,'pin','1357')
    await t.reject('剩下的閱讀時間');await act(t,'extend')
    await t.see('main','剩下 30 分鐘','已使用');await t.value(t.field('pin'),'')
    t.equal('one extension only',await t.loc(t.cmd('extend')).count(),0)
    await put(t,'pin','1357');await t.review();await t.pick('page',2);await t.commit()
    await link(t,'library');await t.see('#page','3 / 3');await press(t,'tick');await has(t,'clock','25 分鐘')
  },
  async return(t){
    await enterPin(t,2,'1357');await t.click('#next')
    for(let i=0;i<3;i++)await press(t,'tick')
    await has(t,'clock','已結束','0 分鐘')
    t.equal('locked on expiry',await t.loc('#books').isHidden(),true)
    await task(t,'more');await t.see('main','第 2 章');await t.pick('reader',1);await t.value(t.field('pin'),'')
  }
}
export default {cove,keyring,portal,hearth}
