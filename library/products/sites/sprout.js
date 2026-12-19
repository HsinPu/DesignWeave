const {suitable,swap}=base
const full=new Set(),claimed=new Map()
const openSlot=i=>!full.has(i)&&!claimed.has(i)
const batch=r=>'B–0'+(r.seed+1)+' / 0418-'+(r.pick?'PM':'AM')
const info=s=>[...base.summary(s),['批次',batch(s)]]
const collection=place('slip','garden',()=>{
  return `<div class="stack">${msg('交換桌　／　領取紀錄','上面是交換清單。每個品種只可領取一次，確認領取後才能記錄發芽日。')}
    ${records().map((r,i)=>{
      const entry=claimed.get(r.seed)
      return `<article class="stack">${fields(info(r))}${!entry&&openSlot(r.seed)?button('collect:'+i,'領取一份'):
        entry?.id===i?`<p>已領取 · 剩 0 份</p><label>發芽日<input type="date" data-key="seed${r.seed}" min="2027-04-18" max="2027-12-31" value="${entry.date}"></label>
        <p>${entry.date?'已記下 '+entry.date:'還沒發芽'}</p>`:'<p>此品種已領或額滿</p>'}${button('record:'+i,'配對卡')}</article>`
    }).join('')||jump('pouch','回紙袋挑一包')}</div>`
},{
  collect(i){
    const r=records()[i]
    if(!openSlot(r.seed))return
    claimed.set(r.seed,{id:+i,date:''});bag.delete(r.seed);update()
  },
  change(k,el){if(!el.reportValidity())return;claimed.get(+k.slice(4)).date=el.value;return true}
},{where:'#receipt',after:true,label:'種苗交換桌'})
const bagNow=place('pouch','pot',()=>`<div class="actions">${[...bag].map(i=>button('match:'+i,'配對 '+seeds[i][0])).join('')||jump('flora','逛圖譜')}${jump('slip','查領取紀錄')}</div>`,{
  match(i){open({seed:+i})}
},{where:'#bagList',after:true,label:'配對攤位'})
Object.assign(p,{
  ready(){new MutationObserver(bagNow).observe($('#bagList'),{childList:true})},
  draw:s=>base.draw(s)+panel('攤位名額',line(seeds.map(([name],i)=>[name,claimed.has(i)?'已領取':full.has(i)?'額滿':'剩 1 份']))+
    action('reserved',full.has(s.seed)?'模擬釋出':'模擬本攤額滿')),
  click(s,k){if(k==='reserved'&&!claimed.has(s.seed)){if(full.has(s.seed))full.delete(s.seed);else full.add(s.seed)}},
  issue(s){
    if(suitable(s,s.seed)&&openSlot(s.seed))return base.issue(s)
    const next=seeds.findIndex((_,i)=>openSlot(i)&&suitable(s,i)&&swap({...s,seed:i})[5]===s.give)
    return [(!openSlot(s.seed)?'此品種已領或額滿。':'光線或空間不符。')+(next<0?'目前沒有相同交換條件的攤位。':''),
      next<0?'自己調整條件':'改配 '+seeds[next][0],next<0?null:{seed:next},'seed']
  },
  summary:info,
  export:s=>({plant:swap(s)[0],batch:batch(s),owner:swap(s)[4]}),
  after:()=>jump('slip','確認領取與照護'),
  reset(){full.clear();claimed.clear();collection()}
})
