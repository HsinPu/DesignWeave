const batches=[
  ['EM-421','週一 07:20','1,680 m','水洗','淺焙','手沖 1:15','杏桃、蜂蜜，尾韻帶白花。降溫後酸質更明顯。'],
  ['EM-422','週二 10:40','1,430 m','蜜處理','中焙','雙份義式 1:2','榛果與可可。加奶後甜感清楚，適合午間外帶。'],
  ['EM-423','週四 09:10','1,250 m','日曬','深焙','冰拿鐵 1:2.5','烤堅果與黑糖。濃縮稍放涼，再加冰塊可保留醇厚度。']
]
const blends=coffee.map(v=>v[0])
const byId=id=>document.getElementById(id)
const plan=s=>{
  const brew=s.cups*s.business*s.grams,loss=Math.ceil(brew*s.loss/100),mass=brew+loss
  const count=Math.ceil(mass/s.pack)
  const n=Math.min(count,s.days)
  const shipments=Array.from({length:n},(_,i)=>({
    day:'週'+[...'一二三四五六日'][Math.floor(i*7/n)],bags:Math.floor(count/n)+(i<count%n?1:0)
  }))
  return {brew,loss,mass,count,remain:count*s.pack-mass,shipments}
}
const schedule=s=>line(plan(s).shipments.map(({day,bags})=>[day,bags+' 包 · '+bags*s.pack/1000+' kg']))
const label=s=>s.pack===1000?'1 kg':'500 g'
const notes=s=>{const b=batches[s.blend]
  return `<div class="stack"><div class="head"><h2>${blends[s.blend]}　/　${b[0]}</h2><small>示範烘焙批次</small></div>${fields([['出爐',b[1]],['產區高度 / 處理',b[2]+' / '+b[3]],['焙度',b[4]],['建議萃取',b[5]]])}<p>${b[6]}</p></div>`}
let sheet=null,beans,packaging
function showSheet(s,approved){
  sheet=structuredClone(s)
  const r=plan(s)
  byId('order').innerHTML=`<h2>${blends[s.blend]}配方 · ${r.count} 包</h2><p>每日 ${s.cups} 杯 × ${s.business} 天 × 每杯 ${s.grams} g ＝ ${r.brew/1000} kg</p>
    <p>${batches[s.blend][0]}　·　${label(s)} 裝　·　${s.roast?'研磨':'整豆'}　·　試機預留 ${r.loss} g　·　餘 ${r.remain} g</p>
    <p>${r.shipments.map(x=>x.day+' '+x.bags+' 包').join('　/　')}</p>
    <p>${approved?'已核對供豆計畫':'備貨草稿，送出前請核對各批容量'}</p><a href="#workbench">核對配送與包裝 →</a>`
  document.querySelector('[data-print]').hidden=false
}
function sync(s){
  choose(s.blend)
  byId('cups').value=s.cups;byId('grams').value=s.grams;byId('days').value=s.business
  const r=plan(s)
  byId('need').textContent='每週 '+r.mass/1000+' kg　／　整包 '+r.count+' 包'
  byId('make').disabled=false
  packaging?.refresh()
  beans?.refresh()
}
const readForm=()=>{
  const s=draft()
  if(!byId('cups').checkValidity()||!byId('cups').value)return
  Object.assign(s,{cups:+byId('cups').value,grams:+byId('grams').value,business:+byId('days').value})
  sync(s)
}
Object.assign(p,{
  custom:true,dark:true,icon:'clock',kicker:'EMBER & CO.　/　WHOLESALE',steps:['每週用量','分批明細','供豆紀錄'],
  initial:{blend:0,cups:50,grams:18,business:6,pack:1000,loss:0,days:2,roast:0},cta:'核對供豆',commit:'保存供豆計畫',
  ready(s){
    beans=port(page('beans'),'batch',()=>notes(s===draft()?s:draft())+`<div class="grid">${batches.map((b,i)=>`<article>${msg(blends[i]+' · '+b[4],b[6])}${button('select:'+i,'選用 '+b[0])}</article>`).join('')}</div>`,
      {select(i){draft().blend=+i;sync(draft())}},{css:':host{margin:32px auto;width:min(92%,1100px)}.grid{margin-top:22px}'})
    packaging=port('#need','pack',()=>{
      const v=draft()
      return `<div class="stack"><label>每包重量<select data-key="pack">${options(['500 g','1 kg'],v.pack===1000?1:0)}</select></label>
        <label>試機預留<select data-key="loss">${options(['不計損耗','另備 3%','另備 5%'],[0,3,5].indexOf(v.loss))}</select></label>
        <small>每週備貨 ${plan(v).mass.toLocaleString('en-US')} g · 整包餘 ${plan(v).remain} g</small></div>`
    },{change(key,el){draft()[key]=(key==='pack'?[500,1000]:[0,3,5])[+el.value];readForm();return true}},{after:true})
    page('sheet').querySelector('.inset > p:last-child').textContent='此頁僅供內部規劃。確認後按所選重量及試機量出單，不會寄出。'
    byId('blends').addEventListener('click',e=>{if(e.target.dataset.blend!=null){draft().blend=selected;beans.refresh()}})
    byId('cups').addEventListener('input',readForm)
    for(const id of ['grams','days'])byId(id).addEventListener('change',readForm)
    byId('make').onclick=()=>{readForm();if(!byId('make').disabled){showSheet(draft(),false);location.hash='sheet'}}
    sync(s)
  },
  visit(s,key){if(key==='#supply'||key==='#beans')sync(s)},
  change(s,key,old){
    if(key==='pack')s.notice='已由 '+old+' g 改為 '+s.pack+' g，請核對整包數量。'
    sync(s)
  },
  draw(s){
    const r=plan(s),b=batches[s.blend]
    return `<div class="roast"><div class="stack">
      ${feature('EMBER & CO.　 •　 ROASTED WEEKLY','下一週，烘多少？','使用實際營業日與每杯克數，將試機預留量向上取整，再按包裝訂購。')}
      ${seg(s,'blend',blends,'配方')}
      <div class="two">${num(s,'cups','每日杯數',1,1000,'杯')}${select(s,'business','營業天數',[4,5,6,7].map(n=>[n,n+' 天']))}
      ${select(s,'grams','每杯用豆',[16,18,20].map(n=>[n,n+' g']))}${select(s,'loss','試機預留',[[0,'0%'],[3,'3%'],[5,'5%']])}</div>
      ${seg(s,'pack',[[500,'500 g'],[1000,'1 kg']],'每包重量')}
      ${s.notice?'<small>'+esc(s.notice)+'</small>':''}
      ${seg(s,'days',[[1,'一批'],[2,'兩批'],[3,'三批'],[5,'五批'],[7,'每日']],'配送頻率')}</div>
      <figure>${photo('roastery',s.blend,blends[s.blend])}<figcaption>${b[0]}　·　${b[4]}　/　${b[5]}<br>${b[6]}</figcaption></figure>
      <aside class="stack"><small>WEEKLY ORDER　/　${s.business} DAYS</small>${live(facts(['需求量',r.mass/1000+' kg'],['整包訂購',r.count+' 包'])+
        schedule(s)+line([['試機預留',r.loss+' g'],['整包餘量',r.remain+' g']])+'<small>每批最多 14 包，最多每天一批。</small>','stack')}${action('review','核對供豆 →','primary')}</aside></div>`
  },
  issue(s){
    const n=plan(s).count
    if(n>98)return ['超出每週 98 包的容量。請調整杯量或改用大包裝。','返回修改',null,'cups']
    if(n>s.days*14)return ['單批配送超過 14 包的容量。','增加配送頻率',{days:[2,3,5,7].find(v=>n<=v*14)}]
  },
  summary:s=>[['配方',blends[s.blend]+' · '+batches[s.blend][0]],['每週用量',plan(s).mass+' g'],['訂購',plan(s).count+' 包'],['分批',plan(s).shipments.map(x=>x.bags).join(' + ')+' 包'],['包裝',label(s)+' · '+(s.roast?'研磨':'整豆')],['整包餘量',plan(s).remain+' g']],
  proof:schedule,review:s=>seg(s,'roast',['整豆','研磨'],'包裝方式')+'<p>此計畫會同步到備貨單，可直接列印。</p>',
  saved:r=>showSheet(r,true),after:()=>action('show-sheet','檢視此筆備貨單'),
  click(s,cmd){if(cmd==='show-sheet'){showSheet(records()[ctx.current()],true);location.hash='sheet';return false}},export:s=>({blend:blends[s.blend],packageGrams:s.pack,businessDays:s.business,...plan(s)}),
  reset(){sheet=null;byId('order').textContent='先從供應試算建立一份示範備貨單。';document.querySelector('[data-print]').hidden=true},
  enter:s=>{if(!sheet)sync(s)}
})
