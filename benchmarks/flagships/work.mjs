import assert from 'node:assert/strict'
const ids=async ($,l)=>$('.l'+l+' [data-card]').evaluateAll(el=>el.map(e=>e.dataset.card))
const reset=async({hit,p,$})=>{
  const theme=await $('body').getAttribute('data-theme'),palette=await $('body').getAttribute('data-palette')
  await p.click('.lab-btn');await hit('reset');await $('#lab').waitFor({state:'hidden'})
  // The dialog closes before hashchange redraws the board in a fresh session.
  await $('.l0 [data-card=W-12]').waitFor()
  assert.deepEqual(await ids($,0),['W-12','W-09','W-31'])
  assert.deepEqual(await ids($,1),['W-05'])
  if(theme!==await $('body').getAttribute('data-theme'))await hit('theme')
  if(palette){
    await p.click('.lab-btn')
    await p.selectOption('#palette',palette)
    await hit('dismiss')
  }
}
const keyboard=async({p,hit})=>{
  await p.focus('#open-W-12')
  await p.keyboard.press('m')
  await p.selectOption('#destination','1')
  await p.selectOption('#after','W-05')
  await p.press('#confirm-move','Enter')
}
async function remote({p,hit}){
  await p.fill('#note','待確認的文案\n保留第二行')
  await hit('stage','W-31')
  await hit('remote','W-31')
}
export const cases={
  'work-01':{
    fault:['bucket(s,0).push(id)','bucket(s,0).push(id,id)'],
    async run({p,$,hit,route},check){
      await hit('add')
      await p.fill('#description','保留現況')
      await p.click('#create-form button.primary')
      assert.equal(await $('#description').inputValue(),'保留現況')
      assert.equal(await $('[role=alert]').count(),1)
      await hit('cancel-add')
      assert.equal(await $('[data-record=W-481]').count(),0)
      await hit('add')
      await p.fill('#new-title','整理流程 <測試>')
      await p.selectOption('#assignee','4')
      await p.click('#create-form button.primary')
      await $('body[data-view=issue]').waitFor()
      assert.match(await $('main').innerText(),/W-481/)
      await hit('return')
      await $('body[data-view=list]').waitFor()
      check(await $('[data-record=W-481]').count()===1)
      await p.waitForFunction(()=>document.activeElement.id==='open-W-481')
      assert.equal(await $('#owner').inputValue(),'4')
      assert.equal(await $('#cycle').inputValue(),'4')
      assert.match(await $('#open-W-481').innerText(),/整理流程 <測試>/)
      await route('people')
      assert.match(await $('[data-member="4"]').innerText(),/4 項/)
      assert.equal(await $('[data-member="4"] [data-id=W-481]').count(),1)
    }
  },
  'work-02':{
    fault:['class="workrow" data-record="${d.id}" data-status="${d.l}"','class="workrow" data-record="${d.id}" data-status="${d.id==="W-12"?0:d.l}"'],
    extra:['wrong-drop',"next.splice(after==='first'?0:next.indexOf(after)+1,0,d.id)","next.splice(0,0,d.id)"],
    async run(t,check){
      const {p,$,hit,route}=t
      if(p.viewportSize().width>=720){
        await p.dragAndDrop('[data-card=W-12]','[data-card=W-05]')
        check((await ids($,1)).join()==='W-05,W-12')
        await reset(t)
      }
      await keyboard(t)
      check((await ids($,1)).join()==='W-05,W-12')
      await p.waitForFunction(()=>document.activeElement.id==='open-W-12')
      assert.match(await $('.sprint-limit').innerText(),/2\/2/)
      for(const view of ['list','cycle']){
        await route(view)
        check(await $('[data-status="1"]').count()===2)
        assert.equal(await $('[data-record=W-12][data-status="1"]').count(),1)
      }
      await route('board')
      await hit('undo')
      assert.deepEqual(await ids($,0),['W-12','W-09','W-31'])
    }
  },
  'work-03':{
    fault:['target.length>=cap(s,c)','target.length>cap(s,c)'],
    async run({p,$,hit,role},check){
      const original=await ids($,0)
      await hit('move','W-09')
      await p.click('#confirm-move')
      check((await ids($,0)).join()===original.join()&&await $('[role=alert]').count()===1)
      assert.match(await $('[role=alert]').innerText(),/容量已滿/)
      await role('lead')
      await p.fill('#limit','3')
      await hit('limit')
      await role('member')
      await hit('retry','W-09')
      assert.deepEqual(await ids($,1),['W-05','W-12','W-09'])
      assert.equal(await $('[data-card=W-09]').count(),1)
      await role('guest')
      assert.equal(await $('#limit,[data-do=move]').count(),0)
    }
  },
  'work-04':{
    fault:["relocate(s,d,4,d.c,'first')","relocate(s,d,4,d.c,'first');bucket(s,0).push(d.id)"],
    extra:['wrong-lane',"relocate(s,d,4,d.c,'first')","relocate(s,d,2,d.c,'first')"],
    async run(t,check){
      const {p,$,route}=t
      await remote(t)
      await t.mark('conflict')
      check((await $('[role=alert]').innerText()).includes('封存'))
      assert.equal(await $('#note').inputValue(),'待確認的文案\n保留第二行')
      await p.reload()
      assert.equal(await $('#note').inputValue(),'待確認的文案\n保留第二行')
      for(const v of ['cycle','schedule','list']){
        await route(v)
        check(await $('[data-record=W-31]').count()===1)
        assert.equal(await $('[data-record=W-31]').getAttribute('data-status'),'4')
        assert.equal(await $('[data-record]').count(),10)
      }
    }
  },
  'work-05':{
    fault:['const c=d.c+1','const c=d.c+2'],
    extra:['wrong-project',"s.p=p;s.c=c;s.lane=0","s.p=0;s.c=c;s.lane=0"],
    async run({p,$,hit,route,role},check){
      await p.selectOption('#owner','4')
      await p.selectOption('#state','open')
      await p.selectOption('#sort','id')
      await hit('save')
      await hit('open','W-22')
      await hit('defer','W-22')
      await route('saved')
      await p.click('[href="#list/V-1"]')
      await $('body[data-view=list]').waitFor()
      check(await $('#project').inputValue()==='1'&&await $('#owner').inputValue()==='4')
      assert.equal(await $('#sort').inputValue(),'id')
      assert.equal(await $('#state').inputValue(),'open')
      assert.equal(await $('[data-record=W-22]').count(),0)
      assert.deepEqual(await $('[data-record]').evaluateAll(a=>a.map(e=>e.dataset.record)),['W-12','W-31'])
      await route('cycle')
      assert.match(await $('[data-do=sprint][data-id="4"]').innerText(),/9 項/)
      check((await $('[data-do=sprint][data-id="5"]').innerText()).includes('11 項'))
      await hit('sprint','5')
      assert.equal(await $('[data-record=W-22]').count(),1)
      await route('saved')
      await role('guest')
      assert.equal(await $('[data-saved]').count(),0)
    }
  }
}

export const stills={
  active:['work-02',keyboard],
  error:['work-04',remote]
}
