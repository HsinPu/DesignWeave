import assert from 'node:assert/strict'
const panel=async({$,hit})=>{if(!await $('#choice').isVisible())await hit('panel')}
async function failLoad(t){
  const {p,$,hit}=t
  await p.fill('#draft','先保留這段\n不要自動送出')
  await panel(t)
  await p.selectOption('#choice','M-B')
  await hit('load','M-B')
  await $('.load-error').waitFor()
}
async function three({p,$,hit}){
  await p.fill('#draft','比較兩種部署方式')
  await p.click('#send-now')
  for(let i=0;i<3;i++)await hit('next','R-7')
  assert.match(await $('[data-message=R-7]').innerText(),/3 段/)
}
export const cases={
  'ai-01':{
    fault:["job.state!=='下載中'||s.downloads.find","s.downloads.find"],
    async run({$,hit,route},check){
      await hit('download','M-C')
      await hit('break','D-1')
      assert.match(await $('[data-job=D-1]').innerText(),/42%/)
      await hit('cancel','D-1')
      await hit('old','D-1')
      check((await $('[data-job=D-1]').innerText()).includes('已取消')&&(await $('#free').innerText()).includes('84 GiB'))
      await hit('again','D-1')
      await hit('finish','D-2')
      await hit('old','D-1')
      assert.match(await $('#free').innerText(),/80 GiB/)
      assert.equal(await $('[data-job]').count(),2)
      assert.match(await $('[data-job=D-2]').innerText(),/已下載 · 尚未載入/)
      await route('library')
      assert.equal(await $('[data-model=M-C]').count(),1)
      await route('running')
      assert.equal(await $('[data-instance=M-C]').count(),0)
    }
  },
  'ai-02':{
    fault:["if(!s.loading||req.id!==s.loading.id||req.model!==s.choice||req.device!==s.device)return false",
      "if(late){s.active=req.model;return true}"],
    async run(t,check){
      const {p,$,hit,route}=t
      await $('#messages').evaluate(el=>{el.scrollTop=36})
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      const top=await $('#messages').evaluate(el=>el.scrollTop)
      await failLoad(t)
      await t.mark('out-of-memory')
      assert.match(await $('.load-error').innerText(),/G0 只剩 6 GiB.*M-B 需要 10 GiB/)
      assert.equal(await $('#send-now').count(),0)
      await panel(t)
      assert.match(await $('[data-device=G0]').innerText(),/18\s*\/ 24 GiB/)
      await hit('late-load','L-1')
      check((await $('.destination').innerText()).includes('服務中 M-A'))
      assert.equal(await $('#draft').inputValue(),'先保留這段\n不要自動送出')
      assert.equal(await $('#messages').evaluate(el=>el.scrollTop),top)
      assert.equal(await $('[data-message=C-42-A2]').count(),1)
      await hit('confirm','M-A')
      assert.match(await $('.destination').innerText(),/下一則送往 M-A/)
      await route('requests')
      assert.equal(await $('[data-request]').count(),0)
      await route('chat')
      assert.equal(await $('#draft').inputValue(),'先保留這段\n不要自動送出')
      await p.click('#send-now')
      assert.equal(await $('[data-message=R-7]').count(),1)
      await route('requests')
      assert.equal(await $('[data-request]').count(),1)
      assert.match(await $('[data-request=R-7]').innerText(),/R-7 · M-A/)
    }
  },
  'ai-03':{
    fault:["!r||r.state!=='生成中'||r.to!==packet.to","!r||r.to!==packet.to"],
    async run(t,check){
      const {p,$,hit,route}=t
      await three(t)
      await hit('stop','R-7')
      await route('threads')
      await hit('switch','C-43')
      await p.fill('#draft','另一個對話')
      await p.click('#send-now')
      await hit('next','R-8')
      await hit('late','R-7')
      assert.equal(await $('[data-message=R-7]').count(),0)
      assert.doesNotMatch(await $('[data-message=R-8]').innerText(),/遲到資料/)
      await route('requests')
      const r7=await $('[data-request=R-7]').innerText(),r8=await $('[data-request=R-8]').innerText()
      check(r7.includes('已停止')&&r7.includes('3 段')&&!r7.includes('遲到資料')&&r8.includes('C-43')&&r8.includes('1 段'))
      await route('threads')
      await hit('switch','C-42')
      await hit('retry','R-7')
      assert.equal(await $('[data-message=R-9]').count(),1)
      assert.equal(await $('[data-message=R-8]').count(),0)
    }
  },
  'ai-04':{
    fault:["這是本機的合成回答。',follow:[]","這是本機的合成回答。',follow:t.answers[0].follow"],
    async run({p,$,hit,route},check){
      await hit('answer','C-42-A1')
      assert.match(await $('main').innerText(),/第一版後續/)
      await hit('regen','C-42-Q2')
      await route('threads')
      await hit('switch','C-42')
      await $('body[data-view=chat]').waitFor()
      await p.reload()
      check(await $('[data-message=C-42-A3]').getAttribute('data-parent')==='C-42-Q2'&&await $('[data-message=C-42-5]').count()===0)
      assert.match(await $('.branches').innerText(),/3 \/ 3/)
      for(const num of [1,2,3]){
        await hit('answer','C-42-A'+num)
        assert.equal(await $('[data-message=C-42-A'+num+']').getAttribute('data-parent'),'C-42-Q2')
        assert.equal(await $('[data-message=C-42-5]').count(),num===1?1:0)
      }
    }
  },
  'ai-05':{
    fault:['s.running.filter(x=>x.id!==id)','s.running.filter(x=>x.id===id)'],
    async run({p,$,hit,route,role},check){
      await hit('unload','M-A')
      assert.match(await $('[role=alert]').innerText(),/R-7 · C-42/)
      assert.equal(await $('[data-do=release]').count(),0)
      await hit('keep')
      await route('requests')
      await hit('stop','R-7')
      await route('running')
      await hit('unload','M-A')
      await hit('release','M-A')
      check(await $('[data-instance=M-D]').count()===1&&await $('[data-instance=M-A]').count()===0)
      await route('resources')
      assert.match(await $('[data-device=G0]').innerText(),/6\s*\/ 24 GiB/)
      assert.match(await $('[data-device=G1]').innerText(),/10\s*\/ 24 GiB/)
      await route('library')
      assert.match(await $('[data-model=M-A]').innerText(),/尚未載入/)
      await role('viewer')
      await p.evaluate(()=>{location.hash='running'})
      await $('body[data-view=running]').waitFor()
      assert.equal(await $('[data-do=unload],[data-do=release]').count(),0)
      await route('chat')
      assert.equal(await $('#send-now').count(),0)
      assert.match(await $('[data-message=R-7]').innerText(),/已停止/)
    }
  }
}

export const stills={
  active:['ai-03',three],
  error:['ai-02',failLoad]
}
