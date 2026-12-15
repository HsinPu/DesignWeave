export const layoutCSS=`
.pair{display:grid;grid-template-columns:1.08fr 1fr;gap:24px}
.mockup{align-self:start;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--bg)}
.window{display:flex;gap:5px;padding:12px 16px;align-items:center;background:var(--soft);color:var(--muted);font-size:.8rem}
.window i{display:block;width:8px;height:8px;border-radius:50%;background:var(--muted)}
.window span{margin-left:8px}
.targets,.notes,.edit-fields,.edit-fields label,.sheet,.stages,.sim{display:grid;align-content:start;gap:13px}
.targets{padding:20px}
.targets button{justify-content:start;text-align:left;padding:14px;font-size:1rem}
.spot{font:600 .8rem var(--mono);width:30px;height:30px;flex:none;background:var(--soft);color:var(--accent);border-radius:7px;display:grid;place-items:center;margin-right:6px}
.targets button[aria-pressed=true]{border-color:var(--accent);background:var(--tint);color:var(--accent)}
.callout{border-bottom:1px solid var(--line);padding-bottom:14px}
.zone{display:inline-grid;place-items:center;color:var(--on);background:var(--accent);border-radius:100%;width:25px;height:25px;font:600 .75rem var(--mono);margin:0 10px 6px 0}
[data-layout="SP-01"] .targets{background-image:radial-gradient(var(--line) 1px,transparent 1px);background-size:16px 16px;padding:26px}
[data-layout="SP-01"] .spot{border-radius:50%;color:var(--on);background:var(--accent)}
.callout p,.proposal ul,.clauses p{margin-top:6px}
.callout:last-child{border:0}
.component-output{display:block;margin:0 20px 20px;color:var(--muted)}
[data-layout="SP-04"] .targets{grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))}
[data-layout="SP-04"] .targets button{flex-direction:column;align-items:start;min-height:120px}
.edit-fields label{gap:4px;font-weight:600;font-size:.9rem}
.edit-fields :is(input,textarea,select){width:100%;font-weight:400}
.sheet{padding:24px;border-radius:5px;background:var(--bg);align-self:start}
[data-edits]{display:none}
.sheet h2{font-size:1.55rem}
.sheet [data-cross]{border-top:1px solid var(--line);padding-top:16px}
.sheet [data-cross] p{margin-block:6px}
.proposal{border-top:5px solid var(--accent);padding:clamp(20px,4vw,56px)}
.proposal h2,.clauses h2{font-family:Georgia,"PMingLiU",serif;font-size:1.9rem}
.proposal .grid{padding-top:24px;border-top:1px solid var(--line);margin-top:30px}
.stages{padding:0!important;list-style:none}
.stages li{display:grid;grid-template-columns:60px 1fr auto;gap:10px;align-items:center}
.sim{background:var(--soft);padding:22px;border-radius:10px;gap:7px}
.sim>strong{font-size:1.65rem}
.sim p{font-size:.92rem;color:var(--muted)}
.transitions>div{display:grid;grid-template-columns:30px 1fr 1.4fr 1fr;gap:16px;align-items:center;padding:12px;border-top:1px solid var(--line)}
.transitions .num{color:var(--muted);font-size:.8rem}
.transitions [data-active=true]{background:var(--tint);color:var(--accent)}
.transitions>div{grid-template-columns:30px 1fr 1.35fr 1fr}
.transitions :is(b,strong){padding:8px 14px;border:1px solid var(--line);background:var(--paper);color:var(--ink);text-align:center;border-radius:8px;font-size:.95rem}
.transitions [data-active=true] b{background:var(--accent);color:var(--on)}
.edge{display:flex;align-items:center;justify-content:center;gap:6px;font-size:.92rem}
.edge:before,.edge:after{flex:1;background:linear-gradient(currentColor,currentColor) no-repeat left center/100% 1px;content:"";height:1px;min-width:12px}
.edge span{padding:4px 10px;border-radius:6px;background:var(--soft);color:var(--muted)}
.edge:after{content:"";clip-path:polygon(0 45%,calc(100% - 9px) 45%,calc(100% - 9px) 0,100% 50%,calc(100% - 9px) 100%,calc(100% - 9px) 55%,0 55%);background:currentColor;height:14px}
[data-layout="SP-03"] .proposal{background:var(--accent);color:var(--on)}
[data-layout="SP-03"] .proposal :is(.kicker,.empty){color:var(--on);background:none}
[data-layout="SP-08"] :is(h1,h2,h3){font-family:Georgia,"PMingLiU",serif}
[data-layout="SP-08"] .clauses{padding:clamp(18px,4vw,54px);border-radius:0;box-shadow:3px 4px 0 var(--line)}
[data-layout="SP-06"] .api .inline{padding:10px 14px;background:var(--bg);border-radius:7px}
@media print{[data-layout="SP-03"] .proposal,[data-layout="SP-03"] .proposal :is(.kicker,.empty){background:white;color:black}}
.api pre{margin-top:8px}
.api code{font-size:1.05rem}
.api .tag{background:var(--tint)}
.clauses article{margin:26px 0 0;display:grid;grid-template-columns:105px 1fr;border-top:1px solid var(--line);padding:22px 4px;line-height:1.95}
.clauses .chips{margin-top:12px}
@media(max-width:740px){
 .pair{grid-template-columns:1fr}
 .targets,.sheet,.sim{padding:14px}
 .transitions>div{grid-template-columns:24px 1fr;gap:5px}
 .transitions>div>:nth-child(n+3){grid-column:2}.edge:after,.edge:before{display:none}.edge span:before{content:"↓　"}
 .clauses article{grid-template-columns:1fr;gap:8px}
 .stages li{grid-template-columns:1fr auto}
 .stages li strong{grid-area:2/1/3/3}
}
@media print{
 .pair{display:block}.callout[hidden]{display:block!important}
 .targets button{display:flex!important}.sheet{display:none}[data-edits]{display:block}
}
`

// Local UI only. All author-supplied content is inserted as text.
export function interact(){
  for(const region of document.querySelectorAll('[data-prototype]')){
    const buttons=[...region.querySelectorAll('[data-pick]')]
    const notes=[...region.querySelectorAll('[data-for]')]
    const output=region.querySelector('output')
    function pick(button){
      for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
      for(const note of notes)note.hidden=!!button&&note.dataset.for!==button.dataset.pick
      region.querySelector('[data-none]').hidden=notes.some(n=>!n.hidden)
      if(output)output.textContent=button?'檢視狀態　'+button.lastElementChild.textContent:'請選擇狀態。'
    }
    for(const b of buttons)b.onclick=()=>pick(b)
    const all=region.querySelector('[data-all]')
    if(all)all.onclick=()=>pick(null)
    if(output&&buttons.length)pick(buttons[0])
  }
  for(const flow of document.querySelectorAll('[data-flow]')){
    const edges=[...flow.querySelectorAll('[data-edge]')].map(row=>({
      from:row.children[1].textContent,event:row.children[2].textContent,to:row.children[3].textContent,row
    }))
    const actions=flow.querySelector('[data-actions]')
    const trail=flow.querySelector('[data-trail]')
    function visit(path,focus=false){
      const current=path.at(-1)
      flow.querySelector('[data-current]').textContent=current
      trail.textContent=path.slice(-8).join(' → ')
      actions.replaceChildren()
      for(const edge of edges){
        edge.row.dataset.active=String(edge.from===current)
        if(edge.from!==current)continue
        const b=document.createElement('button')
        b.type='button'
        b.textContent=edge.event+' → '+edge.to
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
    const cross=editor.querySelector('[data-cross]')
    cross.replaceChildren()
    for(const a of draft.acceptance.filter(v=>v.requirements.includes(r.id))){
      const p=document.createElement('p')
      p.textContent=a.id+' · '+a.then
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
