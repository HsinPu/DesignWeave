import {act,field,see,select,route,role,exported,flag,reload} from './p7-shared.mjs'
async function start(t){
  await route(t,'output');await act(t,'queue');await t.click('#simulate')
  await route(t,'versions');await flag(t,'source');await t.wait('#match-media')
}
async function link(t,id){await select(t,'match-media',id);await flag(t,'link')}
async function file(t,n){return JSON.parse(await t.download(field('export','J-0'+n)))}
const cut={
  async normal(t){
    await start(t);await link(t,'M-16');await see(t,'V1-02 · M-16','V6-09')
    await route(t,'captions');await t.fill('#end','199');await act(t,'commit-caption','S-12')
    await flag(t,'at',198);await t.see('#spoken','一列車穿過海岸線')
    await flag(t,'at',199);t.equal('exclusive end',await t.loc('#spoken').textContent(),'')
    await route(t,'mixer');await t.fill('#volume-A2','-7');await act(t,'gain','A2')
    await act(t,'audio');await act(t,'play')
    await t.p.waitForFunction(()=>Number(document.querySelector('#jump').value)>199)
    await act(t,'play');await act(t,'queue');await route(t,'output');await flag(t,'at',199)
    const before=await file(t,1),after=await file(t,2)
    t.equal('past and present', [before,after].map(d=>[d.revision,d.mix.A2.db,d.captions[11].end]),[[1,-10,200],[4,-7,199]])
    const expected=before.clips.map(c=>c.m==='M-08'&&!before.locked.includes(c.track)?{...c,m:'M-16',proxy:c.m}:c)
    t.equal('only editable references',after.clips,expected)
    await t.see('[data-reference=基準]','M-08 第 399 幀','S-12');await t.see('[data-reference=目前]','M-16 第 399 幀','無字幕')
    await t.trap('source frame','[data-reference=目前]','399 幀','400 幀')
  },
  async recover(t){
    await start(t)
    for(const [id,msg] of [['M-24','幀率不同'],['M-09','總幀數不同'],['M-32','場記不符']]){
      await link(t,id);await see(t,msg,'V1-02 · M-08')
    }
    await link(t,'M-16');await route(t,'versions');await reload(t);await see(t,'目前 · v2')
    await act(t,'undo');await see(t,'目前 · v1','已重連 0 段')
    await act(t,'redo');await see(t,'目前 · v2');await route(t,'source')
    await flag(t,'locate','V1-02');await t.wait('body[data-view=inspector]');await t.see('#content','M-16 · 夏日潮聲')
  },
  async return(t){
    await start(t);await role(t,'reviewer')
    t.equal('reviewer cannot relink',await t.p.locator('#match-media').count(),0)
    await role(t,'captioner');await route(t,'captions');await t.fill('#end','201');await act(t,'commit-caption','S-12')
    await t.see('[role=alert]','重疊');await see(t,'[150, 200)')
    await t.fill('#end','198');await act(t,'commit-caption','S-12')
    const srt=await t.download(field('srt'));t.equal('frame to ms',srt.includes('00:00:06,000 --> 00:00:07,920'),true)
    await route(t,'output');await see(t,'基準 · v1','目前 · v2','S-12 [150, 198)')
  }
}
export default {cut}
