(() => {
  'use strict'
  const {icon,esc,action,pad}=window.Studio
  const normalize=s=>s.normalize('NFKC').trim().toLowerCase().replaceAll('後臺','後台')
  const includes=(text,q)=>!q || q.split(/\s+/).every(word=>{
    if(!/^[a-z\d]/.test(word))return text.includes(word)
    return text.split(/[^a-z0-9-]+/).some(t=>t.startsWith(word))
  })
  window.Studio.gallery=(entries,id)=>{
    const $=key=>document.querySelector(key)
    const groups=[...new Map(entries.map(r=>[r.family,r.group])).entries()]
    const url=new URL(location.href)
    const p=url.searchParams
    let group=groups.some(([g])=>g===p.get('group'))?p.get('group'):''
    let q=p.get('q')?.slice(0,90)||''
    let size=p.get('size')==='mobile'?'mobile':'desktop'
    document.documentElement.dataset.mode='light'
    document.documentElement.style.colorScheme='light'
    $('#shell').innerHTML=`<header class="wrap mast"><a class="word" href="index.html">
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke-linecap="round" stroke-width="4" aria-hidden="true"><path stroke="var(--accent)" d="M4 8h5c8 0 9 20 17 20h6M4 16h4c6 0 8 17 16 17"/><path stroke="var(--ink)" d="M4 28h4c8 0 9-20 17-20h3M4 34h5m11-13 2-3c2-3 4-6 10-6"/></svg>DesignWeave</a>
      <a class="originals" href="../index.html">瀏覽原版圖鑑 ${icon('out',16)}</a></header>`
    $('#workspace').innerHTML=`<section class="intro">
      <div><small>DESIGNWEAVE　/　FIELD GUIDE</small>
      <h1>進階案例<span>${entries.length}</span></h1>
      <p>選一個畫面，試著改變條件，看看問題怎麼解決。</p></div>
      <label class="finder">${icon('search',22)}<input type="search" maxlength="90" placeholder="搜尋品牌、風格或操作" aria-label="搜尋案例" value="${esc(q)}"></label>
      </section>
      ${id!==null?'<p class="missing">找不到指定的案例。請從下方選取。</p>':''}
      <nav class="collections" aria-label="系列">
        ${[['','全部'],...groups].map(([key,label])=>action('group',label,'',`data-group="${key}"`)).join('')}
      </nav>
      <div class="selector row"><strong id="count" role="status"></strong>
      <div class="seg" aria-label="預覽裝置" role="group">
        ${action('desktop',icon('screen',17)+' 桌機')}${action('mobile',icon('phone',17)+' 手機')}
      </div></div>
      <section class="cards" aria-label="進階網站"></section>`
    $('#foot').innerHTML=`<footer class="wrap bottom"><div class="row"><strong>DesignWeave</strong><a href="#workspace">回到選單 ↑</a></div>
      <small>全部為本機示範。請使用虛構資料，重新整理後將清除紀錄。</small></footer>`
    function render(user=false){
      const filter=new URLSearchParams()
      if(group)filter.set('group',group)
      if(q)filter.set('q',q)
      if(size==='mobile')filter.set('size',size)
      if(user){
        // file: browsers may forbid changing the query through replaceState.
        try{history.replaceState(null,'',location.pathname+(filter.size?'?'+filter:'')+'#workspace')}catch{}
      }
      const cards=entries.filter(r=>(!group||group===r.family)&&includes(normalize(
        [r.id,r.family,r.group,r.title,r.style,r.terms,r.task,r.action,r.recover,r.result,r.pattern].join(' ')),normalize(q)))
      document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===group)))
      document.querySelectorAll('.selector button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmd===size)))
      $('#count').textContent=(groups.find(([key])=>key===group)?.[1]||'全部系列')+'　/　'+cards.length+' 案'
      const grid=$('.cards')
      grid.className='cards '+size
      grid.innerHTML=cards.length?cards.map((r,i)=>{
        const params=new URLSearchParams(filter)
        params.set('case',r.id)
        const href='index.html?'+esc(params.toString())
        return `<article id="${r.id}" class="case">
          <a class="visual" href="${href}" aria-label="開啟${esc(r.title)} · ${esc(r.task)}">
            <img width="${size==='desktop'?1440:390}" height="${size==='desktop'?900:844}" src="previews/${r.id}-${size}.webp" alt="${esc(r.task)}${size==='desktop'?'桌機':'手機'}預覽" ${i<4?'':'loading="lazy"'}>
          </a><div class="entry"><div class="row">
            <small>${pad(entries.indexOf(r)+1)}　/　${esc(r.group)} · ${esc(r.style)}</small>
            <span class="swatches" aria-hidden="true">${r.swatches.map(color=>`<i style="background:#${color}"></i>`).join('')}</span>
          </div><h2><a href="${href}">${esc(r.task)} ${icon('out',20)}</a></h2>
          <p>${esc(r.action)}</p>
          <div class="row launch"><a href="../${r.id}/index.html">${esc(r.title.split('・')[0])} 原站</a><a href="${href}">開始操作 ${icon('next',16)}</a></div></div></article>`
      }).join(''):`<div class="panel empty stack"><h2>找不到相符的案例</h2><p>試著減少關鍵字，或改選其他系列。</p>${action('clear','清除篩選')}</div>`
    }
    $('.finder input').addEventListener('input',event=>{q=event.target.value;render(true)})
    document.addEventListener('click',event=>{
      const button=event.target.closest('button')
      if(!button)return
      const cmd=button.dataset.cmd
      if(cmd==='group')group=button.dataset.group
      else if(cmd==='clear'){
        q=group=''
        $('.finder input').value=''
        $('.finder input').focus()
      }else if(['desktop','mobile'].includes(cmd))size=cmd
      render(true)
    })
    render()
    const selected=document.getElementById(location.hash.slice(1))
    if(selected?.classList.contains('case'))requestAnimationFrame(()=>{
      selected.scrollIntoView({block:'center'})
      selected.querySelector('.visual').focus({preventScroll:true})
    })
  }
})()
