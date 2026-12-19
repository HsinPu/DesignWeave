const {metrics,groups}=base
const sources=['所有來源','直接造訪','推廣連結','新活動 · 無註冊']
function previous(s){
  if(s.days!==7||s.segment===3)return null
  return metrics({...s,previous:true})
}
const ratios=(v,j,s)=>v[j===s.start||!s.relative?s.start:j-1]
const pct=(v,d)=>d?(v*100/d).toFixed(1)+'%':'無法推算'
const compare=s=>{
  const cur=metrics(s),old=previous(s)
  return labels.slice(s.start,s.end+1).map((name,i)=>{
    const j=i+s.start,n=cur[j],d=ratios(cur,j,s)
    return [name,n,d,pct(n,d),i?cur[j-1]-n:'—',old?old[j]:'未提供']
  })
}
function inspect(s){
  return table(['階段','本期','分母','比例','較前步少','上期'],compare(s))+
    '<p>推廣與直接造訪為示範拆分，另以無註冊活動示範零分母。可用範圍為 3/1 至 3/14，選 7 天能與前一週對照。</p>'
}
let selected=0
function filterState(){
  return {segment:devices.indexOf(device),days:+period.value,start:0,end:2,relative,channel:selected}
}
const redraw=place('funnel','sources',()=>{
  const s=filterState(),rows=compare(s)
  return `<div class="stack"><h2>流失與來源</h2><label>數據來源<select data-key="source">${options(sources,selected)}</select></label>
    ${fields(rows.map(([label,n,d,rate,lost,was])=>[label,n+' / '+d+' · '+rate+' · 流失 '+lost+' ／ 上期 '+was]))}
    <div class="row">${button('week','比較最近兩週')}${button('make','保留條件並分析')}</div></div>`
},{change(k,el){selected=+el.value;return true},week(){period.value='7';update()},make(){open(filterState())}},{where:'#drop',after:true})
place('saved','reports',()=>`<div class="stack"><h3>已保存的漏斗</h3>${records().map((r,i)=>`<article>
  ${msg(sources[r.channel]+' · '+groups[r.segment],r.days+' 天 · '+labels[r.start]+' → '+labels[r.end]+' · '+(r.relative?'以前一步':'以起點')+'為分母')}
  <div class="row">${button('view:'+i,'還原條件')}${button('record:'+i,'查看報表')}</div></article>`).join('')||'尚無漏斗分析。'}</div>`,{
  view(i){open(records()[+i])}
},{where:'#shelf',after:true})
Object.assign(p,{
  initial:{...base.initial,channel:0,relative:false},
  ready(){
    for(const id of ['#first','#prev'])$(id).addEventListener('click',redraw)
    $('#pin').addEventListener('click',()=>Object.assign(saved.get(label()),{relative,source:selected}))
    $('#shelf').addEventListener('click',e=>{
      const a=e.target.closest('a')
      if(a){const v=saved.get(label());relative=!!v?.relative;selected=v?.source||0;update()}
    })
    for(const id of ['#devices','#sample'])$(id).addEventListener('click',()=>{draft().segment=devices.indexOf(device)})
  },
  visit(s,key){if(key==='#overview'||key==='#funnel')Object.assign(s,filterState())},
  draw(s){
    return base.draw(s)+panel('比較來源',seg(s,'channel',sources,'來源')+tick(s,'relative','逐步以相鄰上一步為分母')+inspect(s))
  },
  issue(s){
    const n=metrics(s)[s.start]
    if(!n)return ['分母為零，無法推算。','保留起訖並擴大來源',{channel:0},'channel']
    if(n<50)return ['樣本不足 50 人，無法製作分析表。','擴大樣本',{segment:0,channel:0},'segment']
    return base.issue(s)
  },
  summary:s=>[...base.summary(s),['來源',sources[s.channel]],['明細分母',s.relative?'前一步':'起始人數']],
  review:s=>base.review(s)+inspect(s),
  export:s=>({...base.export(s),source:sources[s.channel],days:s.days,relative:s.relative,previous:previous(s),detail:compare(s)}),
  after:()=>jump('saved','開啟已保存報表')
})
