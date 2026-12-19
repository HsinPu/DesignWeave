const source=()=>document.getElementById('records').samples()
const {services,events,impact}=base
const name=i=>services[i][0]
const time=i=>clock(540+i*5)
const samples=(r,i=r.service)=>{
  const a=(r.snapshot||source().series)[i]
  const end=(r.start+r.span-9)*12
  return a.slice(Math.max(0,end-4),Math.max(0,end+7)).map((v,j)=>[time(j+Math.max(0,end-4)),v])
}
const covered=(s,i,h)=>(i===s.service||s.related&&impact(s).includes(name(i)))&&h>=s.start&&h<s.start+s.span
const delayed=s=>events.filter(([i,h])=>covered(s,i,h))
const outcome=r=>{
  const a=samples(r)
  return a.length<3?'尚無足夠取樣':a.slice(-3).every(([,v])=>v<400)?'連續三次低於 400 ms':'仍有異常，保留追蹤'
}
const result=r=>{
  const a=samples(r)
  return `<div class="grid"><div>${msg(name(r.service)+' · '+r.window,outcome(r))}
    ${a.length?graph(a.map(v=>v[1]),'維護結束前後五分鐘取樣',' ms',400):'<p>此時段在取樣範圍之外。</p>'}
    ${a.length?fields(a.map(([k,v])=>[k,v+' ms'])):''}</div>
    <div>${table(['樣本通知','對象','狀態'],events.map(([i,h,e])=>[pad(h)+':00 '+e,name(i),covered(r,i,h)?'暫停通知':'保留']),'維護範圍')}</div></div>`
}
const findings=new Map(),drafts=new Map()
place('incident','window',()=>{
  const {active,series}=source()
  return msg(active.id+' · '+name(active.service),time(active.index)+' 峰值 '+series[active.service][active.index]+' ms · 相依 '+(services[active.service][1].join('、')||'無'))+button('plan','規劃維護時段')
},{plan(){const {active}=source();open({service:active.service,reference:active.id,incident:active.index,related:true})}})
place('log','postmortem',()=>{
  const log=records()
  return `<div class="stack"><h2>維護後檢查</h2>${links(log,r=>r.id+' · '+name(r.service))}
    ${log.map((r,i)=>`<article class="stack"><h3>${r.id}　${r.reference||'例行維護'}</h3>${result(r)}
      ${findings.has(i)?msg('復盤摘要',findings.get(i)):`<label>觀測及後續處理<textarea data-key="${i}" maxlength="240">${esc(drafts.get(i)||'')}</textarea></label>${button('recordNote:'+i,'保存復盤')}`}</article>`).join('')}</div>`
},{
  input(k,el){drafts.set(+k,el.value)},
  recordNote(i){const v=(drafts.get(+i)||'').trim();if(v)findings.set(+i,v)}
},{label:'復盤及持續異常'})
Object.assign(p,{
  initial:{...base.initial,reference:'',related:true},
  draw:s=>base.draw(s)+panel('通知範圍',tick(s,'related','一併暫停列出的相依服務')+live(line([['來源',s.reference||'例行維護'],['將暫停',delayed(s).length+' 筆']]))+'<small>試算通知來自排程。實際量測為 09:00 至 21:00，每五分鐘一筆，不會被維護設定刪除。</small>'),
  change(s,k){if(k==='service'){s.reference='';delete s.incident}},
  summary:s=>base.summary(s).map(([k,v])=>[k,k==='暫停通知'?delayed(s).length+' 筆':v]),
  apply(r){
    r.id='MW-'+(801+records().length)
    r.snapshot=source().series
    r.window=base.summary(r)[1][1]
  },
  receipt:r=>msg(r.id+' 結束後',outcome(r)),
  after:()=>jump('log','查原讀值並復盤'),
  export:r=>({maintenance:r.id,source:r.reference,muted:delayed(r),readings:samples(r),outcome:outcome(r)}),
  reset(){findings.clear();drafts.clear()}
})
