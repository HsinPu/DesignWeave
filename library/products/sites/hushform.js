const {plan}=base
const totals=s=>s.counts.reduce((v,n,i)=>v+n*models[i].price,s.service?6000:0)
const proposal=s=>({...s,counts:counts.map((n,i)=>i===s.type?s.n:n)})
const freight=s=>plan(s).w<=s.door
function start(i){
  i=+i
  open({type:i,n:counts[i]||1,service:$('#move').checked})
}
for(const [i,m] of models.entries())place(m.id,'pod-'+i,()=>button('arrange','安排 '+m.name+' 的位置與搬入方式'),{arrange:()=>start(i)})
place('compare','floorplans',()=>`<div class="row">${models.map((m,i)=>button('arrange:'+i,m.name+' 平面配置')).join('')}</div>`,{arrange:start},{where:'#specs',after:true})
const refreshQuote=place('quote','fit',()=>{
  const list=records()
  return `<div class="stack"><h3>各空間配置</h3>${models.map((m,i)=>{
    if(!counts[i])return ''
    const n=list.findLastIndex(r=>r.type===i),r=list[n]
    return `<article>${msg(m.name+' · '+counts[i]+' 座',r&&r.n===counts[i]?'配置符合 · '+r.width+' × '+r.depth+' cm · '+(r.turn?'旋轉 90°':'正向'):'數量待核對')}
      <div class="row">${button('arrange:'+i,'核對 '+m.name)}${n>=0?button('record:'+n,'讀取上次圖面'):''}</div></article>`
  }).join('')||jump('compare','從規格表選擇辦公艙')}
    ${fields([['整單移位費',money($('#move').checked?6000:0)],['目前總價',money(totals({counts,service:$('#move').checked}))]])}</div>`
},{arrange:start},{where:'#lines',after:true,label:'核對配置及報價'})
Object.assign(p,{
  initial:{...base.initial,door:245,service:false},
  ready(){
    for(const b of document.querySelectorAll('[data-add]'))b.addEventListener('click',()=>{
      const i=+b.dataset.add;Object.assign(draft(),{type:i,n:counts[i]})
    })
    for(const b of document.querySelectorAll('[data-remove],[data-count],#move'))b.addEventListener(b.hasAttribute('data-remove')?'click':'change',refreshQuote)
  },
  draw(s){
    const x=plan(s),fit=x.aisle<90?0:Math.max(0,Math.floor((s.width-90)/x.w))
    return base.draw(s)+panel('搬入與安裝',range(s,'door','搬運通道淨寬',100,260,' cm')+
      live(line([['同向搬入',x.w+' cm'],['通道',freight(s)?'足夠':'寬度不足'],['並排',s.n>fit?'第 '+(fit+1)+' 座開始受阻':'可放 '+s.n+' 座']]))+
      '<small>同一型號各自配置一個空間，存回詢價單時替換該型號數量。示意尺寸未計拆裝。</small>')
  },
  issue(s){
    const e=base.issue(s)
    if(e)return e
    if(!freight(s)){
      const v={...s,turn:1-s.turn}
      if(freight(v)&&!base.issue(v))return ['搬運通道過窄。','轉向搬入',{turn:v.turn},'turn']
      if(s.door<108)return ['搬運通道過窄，沒有適用艙型。','改選示範寬通道',{door:245},'door']
      return ['搬運通道過窄。','改選 Solo',{type:0,n:1,turn:0},'type']
    }
  },
  summary:s=>[...base.summary(s),['整單移位費',money(s.service?6000:0)],['整單總價',money(totals(s.counts?s:proposal(s)))]],
  review:s=>base.review(s)+tick(s,'service','除基本組裝外加購移位，全單一次 NT$ 6,000'),
  save(r){r.counts=proposal(r).counts;counts[r.type]=r.n;$('#move').checked=r.service;price()},
  reopen(s){delete s.counts},
  export:r=>({lines:r.counts.flatMap((qty,i)=>qty?[{model:models[i].name,qty,price:models[i].price}]:[]),service:r.service?6000:0,total:totals(r),layout:plan(r)}),
  after:()=>jump('quote','返回詢價單')
})
