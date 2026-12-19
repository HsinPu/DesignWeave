const {clip,grade,plate}=base
const row=(s,i)=>[s['ex'+i],s['contrast'+i],s['sat'+i],s['hue'+i]]
const endpoints=s=>[0,1,2,3].filter(i=>s['sync'+i]&&i!==s.ref)
const refId=i=>'SC07-'+pad(i+1)+' / 靜幀 001'
let interval
function stopReview(){clearInterval(interval);interval=null}
function loadNative(){
  const s=draft()
  values.forEach(([ex,contrast,sat,hue],i)=>{
    Object.assign(s,{['ex'+i]:ex,['sat'+i]:sat,['contrast'+i]:contrast,['hue'+i]:hue,['sync'+i]:false})
  })
  s.ref=index;s.shot=(index+1)%clip.length;s['sync'+s.shot]=true
  s.original=structuredClone(values)
  open({})
}
function matching(s){
  const i=s.shot
  return `<div class="two keep match">${plate(i,'','--grade:'+filter(s.original[i]))}${plate(i,'',grade(s,i))}</div>`+
    line([['同一靜幀',refId(i)],['原始設定',s.original[i].join(' / ')],['目前設定',row(s,i).join(' / ')]])
}
const refreshCompare=place('wipe','sequence',()=>`<div class="stack">
  ${fields([['比對',refId(index)],['鏡頭',names[index]],['調色後',values[index].join(' / ')]])}
  <div class="row">${button('step:-1','上一鏡')}${button('play',interval?'暫停':'連播四個鏡頭')}${button('step:1','下一鏡')}</div>
  ${links(records(),(r,i)=>'調色表 '+(i+1)+' · '+names[r.shot])}</div>`,{
    step(n){stopReview();pick((index+4+Number(n))%4)},
    play(){
      if(interval)return stopReview()
      let left=4
      interval=setInterval(()=>{pick((index+1)%4);if(!--left)stopReview();refreshCompare()},1250)
    }
  },{where:'[data-page="wipe"] label',after:true,label:'連續比較'})
place('contact','match',()=>fields(values.map((v,i)=>[names[i],v.join(' / ')]))+button('match','用目前鏡頭當參考，指定套用範圍'),{
  match:loadNative
},{where:'#grid',after:true})
Object.assign(p,{
  initial:{...base.initial,original:structuredClone(values),...Object.fromEntries(clip.flatMap((_,i)=>[['hue'+i,0],['contrast'+i,100],['sync'+i,i===1]]))},
  ready(){window.addEventListener('pagehide',stopReview)},
  enter(){stopReview()},
  visit(){stopReview()},
  draw(s){
    return base.draw(s)+split(panel('逐鏡比對',live(matching(s))+
      range(s,'contrast'+s.shot,'對比',50,180,'%')+range(s,'hue'+s.shot,'色相',-90,90,'°')),
      panel('同場套色',clip.map((n,i)=>s.ref===i?pill('參考 · '+n):tick(s,'sync'+i,n)).join('')+
      action('sync','只同步勾選鏡頭')+action('revert','復原檢視中的一鏡')+'<small>核對後套回鏡頭列表。亮度峰值來自示意取樣。</small>'))
  },
  click(s,k,args){
    if(k==='sync'){
      for(const i of endpoints(s))for(const f of ['ex','contrast','sat','hue'])s[f+i]=s[f+s.ref]
      if(endpoints(s).length)s.shot=endpoints(s)[0]
    }else if(k==='revert'){
      const i=s.shot
      ;[s['ex'+i],s['contrast'+i],s['sat'+i],s['hue'+i]]=s.original[i]
    }else base.click(s,k,args)
  },
  summary:s=>[...base.summary(s),['參考',clip[s.ref]],['比對',refId(s.shot)]],
  review:s=>base.review(s)+line(clip.map((v,i)=>[v,'對比 '+s['contrast'+i]+'% · 色相 '+s['hue'+i]+'°'])),
  save(r){values.forEach((v,i)=>{values[i]=row(r,i)});pick(r.shot);grid()},
  export:s=>({shots:base.export(s).shots.map((r,i)=>({...r,frame:refId(i),contrast:s['contrast'+i],hue:s['hue'+i]})),ref:s.ref,space:s.space}),
  after:()=>jump('wipe','回到分割畫面連播')
})
