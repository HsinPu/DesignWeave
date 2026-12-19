const {drinks,price,tastes,delivery}=base
const plans=[]
const current=()=>plans.at(-1)
const earliest=r=>r.locked?2:1
const total=r=>price(r)+90
const servings=r=>tastes.map((k,i)=>k+' '+drinks(r)[i]+' 瓶').join(' · ')
const changeCase=place('checkout','box',()=>`<div class="stack">${msg('換成果汁俱樂部','選一箱改為定期配，確認後才會從購物袋扣除該箱。宅配每次 90 元。')}
  ${[...bag.keys()].map(n=>button('convert:'+n,'轉入 '+n+' 罐裝一箱')).join('')||jump('home','先選一箱')}</div>`,{
    convert(n){open({size:+n,fromBag:+n,bottle0:+n,bottle1:0,bottle2:0,previous:null})}
  },{where:'#order-lines',after:true,label:'訂閱與單箱'})
place('mixes','blend',()=>button('mix','用這杯調飲裝箱'),{mix(){
  const bottles=[0,0,0];bottles[flavor]=size
  open({favorite:flavor,size,bottle0:bottles[0],bottle1:bottles[1],bottle2:bottles[2],fromBag:0,previous:null})
}},{where:'#ingredients',after:true})
const rows=r=>r.shipments.map((v,i)=>`<article>${fields([['第 '+(i+1)+' 期',v.date],['內容',servings(v.recipe)],
  ['狀態',v.skipped?'略過':!i?'已出貨':r.locked&&i===1?'已截止':'可調整'],['含運',money(v.skipped?0:total(v.recipe))]])}</article>`).join('')
place('order','club',()=>{
  const r=current()
  return r?`<div class="stack">${msg('定期配 · 示範三期','同一份訂閱的修改只影響尚未截止的箱子。')}
    ${rows(r)}${fields([['三期應付',money(sum(r.shipments.map(v=>v.skipped?0:total(v.recipe))))]])}
    <div class="actions">${button('skip',(r.shipments[earliest(r)].skipped?'恢復':'跳過')+'第 '+(earliest(r)+1)+' 期')}
    ${r.locked?'':button('lock','模擬第二期截止')}${button('revise','調整未截止的搭配')}</div>
    ${links(records(),(v,i)=>'單據 '+(i+1)+' · '+v.size+' 瓶')}</div>`:jump('mixes','從口味開始訂閱')
},{
  skip(){const r=current(),v=r.shipments[earliest(r)];v.skipped=!v.skipped},
  lock(){current().locked=true},
  revise(){const r=current(),v=r.shipments[earliest(r)].recipe;open({...v,previous:plans.length-1,fromBag:0})}
},{where:'#repeat',after:true,label:'定期配明細'})
const canChange=s=>s.previous!==null&&s.previous===plans.length-1
const terms=s=>canChange(s)?'自第 '+(earliest(current())+1)+' 期起變更':'建立三期配送'
const absent=s=>s.fromBag&&!bag.has(s.fromBag)?['原購物袋已沒有這箱。','改為單獨建立',{fromBag:0}]:null
Object.assign(p,{
  initial:{...base.initial,fromBag:0,out:false,previous:null},
  visit(s,key){if(key==='#order'&&!lastOrder.length&&plans.length)$('#receipt').textContent='尚無單次購買。下方可管理定期配送。'},
  ready(){new MutationObserver(changeCase).observe($('#order-lines'),{childList:true})},
  draw:s=>base.draw(s)+panel(terms(s),tick(s,'out','模擬香草漂浮暫停供應')+line([['口味',servings(s)],['來源',s.fromBag?'原購物袋 '+s.fromBag+' 罐':'果汁俱樂部']])),
  issue(s){
    if(s.fromBag&&s.fromBag!==s.size)return ['轉入箱型與購物袋不一致。','還原原箱',{size:s.fromBag},'size']
    return absent(s)||base.issue(s)||(s.out&&s.bottle1>0?['香草漂浮停供。','只把缺貨瓶數換成橙光氣泡',{bottle0:s.bottle0+s.bottle1,bottle1:0}]:null)
  },
  summary:s=>[...base.summary(s),['配比',servings(s)],['生效',s.effect||terms(s)]],
  review:s=>canChange(s)?line([['配送日期不變',delivery(s).join('、')],['生效',terms(s)]]):base.review(s),
  reviewIssue:absent,
  save(r,s){
    r.effect=terms(s)
    const recipe={...r,previous:null,fromBag:0,effect:null}
    if(canChange(r)){
      const entry=current()
      for(const v of entry.shipments.slice(earliest(entry)))v.recipe={...recipe}
    }else plans.push({locked:false,shipments:delivery(r).map(date=>({date,recipe,skipped:false}))})
    if(r.fromBag){
      const n=bag.get(r.fromBag)-1
      if(n)bag.set(r.fromBag,n);else bag.delete(r.fromBag)
      renderBag()
    }
    s.fromBag=0;s.previous=null
  },
  reopen(s){s.previous=null;s.fromBag=0;s.effect=null},
  export:s=>({...base.export(s),dates:delivery(s),terms:s.effect,unitPrice:total(s)}),
  after:()=>jump('order','核對出貨與跳期'),
  reset(){plans.length=0;if(!lastOrder.length)$('#receipt').textContent='還沒有訂單。來挑一箱甜橙吧。'}
})
