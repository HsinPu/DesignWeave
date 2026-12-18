// Position is editorial. Nodes, arrows and their numbered references derive from the same transitions as the simulator.
import {processPanel} from './spec-process.mjs'
import {esc,empty,operationLink,requirementLinks} from './spec-view.mjs'

const no=i=>String(i+1).padStart(2,'0')
const key=(f,i)=>f.id+'-step-'+no(i)
const short=(s,n)=>[...s].length>n?[...s].slice(0,n-1).join('')+'…':s
const point=(x,y)=>[x,y].map(n=>Number(n.toFixed(2))).join(',')
function drawing(f,narrow){
  const rows=f.diagram,wide=Math.max(...rows.map(r=>r.length))
  // Transpose a wide map on phones. Node names and serial numbers stay identical.
  const flip=narrow&&wide>rows.length
  const columns=flip?rows.length:wide,countY=flip?wide:rows.length
  const dx=narrow?(columns<=2?180:151):columns<=3?230:191,dy=narrow?(columns<=2?120:96):104
  const left=narrow?59:68,top=narrow?29:35
  const width=(columns-1)*dx+2*left,height=(countY-1)*dy+2*top
  const nodes=new Map()
  rows.forEach((r,y)=>r.forEach((label,x)=>{
    if(label)nodes.set(label,[left+(flip?y:x)*dx,top+(flip?x:y)*dy])
  }))
  const start=f.steps[0].from
  const states=[...nodes].map(([name,[x,y]])=>{
    const end=!f.steps.some(e=>e.from===name)
    const flags=(name===start?' 起點':'')+(end?' 終點':'')
    return `<g transform="translate(${x},${y})" class="vertex${end?' terminal':''}" data-state="${esc(name)}" data-active="${name===start}">
      <title>${esc(name+flags)}</title><rect x="-52" y="-19" width="104" height="38" rx="7"/>
      ${end?'<rect x="-48" y="-15" width="96" height="30" rx="4"/>':''}
      <text text-anchor="middle" y="5">${esc(short(name,6))}</text></g>`
  }).join('')
  const routes=f.steps.map((edge,i)=>{
    const [x,y]=nodes.get(edge.from),[u,v]=nodes.get(edge.to)
    const shares=e=>e.from===edge.from&&e.to===edge.to||e.to===edge.from&&e.from===edge.to
    const count=f.steps.filter(shares).length
    const parallel=f.steps.slice(0,i).filter(shares).length
    const len=Math.hypot(u-x,v-y),a=(u-x)/len,b=(v-y)/len
    const shift=(parallel-(count-1)/2)*(a<0||!a&&b<0?-1:1)*(a&&b?35:28)
    const ox=-b*shift,oy=a*shift
    // Clip the offset line against each rounded node's bounding box.
    const clip=(t,d)=>d?(Math.sign(d)*t[0]-t[1])/d:Infinity
    const first=Math.min(clip([52,ox],a),clip([19,oy],b))+1
    const last=Math.min(clip([52,ox],-a),clip([19,oy],-b))+2
    const at=(t,r=0)=>point(x+ox+a*t-b*r,y+oy+b*t+a*r)
    const finish=len-last
    const label=esc(no(i)+' · '+edge.from+' → '+edge.to+' · '+edge.event)
    return `<a class="route" href="#${key(f,i)}" aria-label="${label}" data-route="${i}" data-active="${edge.from===start}">
      <title>${label}</title><path d="M${at(first)} L${at(finish-5)}"/>
      <polygon points="${at(finish)} ${at(finish-9,5)} ${at(finish-9,-5)}"/>
      <g transform="translate(${at(len/2)})"><circle r="12"/><text text-anchor="middle" y="4">${no(i)}</text></g></a>`
  }).join('')
  return `<svg class="diagram size-${columns} ${narrow?'portrait':'landscape'}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${esc(f.title)}，編號連到下方轉移規則">${routes}${states}</svg>`
}
function stateMap(f){
  return `<figure class="state-map">
    <div class="diagram-scroll" role="region" aria-label="狀態圖">${drawing(f,false)}${drawing(f,true)}</div>
    <figcaption><span><i class="filled"></i>目前狀態</span><span><i class="ring"></i>終點</span><span>點選編號查看規則</span><button type="button" class="no-print" data-zoom aria-pressed="false">放大圖表</button></figcaption></figure>`
}

const kinds={call:'呼叫',reply:'回應',exception:'例外'}
function sequence(f){
  const {title,actors,messages}=f.sequence
  const x=actor=>50+100*actors.indexOf(actor)
  const lines=actors.map(actor=>`<line x1="${x(actor)}" y1="0" x2="${x(actor)}" y2="36"/>`).join('')
  const events=messages.map((m,i)=>{
    const from=x(m.from),to=x(m.to),dir=Math.sign(to-from)
    return `<li class="msg ${m.kind}"><div class="msg-caption"><span class="num">${no(i)}</span>
      <span><span class="from-to">${esc(m.from)} → ${esc(m.to)} · </span>${esc(m.label)}</span>
      ${operationLink(m)}</div>
      <svg aria-hidden="true" viewBox="0 0 ${actors.length*100} 36" preserveAspectRatio="none">${lines}
        <path d="M${from} 18H${to}"/><circle cx="${from}" cy="18" r="3.5"/>
        <polygon points="${to},18 ${to-dir*9},12.5 ${to-dir*9},23.5"/></svg>
      <span class="message-type">${kinds[m.kind]}</span></li>`
  }).join('')
  return `<figure class="timeline"><figcaption>${esc(title)}</figcaption>
    <div class="actors" aria-hidden="true"><b>訊息 / 端點</b><div>${actors.map(name=>'<strong>'+esc(name)+'</strong>').join('')}</div><span>類型</span></div>
    <ol>${events}</ol></figure>`
}
export function sequences(s){
  return s.flows.filter(f=>f.sequence).map(f=>`<section class="panel"><div class="row"><h2>服務時序</h2>
    <a class="id" href="workflows.html#${f.id}">${f.id}　${esc(f.title)} ↗</a></div>${sequence(f)}</section>`).join('')
}
function transitions(f){
  const detailed=f.steps.some(e=>e.actor||e.guard||e.effect||e.api||e.requirements)
  const cells=f.steps.map((e,i)=>{
    const links=operationLink(e)+(e.requirements?requirementLinks(e):'')
    const detail=detailed?`<td class="guard">${e.actor?'<strong>'+esc(e.actor)+'</strong> ':''}${esc(e.guard||'')}</td>
      <td class="effect">${esc(e.effect||'')}</td><td class="trace">${links}</td>`:''
    return `<tr id="${key(f,i)}" data-edge data-active="${e.from===f.steps[0].from}"><th scope="row" class="num">${no(i)}</th>
      <td>${esc(e.from)}</td><td>${esc(e.event)}</td><td>${esc(e.to)}</td>${detail}</tr>`
  }).join('')
  return `<table class="transitions${detailed?' detailed':''}"><caption>轉移規則　·　${f.steps.length} 條</caption>
    <thead><tr><th scope="col">#</th><th scope="col">來源</th><th scope="col">事件</th><th scope="col">到達</th>
    ${detailed?'<th scope="col">角色與前提</th><th scope="col">處理結果</th><th scope="col">對照</th>':''}</tr></thead>
    <tbody>${cells}</tbody></table>`
}
export function flows(s){
  return s.flows.map(f=>{
    const modes=[...(f.process?[['process','流程圖']]:[]),['map',f.diagram?'狀態圖':'模擬'],...(f.sequence?[['sequence','時序圖']]:[])]
    const toggle=modes.length>1?`<div class="switch no-print" role="group" aria-label="切換圖表">
      ${modes.map(([key,label],i)=>`<button type="button" data-mode="${key}" aria-pressed="${!i}"${f.process?' id="'+f.id+'-'+key+'"':''}>${label}</button>`).join('')}</div>`:''
    const sim=`<div class="sim no-print">
      <div class="row"><span class="meta">目前狀態</span><button type="button" data-reset>從頭開始</button></div>
      <strong data-current>${esc(f.steps[0].from)}</strong>
      <div data-actions></div><div class="trail"><span class="meta">最近路徑</span><p data-trail role="status"></p></div></div>`
    return `<article class="panel flow-board" data-flow id="${f.id}"><div class="row">
      <div class="inline"><span class="id">${f.id}</span><h2>${esc(f.title)}</h2></div>${toggle}</div>
      ${f.process?'<div data-mode-panel="process">'+processPanel(s,f)+'</div>':''}
      <div data-mode-panel="map"${f.process?' hidden':''} class="${f.diagram?'simulation':'single-sim'}">${f.diagram?stateMap(f):''}${sim}</div>
      ${f.sequence?'<div data-mode-panel="sequence" hidden>'+sequence(f)+'</div>':''}
      ${transitions(f)}</article>`
  }).join('')||empty('狀態流程')
}
