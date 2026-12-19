// Reconstruct the twelve closed ledgers from their original adds, transfers and cancellations.
let serial=0
const ids=n=>Array.from({length:n},()=>'S-'+String(++serial).padStart(3,'0'))
const ledger=[ids(100),ids(20)]
const months=data.map(m=>{
  const start=structuredClone(ledger)
  const upgraded=ledger[0].splice(0,m[2][1]/price[1])
  const lost=ledger.map((list,i)=>list.splice(0,m[3][i]/price[i]))
  const added=ledger.map((list,i)=>ids(m[1][i]/price[i]))
  ledger[1].push(...upgraded)
  for(const [i,group] of added.entries())ledger[i].push(...group)
  return {start,upgraded,lost,added}
})
let target='',filter=0
const info=(m,i)=>[...m.lost[i].map(id=>[id,'取消',-price[i]]),...m.added[i].map(id=>[id,'新增',price[i]]),
  ...m.upgraded.map(id=>[id,'升級',i?1200:-300])]
function journey(id){
  return months.flatMap((m,index)=>{
    const status=m.upgraded.includes(id)?'轉至團隊':m.lost.flat().includes(id)?'取消':m.added.flat().includes(id)?'新訂':m.start[0].includes(id)?'個人續約':m.start[1].includes(id)?'團隊續約':''
    return status?[[index+1+' 月',status]]:[]
  })
}
function simulate(){
  const m=months[month]
  const id=target&&m.start[0].includes(target)?target:m.start[0][0]
  open({period:month,opening:m.start[0].length,groups:m.start[1].length,subscriber:id,new:m.added[0].length,
    left:m.lost[0].length,up:m.upgraded.length,lostTeams:m.lost[1].length,cancel:false,promote:false})
}
const redraw=place('movement','subscriber',()=>{
  const m=months[month],i=tier===2?filter:tier
  const rows=info(m,i)
  if(!rows.some(r=>r[0]===target))target=rows[0]?.[0]||''
  return `<div class="stack"><h2>${month+1} 月 · ${types[i]}異動</h2>
    ${tier===2?'<div class="row">'+button('group:0','個人')+button('group:1','團隊')+'</div>':''}
    ${fields([['期初',money(data[month][0][i])],['本月異動',money(sum(rows.map(r=>r[2])))],['期末',money(data[month][4][i])]])}
    <label>訂戶<select data-key="customer">${options(rows.map(([id,kind,x])=>id+' · '+kind+' · '+money(x)),rows.findIndex(r=>r[0]===target))}</select></label>
    <div class="grid"><article><h3>${target} · 全年歷程</h3>${fields(journey(target))}</article>
    <article>${msg('建立期初假設','使用本月期初名冊，保留個人新增及異動人數。試算不新增團隊帳號，已結帳月份不會被覆寫。')}
    ${actionRow(button('simulate','從這個月試算'),jump('plan','比較方案與試算紀錄'))}</article></div></div>`
},{
  group(i){filter=+i},
  change(k,el){target=info(months[month],tier===2?filter:tier)[+el.value][0];return true},simulate
},{where:'#result',after:true,label:'分群異動來源'})
const closing=s=>s.opening*300+s.groups*1200+s.new*300-s.left*300+s.up*900-s.lostTeams*1200
place('plan','comparison',()=>`<div class="stack"><h3>已結帳與假設</h3>${links(records(),s=>(s.period+1)+' 月 · 實際 '+money(data[s.period][4][2])+' ／ 假設 '+money(closing(s)))}${button('simulate','依目前月份試算')}</div>`,{simulate},{where:'#split',after:true})
function assigns(s){
  const m=months[s.period],other=m.start[0].filter(v=>v!==s.subscriber)
  const pool=(!s.cancel&&!s.promote)?[...other,s.subscriber]:other
  const promotes=[...(s.promote?[s.subscriber]:[]),...pool.splice(0,Math.max(0,s.up-Number(s.promote)))]
  const cancels=[...(s.cancel?[s.subscriber]:[]),...pool.splice(0,Math.max(0,s.left-Number(s.cancel)))]
  return {promotes,cancels,teamLoss:m.start[1].slice(0,s.lostTeams)}
}
Object.assign(p,{
  initial:{...base.initial,period:0,opening:100,groups:20,subscriber:'S-001',cancel:false,promote:false},
  ready(){$('#month').addEventListener('change',redraw)},
  draw(s){
    return base.draw(s)+panel('期初名冊 · '+(s.period+1)+' 月',line([['已結帳月收',money(data[s.period][4][2])],['個人名冊',s.subscriber]])+
      '<p>可將名冊中的此人指定給下列群組，人數包含在本次試算內。未指定時依帳號順序分配。</p>'+
      tick(s,'cancel','指定此人取消')+tick(s,'promote','指定此人升級'))
  },
  change(s,key){if(key==='promote'&&s.promote)s.up=Math.max(1,s.up);if(key==='cancel'&&s.cancel)s.left=Math.max(1,s.left)},
  issue(s){
    if(s.promote&&s.cancel)return [s.subscriber+' 不可同月取消又升級。','保留升級，另選取消名額',{cancel:false},'cancel']
    if(s.promote&&!s.up||s.cancel&&!s.left)return ['請保留指定的名額。','取消個別指定',{promote:false,cancel:false},'up']
    if(s.left+s.up>s.opening)return ['取消與升級人數超過原有個人帳號。','依可用帳號調整',{up:s.opening-s.left,promote:false},'up']
  },
  summary:s=>[...base.summary(s),['比較月份',s.period+1+' 月'],['與實際差額',money(closing(s)-data[s.period][4][2])]],
  export:s=>({...base.export(s),...assigns(s),opening:s.opening*300+s.groups*1200,closing:closing(s),actual:data[s.period][4][2]}),
  after:()=>jump('plan','查看月份對照')
})
