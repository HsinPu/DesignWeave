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
    const compare=document.createElement('dialog')
    compare.id='compare'
    compare.setAttribute('aria-labelledby','compare-title')
    compare.innerHTML=`<div class="compare-head row">
      <div class="heading"><small id="compare-count"></small><h2 id="compare-title" aria-live="polite"></h2></div>
      <div class="turn">
        ${action('previous',icon('back'),'icon','aria-label="上一個案例"')}
        ${action('next',icon('next'),'icon','aria-label="下一個案例"')}
        ${action('dismiss',icon('x'),'icon','aria-label="關閉對照" autofocus')}
      </div></div>
      <div class="row compare-tools"><div class="seg" role="group" aria-label="對照裝置">
        ${action('compare-desktop',icon('screen',16)+' 桌機')}
        ${action('compare-mobile',icon('phone',16)+' 手機')}
      </div><small>對照首屏，點圖看完整截圖</small></div>
      <div class="pair"></div>
      <div class="compare-end row"><p></p><a class="open-task">開始操作 ${icon('next',16)}</a></div>`
    document.body.append(compare)
    let cards=[],current=0,device='desktop'
    function showPair(){
      const row=cards[current]
      const brand=row.title.split('・')[0]
      const [width,height]=device==='desktop'?[1440,900]:[390,844]
      $('#compare-count').textContent=pad(current+1)+' / '+pad(cards.length)+'　'+row.group
      $('#compare-title').textContent=brand+' · '+row.task
      for(const button of compare.querySelectorAll('.turn button:not([data-cmd=dismiss])'))
        button.disabled=cards.length===1
      for(const button of compare.querySelectorAll('.seg button'))
        button.setAttribute('aria-pressed',String(button.dataset.cmd==='compare-'+device))
      const pair=$('#compare .pair')
      pair.dataset.size=device
      pair.innerHTML=['原版首頁','進階操作'].map((name,i)=>{
        const path=(i?'':'../')+'previews/'+row.id+'-'+device+'.webp'
        return `<figure><figcaption>${name}<small>${width} px</small></figcaption>
          <a href="${path}" target="_blank" rel="noopener" aria-label="${esc(brand)}${name}原圖，另開分頁">
            <img width="${width}" height="${height}" src="${path}" alt="${esc(brand)}${name}">
          </a></figure>`
      }).join('')
      $('#compare .compare-end p').textContent=row.pattern
      $('#compare .open-task').href=document.getElementById(row.id).querySelector('.visual').href
      compare.scrollTop=0
    }
    function openPair(id){
      current=cards.findIndex(row=>row.id===id)
      if(current<0)return
      device=size
      showPair()
      compare.showModal()
    }
    function turn(n){
      current=(current+n+cards.length)%cards.length
      showPair()
    }
    compare.addEventListener('keydown',event=>{
      if(event.ctrlKey||event.altKey||event.metaKey||!['ArrowLeft','ArrowRight'].includes(event.key))return
      event.preventDefault()
      if(cards.length>1)turn(event.key==='ArrowLeft'?-1:1)
    })
    compare.addEventListener('close',()=>{
      const button=document.getElementById(cards[current].id)?.querySelector('[data-cmd=compare]')
      button?.focus({preventScroll:true})
      button?.scrollIntoView({block:'nearest'})
    })
    function render(user=false){
      const filter=new URLSearchParams()
      if(group)filter.set('group',group)
      if(q)filter.set('q',q)
      if(size==='mobile')filter.set('size',size)
      if(user){
        // file: browsers may forbid changing the query through replaceState.
        try{history.replaceState(null,'',location.pathname+(filter.size?'?'+filter:'')+'#workspace')}catch{}
      }
      cards=entries.filter(r=>(!group||group===r.family)&&includes(normalize(
        [r.id,r.family,r.group,r.title,r.style,r.terms,r.task,r.action,r.recover,r.result,r.pattern,r.accept].join(' ')),normalize(q)))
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
          <details class="trial"><summary>試做情境 · ${esc(r.result)}</summary>
            <p>${esc(r.recover)}。</p><p><b>核對</b>　${esc(r.accept)}</p>
          </details>
          <div class="row launch"><a href="../${r.id}/index.html" aria-label="${esc(r.title)} 原站">原站 ${icon('out',14)}</a>
            ${action('compare','對照截圖','text-button',`aria-label="對照截圖 · ${esc(r.title)}" aria-haspopup="dialog"`)}
            <a href="${href}">開始操作 ${icon('next',16)}</a></div></div></article>`
      }).join(''):`<div class="panel empty stack"><h2>找不到相符的案例</h2><p>試著減少關鍵字，或改選其他系列。</p>${action('clear','清除篩選')}</div>`
    }
    $('.finder input').addEventListener('input',event=>{q=event.target.value;render(true)})
    document.addEventListener('click',event=>{
      const button=event.target.closest('button')
      if(!button)return
      const cmd=button.dataset.cmd
      if(cmd==='compare')return openPair(button.closest('article').id)
      if(cmd==='dismiss')return compare.close()
      if(cmd==='previous'||cmd==='next')return turn(cmd==='previous'?-1:1)
      if(cmd==='compare-desktop'||cmd==='compare-mobile'){
        device=cmd.slice(8)
        return showPair()
      }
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
    if(p.has('compare'))openPair(p.get('compare'))
    else if(selected?.classList.contains('case'))requestAnimationFrame(()=>{
      selected.scrollIntoView({block:'center'})
      selected.querySelector('.visual').focus({preventScroll:true})
    })
  }
})()
