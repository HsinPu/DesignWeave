(function browser(){
  const root=document.documentElement
  const chapters=document.querySelector('.chapters')
  const fold=show=>{
    chapters.setAttribute('aria-expanded',String(show))
    chapters.textContent=show?'收合　−':'目錄　＋'
    document.querySelector('.rail').classList.toggle('expanded',show)
  }
  chapters.onclick=()=>fold(chapters.getAttribute('aria-expanded')!=='true')
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&chapters.getAttribute('aria-expanded')==='true'){fold(false);chapters.focus()}
  })
  document.querySelector('[data-print]').onclick=()=>window.print()
  document.querySelector('[data-theme-switch]').onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light'}
  const book=document.querySelector('.rule-book')
  if(book){
    const search=book.querySelector('input'),priority=book.querySelector('select')
    const rows=[...book.querySelectorAll('article')]
    function apply(){
      const q=search.value.trim().toLowerCase()
      for(const row of rows)row.hidden=!row.textContent.toLowerCase().includes(q)||!!priority.value&&row.dataset.priority!==priority.value
      const n=rows.filter(row=>!row.hidden).length
      book.querySelector('[data-total]').textContent='顯示 '+n+' / '+rows.length+' 條'
      book.querySelector('.empty').hidden=!!n
    }
    const reset=()=>{search.value=priority.value='';apply()}
    search.oninput=priority.onchange=apply
    book.querySelector('[data-reset-filter]').onclick=()=>{reset();search.focus()}
    addEventListener('hashchange',()=>{
      const row=document.getElementById(location.hash.slice(1))
      if(row?.matches('.spec-rule[hidden]')){reset();row.scrollIntoView()}
    })
    addEventListener('beforeprint',()=>{
      for(const row of rows)row.hidden=false
      book.querySelector('.empty').hidden=true
    })
    addEventListener('afterprint',apply)
    apply()
  }
  const area=document.querySelector('[data-filter]')
  const filters=area?.querySelector('input')
  const records=[...document.querySelectorAll('[data-filter] details[data-result]')]
  function showTarget(){
    const el=document.getElementById(location.hash.slice(1))
    if(el?.matches('details')){
      if(el.hidden)area.querySelector('[data-clear]').click()
      el.open=true
      el.scrollIntoView({block:'start'})
    }
  }
  if(filters){
    const select=area.querySelector('select')
    const toggle=area.querySelector('[data-expand]')
    const visible=()=>records.filter(r=>!r.hidden)
    const caption=()=>{toggle.textContent=visible().every(r=>r.open)?'收合全部':'展開全部'}
    function apply(){
      const query=filters.value.trim().toLowerCase()
      for(const row of records)row.hidden=!!((select.value&&row.dataset.result!==select.value)||!row.textContent.toLowerCase().includes(query))
      const count=visible().length
      area.querySelector('[data-count]').textContent='顯示 '+count+' / '+records.length+' 筆'
      area.querySelector('.empty').hidden=!!count
      area.querySelector('.matrix').hidden=!count
      toggle.disabled=!count
      caption()
    }
    filters.oninput=select.onchange=apply
    area.querySelector('[data-clear]').onclick=()=>{filters.value=select.value='';apply();filters.focus()}
    toggle.onclick=()=>{
      const open=visible().some(r=>!r.open)
      for(const row of visible())row.open=open
      caption()
    }
    for(const row of records)row.ontoggle=caption
    apply()
  }
  addEventListener('hashchange',showTarget)
  showTarget()
  let restore
  addEventListener('beforeprint',()=>{
    const sections=[...document.querySelectorAll('details,.matrix,[data-filter] .empty')]
    if(!restore)restore=sections.map(node=>[node,node.hidden,node.open])
    for(const node of sections){
      node.hidden=node.classList.contains('empty')&&records.length>0
      if(node.matches('details'))node.open=true
    }
  })
  addEventListener('afterprint',()=>{
    for(const [node,hidden,open] of restore||[]){node.hidden=hidden;if(open!==undefined)node.open=open}
    restore=null
  })
})()
;(function interact(){
  for(const region of document.querySelectorAll('[data-prototype]')){
    const buttons=[...region.querySelectorAll('[data-pick]')]
    const notes=[...region.querySelectorAll('[data-for]')]
    const output=region.querySelector('output')
    function pick(button){
      region.classList.toggle('inspecting',!!button)
      for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
      for(const note of notes)note.hidden=!!button&&note.dataset.for!==button.dataset.pick
      region.querySelector('[data-none]').hidden=notes.some(n=>!n.hidden)
      if(output)output.textContent=button?'檢視狀態　'+button.lastElementChild.firstChild.textContent:'請選擇狀態。'
    }
    for(const b of buttons)b.onclick=()=>pick(b)
    const all=region.querySelector('[data-all]')
    if(all)all.onclick=()=>pick(null)

  }
  for(const flow of document.querySelectorAll('[data-flow]')){
    const edges=[...flow.querySelectorAll('[data-edge]')].map(row=>({
      from:row.children[1].textContent,event:row.children[2].textContent,to:row.children[3].textContent,row
    }))
    const modes=flow.querySelectorAll('[data-mode]')
    const panels=flow.querySelectorAll('[data-mode-panel]')
    for(const toggle of modes)toggle.onclick=()=>{
      for(const item of modes)item.setAttribute('aria-pressed',String(item===toggle))
      for(const panel of panels)panel.hidden=panel.dataset.modePanel!==toggle.dataset.mode
    }
    if(modes.length){
      addEventListener('beforeprint',()=>{for(const panel of panels)panel.hidden=false})
      addEventListener('afterprint',()=>flow.querySelector('[data-mode][aria-pressed="true"]').click())
    }
    const zoom=flow.querySelector('[data-zoom]')
    if(zoom)zoom.onclick=()=>{
      const area=flow.querySelector('.diagram-scroll')
      const on=area.classList.toggle('zoomed')
      zoom.setAttribute('aria-pressed',String(on))
      zoom.textContent=on?'縮回全圖':'放大圖表'
      if(on)area.setAttribute('tabindex','0')
      else{area.removeAttribute('tabindex');area.scrollLeft=0}
    }
    const nodes=flow.querySelectorAll('[data-state]')
    const routes=flow.querySelectorAll('[data-route]')
    const actions=flow.querySelector('[data-actions]')
    const trail=flow.querySelector('[data-trail]')
    function visit(path,focus=false){
      const current=path.at(-1)
      flow.querySelector('[data-current]').textContent=current
      trail.textContent=path.slice(-8).join(' → ')
      for(const node of nodes)node.dataset.active=String(node.dataset.state===current)
      for(const route of routes)route.dataset.active=String(edges[Number(route.dataset.route)].from===current)
      actions.replaceChildren()
      for(const edge of edges){
        edge.row.dataset.active=String(edge.from===current)
        if(edge.from!==current)continue
        const b=document.createElement('button')
        b.type='button'
        b.textContent=edge.row.firstElementChild.textContent+'　'+edge.event+' → '+edge.to
        b.onclick=()=>visit([...path.slice(-7),edge.to],true)
        actions.append(b)
      }
      if(!actions.children.length)actions.textContent='已到達此路徑的終點。'
      if(focus)(actions.firstElementChild||flow.querySelector('[data-reset]')).focus({preventScroll:true})
    }
    flow.querySelector('[data-reset]').onclick=()=>visit([edges[0].from],true)
    visit([edges[0].from])
  }
  const editor=document.querySelector('[data-editor]')
  if(!editor)return
  const original=JSON.parse(editor.querySelector('[data-doc]').textContent)
  const draft=structuredClone(original)
  const choose=editor.querySelector('[data-choose]')
  const inputs=editor.querySelectorAll('[data-field]')
  const download=editor.querySelector('[data-export]')
  const current=()=>draft.requirements.find(r=>r.id===choose.value)
  const summary=editor.querySelector('[data-dirty]')
  const next=original.version.split('.').map(Number)
  let carry=true
  for(let i=2;i>=0&&carry;i--){
    if(next[i]<99999999){next[i]++;carry=false}else next[i]=0
  }
  function sync(){
    const r=current()
    for(const out of editor.querySelectorAll('[data-out]'))out.textContent=r[out.dataset.out]
    const dirty=draft.requirements.filter((item,i)=>JSON.stringify(item)!==JSON.stringify(original.requirements[i]))
    const invalid=draft.requirements.filter(item=>!item.title.trim()||!item.rule.trim())
    summary.textContent=invalid.length?'請填寫 '+invalid.map(r=>r.id).join('、')+' 的名稱與行為。':'已修改 '+dirty.length+' 條，尚未套用至原始文件。'
    if(carry)summary.textContent='版本已達上限，請先建立新的文件系列。'
    download.disabled=carry||!!invalid.length||!dirty.length
    const preview=editor.querySelector('[data-edits]')
    preview.replaceChildren()
    for(const item of draft.requirements){
      const p=document.createElement('p')
      p.textContent=item.id+' · '+item.title+'　'+item.rule
      preview.append(p)
    }
  }
  function load(){
    const r=current()
    for(const input of inputs)input.value=r[input.dataset.field]
    for(const info of editor.querySelectorAll('[data-trace]'))info.hidden=info.dataset.trace!==r.id
    const cross=editor.querySelector('[data-cross]')
    cross.replaceChildren()
    for(const a of draft.acceptance.filter(v=>v.requirements.includes(r.id))){
      const p=document.createElement('p')
      const link=document.createElement('a')
      link.href='acceptance.html#'+a.id
      link.className='id'
      link.textContent=a.id
      p.append(link,'　'+a.then)
      cross.append(p)
    }
    if(!cross.children.length)cross.textContent='尚未連結驗收條件。'
    sync()
  }
  for(const input of inputs)input.oninput=()=>{
    const r=current()
    r[input.dataset.field]=input.value
    choose.selectedOptions[0].textContent=r.id+' · '+r.title
    sync()
  }
  choose.onchange=load
  editor.querySelector('[data-discard]').onclick=()=>{
    const i=choose.selectedIndex
    draft.requirements[i]=structuredClone(original.requirements[i])
    choose.options[i].textContent=current().id+' · '+current().title
    load()
  }
  download.onclick=()=>{
    const output={...draft,phase:'draft',version:next.join('.')}
    const url=URL.createObjectURL(new Blob([JSON.stringify(output,null,2)+'\n'],{type:'application/json'}))
    const link=document.createElement('a')
    link.download=original.id+'-draft.json'
    link.href=url
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1500)
  }
  load()
})()
;(function contractBrowser(){
  const exportButton=document.querySelector('[data-oas]')
  if(!exportButton)return
  exportButton.onclick=()=>{
    const source=JSON.parse(document.querySelector('[data-openapi]').textContent)
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(source,null,2)+'\n'],{type:'application/json'}))
    link.download=exportButton.dataset.oas+'-openapi.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1500)
  }
  for(const op of document.querySelectorAll('article.api')){
    const picker=op.querySelector('[data-response]')
    if(!picker)continue
    const variants=[...op.querySelectorAll('[data-variant]')]
    const status=op.querySelector('[data-copy-status]')
    const choose=()=>{
      for(const panel of variants)panel.hidden=Number(panel.dataset.variant)!==picker.selectedIndex
      status.textContent=''
    }
    picker.onchange=choose
    for(const error of op.querySelectorAll('[data-error]'))error.onclick=()=>{
      picker.selectedIndex=Number(error.dataset.error)
      choose()
      picker.focus({preventScroll:true})
      picker.scrollIntoView({block:'center'})
    }
    function follow(){
      const row=document.getElementById(location.hash.slice(1))
      if(!row||!variants.includes(row))return
      picker.selectedIndex=Number(row.dataset.variant)
      choose()
      picker.scrollIntoView({block:'center'})
    }
    addEventListener('hashchange',follow)
    follow()
    for(const button of op.querySelectorAll('[data-copy]'))button.onclick=async()=>{
      const code=button.closest('.sample').querySelector('code')
      try{
        await navigator.clipboard.writeText(code.textContent)
        status.textContent='已複製'+button.previousElementSibling.textContent+'。'
      }catch{
        const range=document.createRange()
        range.selectNodeContents(code)
        const selection=window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        status.textContent='已選取內容，請用系統複製指令。'
      }
    }
    addEventListener('beforeprint',()=>{for(const panel of variants)panel.hidden=false})
    addEventListener('afterprint',choose)
  }
})()
;(function processBrowser(){
  for(const holder of document.querySelectorAll('[data-procedure]')){
    const flow=holder.closest('[data-flow]')
    const graph=holder.querySelector('.pc-wide')
    const back=holder.querySelector('[data-prev]')
    const restart=holder.querySelector('[data-restart]')
    const note=holder.querySelector('.pc-current')
    const records=[...holder.querySelectorAll('[data-point]')]
    const lookup=new Map(records.map(r=>[r.dataset.point,r]))
    const start=records[0].dataset.point
    let trail=[]
    const modes=[...flow.querySelectorAll('[data-mode]')]
    function show(path,focus=false){
      trail=path.slice(-32)
      const id=trail.at(-1),record=lookup.get(id)
      for(const n of holder.querySelectorAll('[data-pick-node]'))n.dataset.mark=n.dataset.pickNode===id?'active':trail.includes(n.dataset.pickNode)?'visited':''
      const passage=new Set(trail.slice(1).map((item,i)=>trail[i]+' '+item))
      for(const edge of holder.querySelectorAll('[data-pair]'))edge.classList.toggle('traversed',passage.has(edge.dataset.pair))
      const selected=record.cloneNode(true)
      selected.removeAttribute('id')
      selected.removeAttribute('data-point')
      const label=selected.querySelector('[data-pick-node]')
      label.replaceWith(label.textContent)
      note.replaceChildren(...selected.childNodes)
      holder.querySelector('output').textContent=trail.slice(-9).join(' → ')
      back.disabled=trail.length<2
      if(focus)(note.querySelector('[data-follow]')||restart).focus({preventScroll:true})
    }
    function reveal(){
      const node=records.find(r=>r.id===location.hash.slice(1))
      const toggle=modes.find(button=>location.hash==='#'+flow.id+'-'+button.dataset.mode)
      if(!node&&!toggle)return
      ;(toggle||modes.find(button=>button.dataset.mode==='process')).click()
      if(node)show([node.dataset.point])
      const target=node&&getComputedStyle(holder.querySelector('.pc-board')).gridTemplateColumns.split(' ').length===1?note:flow
      target.scrollIntoView({block:target===note?'center':'start'})
    }
    function bringIntoView(){
      const focus=note.getBoundingClientRect()
      if(focus.top<0||focus.bottom>innerHeight)note.scrollIntoView({block:'center'})
    }
    holder.addEventListener('click',event=>{
      const a=event.target.closest('[data-pick-node],[data-follow]')
      if(!a||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
      event.preventDefault()
      const {pickNode,follow}=a.dataset
      const base=a.closest('[data-point]')?.dataset.point
      show(pickNode?[pickNode]:[...(base&&base!==trail.at(-1)?[base]:trail),follow],true)
      bringIntoView()
    })
    back.onclick=()=>{if(trail.length>1)show(trail.slice(0,-1),true)}
    restart.onclick=()=>show([start],true)
    holder.querySelector('[data-ledger]').onclick=()=>{
      const title=holder.querySelector('.pc-ledger>h3')
      title.focus()
      title.scrollIntoView({block:'start'})
    }
    holder.querySelector('[data-svg]').onclick=()=>{
      const copy=graph.cloneNode(true)
      const originals=graph.querySelectorAll('*')
      const elements=copy.querySelectorAll('*')
      for(const [i,node] of elements.entries()){
        const style=getComputedStyle(originals[i])
        const attrs=['color','fill','stroke','stroke-width','stroke-dasharray','text-anchor','font-size','font-weight','font-family']
        for(const name of attrs)node.setAttribute(name,style.getPropertyValue(name))
        node.removeAttribute('href')
      }
      const first=copy.querySelector('g,a')
      const rect=document.createElementNS('http://www.w3.org/2000/svg','rect')
      rect.setAttribute('width','100%')
      rect.setAttribute('height','100%')
      rect.setAttribute('fill',getComputedStyle(graph.parentElement).backgroundColor)
      copy.insertBefore(rect,first)
      copy.setAttribute('width',graph.viewBox.baseVal.width*2)
      copy.setAttribute('height',graph.viewBox.baseVal.height*2)
      const blob=new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'})
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download=document.documentElement.dataset.layout+'-'+flow.id+'-flowchart.svg'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),3000)
    }
    show([start])
    addEventListener('hashchange',reveal)
    // File navigation can resolve :target only after a deferred script has run.
    addEventListener('load',()=>requestAnimationFrame(reveal),{once:true})
    reveal()
  }
})()
;(function writingBrowser(){
  const read=node=>JSON.parse(node.textContent)
  function mismatch(schema,value,at='$'){
    if(value===null&&Array.isArray(schema.type))return ''
    const type=Array.isArray(schema.type)?schema.type[0]:schema.type
    if(type==='object'){
      if(!value||typeof value!=='object'||Array.isArray(value))return at+' 應是物件'
      for(const name of schema.required)if(!Object.hasOwn(value,name))return at+' 缺少 '+name
      for(const [k,v] of Object.entries(value)){
        if(!Object.hasOwn(schema.properties,k))return at+' 多出 '+k
        const nested=mismatch(schema.properties[k],v,at+'.'+k)
        if(nested)return nested
      }
      return ''
    }
    if(type==='array'){
      if(!Array.isArray(value))return at+' 應是清單'
      for(const [i,v] of value.entries()){
        const nested=mismatch(schema.items,v,at+'['+i+']')
        if(nested)return nested
      }
      return ''
    }
    if(type==='integer'?!Number.isSafeInteger(value):type==='number'?!Number.isFinite(value):typeof value!==type)return at+' 應為 '+type
    if(schema.enum&&!schema.enum.includes(value))return at+' 不在允許清單內'
    if(value<schema.minimum||value>schema.maximum)return at+' 超出數值限制'
    return ''
  }
  for(const area of document.querySelectorAll('[data-writing]')){
    const one=key=>area.querySelector(key)
    const many=key=>[...area.querySelectorAll(key)]
    const type=area.dataset.writing
    const button=one('[data-file]')
    const file=button&&read(one('[data-attachment]'))
    if(button)button.onclick=()=>{
      const content=typeof file==='string'?file:JSON.stringify(file,null,2)+'\n'
      const link=document.createElement('a')
      link.download=button.dataset.file
      link.href=URL.createObjectURL(new Blob([content],{type:typeof file==='string'?'text/plain;charset=utf-8':'application/json'}))
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),2000)
    }
    if(type==='record'){
      const input=one('textarea'),message=one('output')
      const check=()=>{
        try{message.textContent=mismatch(file,JSON.parse(input.value))||'結構相符，仍須核對轉換及業務條件。'}
        catch{message.textContent='無法讀取 JSON，請核對引號與逗號。'}
      }
      input.oninput=()=>{message.textContent='內容已修改，尚未檢查。'}
      one('[data-check-record]').onclick=check
      one('[data-restore-record]').onclick=()=>{input.value=input.defaultValue;check()}
      check()
    }
    if(type==='playbook'){
      const [all,bad]=many('input')
      const result=one('output')
      const ppm=Math.round(Number(result.dataset.target)*10000)
      const check=()=>{
        const n=all.valueAsNumber,k=bad.valueAsNumber
        if(!all.validity.valid||!bad.validity.valid||!Number.isSafeInteger(n)||!Number.isSafeInteger(k)||k>n){
          result.textContent='請輸入非負整數。未達標數不可超過總數。'
          return
        }
        if(n===0){result.textContent='無樣本，不計算達成率與預算。';return}
        const limit=Math.floor(n*(1000000-ppm)/1000000)
        const remaining=limit-k
        result.textContent='達成 '+((n-k)*100/n).toFixed(3)+'%　容許 '+limit+' 筆　'+(remaining<0?'超出 '+(-remaining):'剩餘 '+remaining)+' 筆'
      }
      all.oninput=bad.oninput=check
      one('[data-restore-budget]').onclick=()=>{all.value=all.defaultValue;bad.value=bad.defaultValue;check()}
      check()
    }
    if(type==='rules'){
      const controls=many('[data-bit]'),mapping=read(one('[data-lookup]'))
      const buttons=many('tbody tr')
      const apply=()=>{
        const input=controls.map(c=>c.checked?'1':'0').join('')
        const row=buttons[mapping[parseInt(input,2)]]
        for(const tr of buttons)tr.dataset.hit=String(tr===row)
        one('output').textContent=row.cells[0].textContent+'　'+row.cells[controls.length+1].querySelector('strong').textContent
      }
      for(const input of controls)input.onchange=apply
      apply()
    }
    const tabs=many('[data-inspect]')
    if(!tabs.length)continue
    const rows=many(type==='event'?'.wr-delivery tbody tr':'tbody tr')
    let current=0
    function inspect(i){
      current=i
      for(const [j,button] of tabs.entries())button.setAttribute('aria-pressed',String(i===j))
      for(const [j,row] of rows.entries())row.dataset.hit=String(i===j)
      const values=[...rows[i].cells].map(c=>c.textContent)
      if(type==='examples'){
        const {keys,values:examples}=read(one('[data-outline]'))
        const inputs=many('.wr-pair section:first-child dd')
        one('[data-number]').textContent=values[0]
        many('.wr-example dd').forEach((dd,j)=>{
          dd.textContent=inputs[j].textContent.replace(/<([A-Za-z]\w*)>/g,(_,key)=>examples[i][keys.indexOf(key)])
        })
      }
      if(type==='event'){
        one('output').textContent='第 '+(i+1)+' 次 · '+values[0]+'　'+values[2]+'　'+values[3]
        one('[data-advance]').textContent=i===tabs.length-1?'回第一筆 ↺':'下一次投遞 →'
      }
      if(type==='release'){
        one('[data-gate]').textContent=values[2]
        one('[data-revert]').textContent=values[3]+'　'+values[4]
      }
    }
    for(const [i,tab] of tabs.entries())tab.onclick=()=>{
      inspect(i)
      const preview=one('.wr-example,.wr-choice output,[data-gate]')
      if(preview&&preview.getBoundingClientRect().top<0)preview.scrollIntoView({block:'center'})
    }
    if(one('[data-advance]'))one('[data-advance]').onclick=()=>inspect((current+1)%tabs.length)
    inspect(0)
  }
})()
