import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

async function select({p,hit}){
  await p.selectOption('#dept','0')
  await p.selectOption('#state','待審')
  await p.click('#pick-F-018')
  await hit('next')
  await hit('next')
  await p.check('#pick-F-061')
}
async function reject({p}){
  await p.fill('#reason','缺少付款證明')
  await p.click('#process button[type=submit],#process button:not([type])')
}
export const cases={
  'admin-01':{
    fault:["if(op==='prev'||op==='next')s.page+=op==='next'?1:-1","if(op==='prev'||op==='next'){s.selected={};s.page+=op==='next'?1:-1}"],
    extra:['wrong-id','if(value)s.selected[d.id]??=d.v',"if(value)s.selected[d.id==='F-018'?'F-019':d.id]??=d.v"],
    async run(t,check){
      const {p,$,hit}=t
      await select(t)
      const summary=await $('.selection').innerText()
      check(summary.includes('F-018、F-061')&&summary.includes('4,880'))
      await hit('open','F-061')
      await $('body[data-view=detail]').waitFor()
      await hit('return')
      await p.waitForFunction(()=>document.activeElement.id==='open-F-061')
      assert.equal(await $('#dept').inputValue(),'0')
      assert.equal(await $('#state').inputValue(),'待審')
      assert.match(await $('.paging').innerText(),/第 3 \/ 4 頁/)
      assert.ok(await $('#pick-F-061').isChecked())
      await p.selectOption('#dept','1')
      await hit('stay')
      assert.equal(await $('.selection').innerText(),summary)
      await p.selectOption('#dept','1')
      await hit('change')
      assert.equal(await $('.selection').count(),0)
      assert.match(await $('.empty').innerText(),/沒有符合/)
    }
  },
  'admin-02':{
    fault:["log(s,d,'退回')","log(s,s.docs['F-019'],'退回')"],
    extra:['duplicate-return',"s.finished.push(id)","s.finished.push(id);if(id==='F-061')log(s,s.docs['F-018'],'退回')"],
    async run(t,check){
      const {p,$,hit,route}=t
      await reject(t)
      await t.mark('locked')
      assert.match(await $('#done').innerText(),/已退回 1 張.*F-018/)
      assert.match(await $('[data-doc=F-061]').innerText(),/上鎖中/)
      assert.equal(await $('#reason').inputValue(),'缺少付款證明')
      await p.reload()
      await hit('unlock','F-061')
      await reject(t)
      assert.match(await $('#done').innerText(),/已退回 2 張/)
      await route('history')
      const returns=await $('.trail li').filter({hasText:'退回'}).allTextContents()
      check(['F-018','F-061'].every(key=>returns.filter(x=>x.includes(key)).length===1)&&!returns.some(x=>x.includes('F-019')))
      await route('expenses')
      await p.fill('#find','F-019')
      assert.match(await $('[data-doc=F-019]').innerText(),/待審/)
    }
  },
  'admin-03':{
    fault:['}else if(s.snapshot.v!==d.v){','}else if(false){'],
    async run({p,$,hit},check){
      await p.fill('#note','需留存活動收據 <A>')
      await hit('update','F-072')
      await hit('approve','F-072')
      await p.waitForFunction(()=>document.body.dataset.view==='compare'||!!document.querySelector('.badge.ok'))
      check(await $('body').getAttribute('data-view')==='compare')
      const text=await $('.pair').innerText()
      assert.ok(['v4','v5','RC-2112','AD-5-F-072'].every(k=>text.includes(k)))
      const amounts=text.match(/NT\$ [\d,]+/g).map(v=>Number(v.slice(4).replaceAll(',','')))
      assert.equal(amounts[1]-amounts[0],480)
      await hit('detail')
      assert.equal(await $('#note').inputValue(),'需留存活動收據 <A>')
      assert.match(await $('main').innerText(),/v4/)
      await hit('compare')
      await hit('renew','F-072')
      await hit('approve','F-072')
      assert.match(await $('main').innerText(),/已核准/)
    }
  },
  'admin-04':{
    fault:[':d.owner===roleOf(role)))',':true))'],
    async run({p,$,hit,route,role},check){
      await hit('open','F-201')
      await $('body[data-view=detail]').waitFor()
      check((await $('main').innerText()).includes('此項目受限')&&await $('.receipt').count()===0)
      await route('receipt')
      assert.equal(await $('.receipt').count(),0)
      await role('auditor')
      assert.match(await $('.receipt').innerText(),/RC-2241/)
      await role('applicant')
      assert.doesNotMatch(await p.locator('body').innerText(),/RC-2241/)
      await route('history')
      await hit('open','F-003')
      await p.fill('#draft-amount','1570')
      await p.click('#draft button')
      assert.match(await $('main').innerText(),/1,570/)
      await role('reviewer')
      await route('history')
      await hit('open','F-012')
      await p.fill('#note','不可保留')
      await hit('approve','F-012')
      assert.match(await $('[role=alert]').innerText(),/不可自審/)
      await role('auditor')
      assert.equal(await $('#note').count(),0)
      await p.evaluate(()=>{location.hash='receipt/F-201'})
      await $('body[data-view=receipt]').waitFor()
      await role('reviewer')
      assert.equal(await $('.receipt').count(),0)
    }
  },
  'admin-05':{
    fault:['[e.key,e.id,units[e.unit],e.at,e.action,e.v]','[e.key,e.id,units[e.unit],e.at,e.action,e.v,e.unit]'],
    extra:['wrong-export-key','[e.key,e.id,units[e.unit],e.at,e.action,e.v]',"[e.key,'F-099',units[e.unit],e.at,e.action,e.v]"],
    async run({p,$,hit},check){
      let count=0
      p.on('download',()=>count++)
      await p.fill('#date','2026-12-16')
      await p.selectOption('#unit','0')
      await p.selectOption('#type','提交')
      await hit('snapshot')
      await hit('abort')
      assert.equal(count,0)
      assert.equal(await $('[data-do=download]').count(),0)
      await hit('snapshot')
      const [file]=await Promise.all([p.waitForEvent('download'),hit('download')])
      const csv=(await readFile(await file.path(),'utf8')).replace(/^\uFEFF/,'').trimEnd().split('\r\n').map(x=>x.split(','))
      check(csv.every(row=>row.length===6)&&csv.length===3&&csv[1][1]==='F-018'&&csv[2][1]==='F-019')
      assert.deepEqual(csv,[['稽核碼','單號','部門','時間 UTC+8','動作','版本'],
        ['R-179','F-018','台北','2026-12-16 10:51','提交','1'],['R-178','F-019','台北','2026-12-16 10:47','提交','2']])
      await p.fill('#date','2026-12-31')
      assert.equal(count,1)
      assert.ok(await $('[data-do=snapshot]').isDisabled())
      assert.equal(await $('tbody').count(),0)
    }
  }
}

export const stills={
  active:['admin-01',async t=>{
    await select(t)
    await t.p.evaluate(()=>{
      const chosen=document.querySelector('#open-F-061')
      chosen.scrollIntoView({block:'center',behavior:'instant'})
      // Align the first visible row under the sticky header after centering the selection.
      const rows=chosen.closest('.rows')
      const top=rows.querySelector('thead th').getBoundingClientRect().bottom
      const first=[...rows.querySelectorAll('tbody tr')].find(row=>row.getBoundingClientRect().bottom>top)
      rows.scrollTop+=Math.round(first.getBoundingClientRect().top-top)
    })
  }],
  error:['admin-02',reject]
}
