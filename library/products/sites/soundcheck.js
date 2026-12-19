const {bands,acts}=base
const start=(s,i)=>bands[i][2]+(s.delay&&i===2?20:0)
const end=(s,i)=>start(s,i)+bands[i][3]
const rows=s=>acts(s).map((i,n,list)=>{
  const previous=list[n-1]
  const walk=n&&bands[previous][1]!==bands[i][1]?s.walk:0
  return {id:i,name:bands[i][0],stage:bands[i][1]?'B':'A',time:clock(start(s,i))+' — '+clock(end(s,i)),walk,
    spare:n?start(s,i)-end(s,previous)-walk:null}
})
const conflict=s=>rows(s).find(r=>r.spare!==null&&r.spare<0)
const list=s=>table(['演出','舞台','演出時間','步行','餘裕'],rows(s).map(r=>[r.name,r.stage,r.time,r.walk+' 分',r.spare===null?'—':r.spare+' 分']),'雙舞台換場')
const summary=s=>[...base.summary(s).slice(0,-1),['集合',clock(start(s,acts(s)[0])-[10,20,30][s.buffer])],['場次','Side B · 雙舞台特別場']]
place('playlist','special',()=>`<div class="stack">${msg('Side B　／　雙舞台特別場','上方是南倉的追蹤名單。匯入樂團後請另查特別場的演出時刻和入口。')}
  ${button('follow','用追蹤樂團排特別場')}
  ${records().map((r,i)=>`<article>${fields(summary(r))}${list(r)}${button('record:'+i,'入場資訊')}</article>`).join('')}</div>`,{
  follow(){open(Object.fromEntries(bands.map((b,i)=>['show'+i,chosen.has(i)])))}
},{where:'#order + a',after:true,label:'雙舞台時間表'})
Object.assign(p,{
  initial:{...base.initial,delay:false},
  draw:s=>base.draw(s)+panel('演出異動',tick(s,'delay','五分糖延後 20 分鐘')+live(list(s)+
    '<p>A 由大廳入場，B 走西側樓梯。餘裕已扣除換場步行。</p>')),
  issue(s){
    if(!s.delay||!acts(s).length)return base.issue(s)
    const r=conflict(s)
    if(r)return ['延後開場，換舞台來不及，還差 '+(-r.spare)+' 分。','取消 '+r.name+'，保留其他演出',{['show'+r.id]:false}]
  },
  proof:list,summary,
  review:s=>base.review(s)+'<p>A · 大廳入口　／　B · 西側樓梯。此順場表無票券效力。</p>',
  export:s=>({shows:rows(s).map(({name,...r})=>({artist:name,...r})),event:'Side B'}),
  after:()=>jump('playlist','追蹤與特別場入場')
})
