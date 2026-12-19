const {blossoms,stemPrice,secondary,leaves}=base
const serviceFee=320
const total=s=>(stemPrice(s)+serviceFee)*s.tables
const shopping=s=>[[blossoms[s.main][0],s.stems,blossoms[s.main][2]],[secondary[s.filler],s.side,35],[leaves[s.leaf],s.greens,25]]
const budget=s=>[ ['桌數',s.tables+' 桌'],['花材單桌',money(stemPrice(s))],['全場花材',money(stemPrice(s)*s.tables)],
  ['佈置服務',money(serviceFee*s.tables)],['全案估價',money(total(s))],['預算差額',money(s.limit-total(s))]]
const shoppingList=s=>table(['花材','單桌','合計','小計'],shopping(s).map(([n,q,c])=>[n,q+' 枝',q*s.tables+' 枝',money(q*s.tables*c)]),'採買量')
const suggestion=s=>blossoms.findIndex(v=>v[1]>=s.stems)
const shown=s=>s.stems<=blossoms[s.main][1]?'所選花材可供應':blossoms[suggestion(s)][0]+' · 全案 '+money(total({...s,main:suggestion(s)})-total(s))
place('estimate','botanical',()=>`<div class="stack">${msg('客製餐桌配花','上方為套裝參考價。下方另計花材和佈置服務，可保留原場地筆記。')}
  ${button('build','選桌花與總預算')}${records().map((r,i)=>`<article>${fields([['風格來源',gallery[r.scene][2]],...budget(r)])}${shoppingList(r)}
  <div class="row">${button('record:'+i,'配花明細')}${button('carry:'+i,'用此估價洽詢')}</div></article>`).join('')}</div>`,{
  build(){
    const tables=service.selectedIndex===1?+$('#amount').value:1
    open({scene:current,tables,limit:tables*3600})
  },
  carry(i){
    const r=records()[i]
    service.selectedIndex=1;$('#amount').value=String(r.tables);quote()
    kind.selectedIndex=1;clearFeedback()
    $('#quote-note').textContent=[gallery[r.scene][2],r.tables+' 桌',blossoms[r.main][0]+' × '+r.stems*r.tables,money(total(r))].join(' · ')
    location.hash='contact'
  }
},{where:'#carry',after:true,label:'花材與佈置'})
Object.assign(p,{
  initial:{...base.initial,tables:1,limit:3600,scene:0},
  draw:s=>base.draw(s)+panel('依空間試算',line([['參考花作',gallery[s.scene][2]]])+num(s,'tables','桌數',1,6,' 桌')+
    num(s,'limit','全案預算',0,100000,' 元')+live(shoppingList(s)+line([...budget(s),['庫存與替代',shown(s)]]))+
    '<p>主花額度按桌分配，每桌服務費 320 元。替代品需確認才會採用。</p>'),
  issue(s){
    const e=base.issue(s)
    if(e){e[0]+=' '+shown(s);return e}
    if(total(s)>s.limit)return ['估價超出預算 '+money(total(s)-s.limit)+'。','接受新預算 '+money(total(s)),{limit:total(s)},'limit']
  },
  summary:s=>[...base.summary(s),...budget(s)],
  review:s=>base.review(s)+shoppingList(s),
  export:s=>({tables:s.tables,scene:gallery[s.scene][2],shopping:shopping(s).map(([name,n,price])=>({name,units:n*s.tables,price})),service:s.tables*serviceFee,total:total(s)}),
  after:()=>jump('estimate','回估價單檢查與洽詢')
})
