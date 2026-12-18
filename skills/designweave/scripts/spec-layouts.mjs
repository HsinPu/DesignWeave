export const layoutCSS=`
.pair{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.3fr);gap:18px}
.mockup{align-self:start;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--bg)}
.window{display:flex;gap:5px;padding:9px 13px;align-items:center;background:var(--soft);color:var(--muted);font-size:.8rem}
.window i{display:block;width:8px;height:8px;border-radius:50%;background:var(--muted)}
.window span{margin-left:8px}
.targets,.notes,.edit-fields,.edit-fields label,.sheet,.stages,.sim{display:grid;align-content:start;gap:8px}
.targets{padding:12px}
.part{font-weight:650}.part small{display:block;margin-top:3px;font-weight:400;font-size:.87rem}
.targets button[aria-pressed=true] .part small{color:inherit}
.notes{gap:7px}
.callout h3{display:inline;margin-left:9px;font-size:.98rem}
.callout>.chips{display:inline-flex;margin-left:8px}
.callout>p{display:inline;font-size:.95rem}
.inspection,.inspecting .callout>.chips{display:none}
.inspecting .inspection{display:block;font-size:.93rem}
.inspection>div{margin-top:9px;padding-top:8px;border-top:1px solid var(--line)}
.inspection strong{margin-left:10px}
.inspection p:first-of-type:not(.basis){color:var(--muted)}
.callout>p:before{content:"";display:block}

.targets button{justify-content:start;text-align:left;padding:8px 10px;font-size:.96rem}
.spot{font:600 .8rem var(--mono);width:30px;height:30px;flex:none;background:var(--soft);color:var(--accent);border-radius:7px;display:grid;place-items:center;margin-right:6px}
.targets button[aria-pressed=true]{border-color:var(--accent);background:var(--tint);color:var(--accent)}
.callout{border-bottom:1px solid var(--line);padding-bottom:7px}
.zone{display:inline-grid;place-items:center;color:var(--on);background:var(--accent);border-radius:100%;width:25px;height:25px;font:600 .75rem var(--mono);margin:0 9px 3px 0}
[data-layout="SP-01"] .targets{background-image:radial-gradient(var(--line) 1px,transparent 1px);background-size:16px 16px;padding:14px}
[data-layout="SP-01"] .spot{border-radius:50%;color:var(--on);background:var(--accent)}
.proposal ul,.clauses p{margin-top:6px}
.callout:last-child{border:0}
.component-output{display:block;margin:0 12px 12px;color:var(--muted)}
[data-layout="SP-04"] .targets{grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))}
[data-layout="SP-04"] .targets button{flex-direction:column;align-items:start;min-height:94px}
.edit-fields label{gap:4px;font-weight:600;font-size:.9rem}
.edit-fields :is(input,textarea,select){width:100%;font-weight:400}
.sheet{padding:17px;border-radius:5px;background:var(--bg);align-self:start}
[data-edits]{display:none}
.sheet h2{font-size:1.55rem}
.sheet [data-cross]{border-top:1px solid var(--line);padding-top:9px}
.sheet [data-cross] p{margin-block:6px}
.proposal{border-top:5px solid var(--accent);padding:clamp(15px,1.6vw,22px)}
.proposal h2,.clauses h2{font-family:Georgia,"PMingLiU",serif;font-size:1.5rem}
.proposal .grid{padding-top:13px;border-top:1px solid var(--line);margin-top:13px}
.stages{padding:0!important;list-style:none}
.stages li{display:grid;grid-template-columns:60px 1fr auto;gap:10px;align-items:center}

[data-editor] .pair{grid-template-columns:1fr 1fr}
[data-editor] .sheet .chips{margin-top:12px}
[data-layout="SP-03"] .proposal{background:var(--accent);color:var(--on)}
[data-layout="SP-03"] .proposal :is(.kicker,.empty){color:var(--on);background:none}
[data-layout="SP-08"] :is(h1,h2,h3){font-family:Georgia,"PMingLiU",serif}
[data-layout="SP-08"] .clauses{border-radius:0;box-shadow:3px 4px 0 var(--line)}
.briefing,.briefing+.panel{margin-top:14px}
.clauses article{margin-top:12px;display:grid;grid-template-columns:80px 1fr;border-top:1px solid var(--line);padding:12px 4px 0;line-height:1.7}
.clauses article>div{display:grid;grid-template-columns:1fr minmax(178px,24%);column-gap:13px}
.clauses .chips{margin-top:8px}.clauses .trace{grid-area:1/2/3/3;margin-top:0}
@media screen and (max-width:740px){
 .pair,[data-editor] .pair{grid-template-columns:1fr;gap:12px}
 .targets,.sheet{padding:10px}
 .clauses article,.clauses article>div{grid-template-columns:1fr;gap:6px}
 .clauses .trace{grid-area:auto}
 .stages li{grid-template-columns:1fr auto}
 .stages li strong{grid-area:2/1/3/3}
}
@media print{
 [data-layout="SP-03"] .proposal,[data-layout="SP-03"] .proposal :is(.kicker,.empty){background:white;color:black}
 .pair{display:block}.callout[hidden]{display:block!important}
 .targets button{display:flex!important}.sheet{display:none}[data-edits]{display:block}
 .clauses article{padding-top:6px;margin-top:6px;line-height:1.48}
 .callout,.clauses article{break-inside:avoid}.inspecting .inspection{display:none}.inspecting .callout>.chips{display:inline-flex}
}
`

// Local UI only. All author-supplied content is inserted as text.
export function interact(){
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
}
