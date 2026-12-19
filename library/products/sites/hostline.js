// Storage and memory have different capacities. Never mix a disk forecast into the RAM budget.
const rates=[3,4,22,6,0,null,11,2]
const holes=[[],[7],[],[11,12],[],Array.from({length:30},(_,i)=>i),[24],[9]]
const history=i=>Array.from({length:30},(_,d)=>holes[i].includes(d)?null:round(hosts[i][5]*hosts[i][4]/100-(29-d)*rates[i],2))
const disk=(i,offset=0)=>{
  const used=history(i).at(-1)
  const free=used==null?null:round(hosts[i][5]-used-offset,2)
  const days=free==null||rates[i]<=0?null:Math.ceil(free/rates[i])
  return {name:hosts[i][0],used,free,days,perDay:rates[i]}
}
const name=i=>hosts[i][0]
const diskMode=s=>s.resource===1
const snapshot=(s,i)=>diskMode(s)?{cap:hosts[i][5],used:disk(i).used}:{cap:64,used:base.pool[i][1]===null?null:base.gb(i)}
const reserve=s=>diskMode(s)?s.reserve:15
const projection=(s,i,sign)=>{
  const {cap,used}=snapshot(s,i)
  const end=used===null?null:round(used+sign*s.amount,2)
  return {id:name(i),cap,used,end,free:end===null?null:round(cap-end,2),limit:cap*(100-reserve(s))/100}
}
const pair=s=>[projection(s,s.from,-1),projection(s,s.to,1)]
const changes=s=>table(['主機','原用量','調整後','剩餘','上限'],pair(s).map(v=>[v.id,...[v.used,v.end,v.free,v.limit].map(n=>n===null?'失聯':round(n,2)+' GB')]),'移轉前後')
const forecast=i=>{
  const f=disk(i)
  return `<article>${msg(f.name,f.free==null?'失聯':f.days?'預估 '+f.days+' 天後滿載':'無成長 · 不推算滿載日')}
    ${graph(history(i),f.name+' 已用磁碟',' GB',hosts[i][5])}
    <small>${f.free==null?'尚無回報':f.perDay+' GB / 日　·　剩 '+f.free+' GB'}　× 為缺樣</small>
    <div class="actions">${f.used==null?'':button('disk:'+i,'規劃磁碟移轉')+button('ram:'+i,'試算記憶體')}</div></article>`
}
function choose(i,resource){
  open({resource,from:+i,to:+i===0?1:0,reserve:+$('#reserve').value,amount:resource?30:12})
}
const plans=()=>links(records(),(r,i)=>'計畫 '+(i+1)+' · '+name(r.from)+' → '+name(r.to)+' · '+r.amount+' GB')
place('capacity','forecast',()=>`<h2>30 日用量　/　容量最早耗盡在前</h2><p>過去 30 日的固定增量用來推算剩餘天數。缺樣日維持空白，記憶體另用 64 GB 的同規格主機池。</p>
  <div class="grid">${[...hosts.keys()].sort((a,b)=>(disk(a).days??Infinity)-(disk(b).days??Infinity)).map(forecast).join('')}</div>`,
  {disk:i=>choose(i,1),ram:i=>choose(i,0)},{label:'容量預估'})
place('compare','changes',()=>'<h2>變動表</h2>'+plans()+(records().length?changes(records().at(-1)):jump('capacity','從容量開始')),{},{label:'移轉變動表'})
Object.assign(p,{
  initial:{...base.initial,resource:0,reserve:15},
  draw(s){
    const head=seg(s,'resource',['記憶體','磁碟'],'資源池')
    if(!diskMode(s))return head+base.draw(s)
    return head+split(panel('掛載磁碟',table(['名稱','用量','來源','目的地'],hosts.map(([id],i)=>[id,disk(i).used==null?'失聯':disk(i).used+' GB',
      choice('from',i,s.from,'來源','',`aria-label="${id} 來源" ${disk(i).used===null?'disabled':''}`),choice('to',i,s.to,'目的地','',`aria-label="${id} 目的地"`)]),'掛載磁碟清單')),
      panel('變更試算',range(s,'amount','移轉量',1,500,' GB')+select(s,'reserve','預留空間',[[15,'15%'],[25,'25%'],[35,'35%']])+live(changes(s))+
        '<p>僅保存規劃，不移動任何檔案。預留限制適用於接收端。</p>'))
  },
  change(s,key){if(key==='resource')s.amount=diskMode(s)?30:12},
  issue(s){
    if(!diskMode(s))return base.issue(s)
    const [a,b]=pair(s)
    const alternative=hosts.findIndex((_,i)=>i!==s.from&&disk(i).used!=null&&projection(s,i,1).end<=projection(s,i,1).limit)
    if(s.from===s.to||b.used===null||b.end>b.limit){
      const target=alternative<0?hosts.findIndex((_,i)=>i!==s.from&&disk(i).used!=null):alternative
      return [b.used===null?'目的地未回報。':s.from===s.to?'來源不可相同。':'超出預留空間。','改用 '+name(target)+' 的可用容量',{to:target,amount:Math.min(s.amount,Math.floor(projection(s,target,1).limit-disk(target).used))},'to']
    }
    if(a.end<0)return ['來源用量不足。','調整為可用量',{amount:Math.floor(a.used)},'amount']
  },
  proof:s=>diskMode(s)?changes(s):base.proof(s),
  summary:s=>diskMode(s)?[['磁碟',name(s.from)+' → '+name(s.to)],['移轉量',s.amount+' GB'],['目的地保留',s.reserve+'%'],['執行時間',['02:00','04:00','06:00'][s.at]]]:base.summary(s),
  review:s=>diskMode(s)?select(s,'at','排定時間',['02:00','04:00','06:00']):base.review(s),
  after:()=>jump('compare','移轉變動表'),
  export:s=>({resource:diskMode(s)?'disk':'ram',reserve:reserve(s),machines:pair(s),days:history(s.from)})
})
