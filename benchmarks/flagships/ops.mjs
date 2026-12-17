import assert from 'node:assert/strict'

export const cases={
  'ops-01':{
    fault:["s.host=id\n      s.selected=","s.host='H-70'\n      s.selected="],
    async run({p,$,hit},check){
      await p.selectOption('#rack','R2')
      await p.selectOption('#sort','hot')
      await hit('next')
      await hit('host','H-07')
      await $('body[data-view=host]').waitFor()
      check((await $('h1').innerText()).includes('H-07 · R2'))
      await hit('back')
      await $('body[data-view=fleet]').waitFor()
      assert.equal(await $('#rack').inputValue(),'R2')
      assert.equal(await $('#sort').inputValue(),'hot')
      assert.match(await $('.pager').innerText(),/第 2 頁/)
      await p.waitForFunction(()=>document.activeElement.id==='host-H-07')
      await p.fill('#search','NONE')
      assert.equal(await $('.host-row').count(),0)
      await hit('clear')
      assert.equal(await $('button.host-row').count(),6)
    }
  },
  'ops-02':{
    fault:["g===1&&at===575)return null","g===1&&at===575)return 0"],
    async run({$,hit},check){
      await hit('window','1440')
      await hit('window','60')
      await hit('at','575')
      const left=await $('[data-card=G0]').innerText()
      const right=await $('[data-card=G1]').innerText()
      check(right.includes('缺樣')&&right.includes('09:30')&&!right.includes('0.0 GiB'))
      assert.match(left,/GiB/)
      assert.match(left,/09:35/)
      assert.match(await $('[data-time="09:35"]').innerText(),/缺樣/)
      await hit('flip')
      await hit('window','1440')
      assert.equal(await $('.sample').first().getAttribute('data-card'),'G1')
      assert.equal(await $('tbody tr').count(),288)
    }
  },
  'ops-03':{
    fault:["s.events.find(n=>n.id===id)","s.events.find(n=>n.id==='E-205')"],
    async run({p,$,hit,route,role,mark},check){
      await role('viewer')
      assert.ok(await $('[data-do=ack]').first().isDisabled())
      await role('duty')
      await p.check('#reject')
      await hit('ack','E-204')
      assert.equal(await $('[data-do=ack]').count(),6)
      assert.equal(await $('[role=alert]').count(),1)
      await mark('rejected')
      await hit('ack','E-204')
      const a=await $('[data-event=E-204]').innerText(),b=await $('[data-event=E-205]').innerText()
      check(a.includes('已確認')&&a.includes('87 °C')&&b.includes('未確認')&&b.includes('84 °C'))
      assert.equal(await $('[data-do=ack]').count(),5)
      await p.reload()
      assert.equal(await $('[data-do=ack][data-id=E-204]').count(),0)
      await route('log')
      assert.equal(await $('.timeline li').count(),1)
      assert.match(await $('.timeline').innerText(),/E-204 · H-07 \/ G0/)
    }
  },
  'ops-04':{
    fault:['s.history[id][t]=[6.2,8.4]','s.history[id][t]=[6.2,8.4];s.paused[id]=t'],
    async run({$,hit},check){
      await hit('pause','H-07')
      await hit('tick','15')
      assert.match(await $('.badge').innerText(),/過期/)
      assert.match(await $('#latest').innerText(),/10:00/)
      await hit('pause','H-07')
      const before=await $('#latest').innerText()
      await hit('late','H-07')
      check((await $('#latest').innerText())===before&&before.startsWith('10:15'))
      assert.match(await $('tbody').innerText(),/延遲補送/)
    }
  },
  'ops-05':{
    fault:['w.host===id&&t>=w.start','t>=w.start'],
    async run({p,$,hit,route,role},check){
      await p.click('#plan button')
      check((await $('main').innerText()).includes('H-01 開啟')&&(await $('main').innerText()).includes('H-07 暫停'))
      await p.click('#plan button')
      assert.match(await $('#conflict').innerText(),/M-1 .*重疊/)
      await route('log')
      await p.fill('#note','轉交晚班 <測試>')
      await p.click('#handoff button')
      await route('maintenance')
      await hit('cancel','M-1')
      assert.match(await $('main').innerText(),/H-07 開啟/)
      await role('viewer')
      assert.equal(await $('#plan').count(),0)
      await route('log')
      assert.match(await $('.timeline').innerText(),/轉交晚班 <測試>/)
      assert.equal(await $('.timeline li').count(),3)
    }
  }
}

export const stills={
  active:['ops-02',async({hit})=>hit('at','575')],
  error:['ops-03',async({p,hit})=>{await p.check('#reject');await hit('ack','E-204')}]
}
