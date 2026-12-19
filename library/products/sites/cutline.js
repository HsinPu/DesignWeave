// Use the actual project clips. The optional 48 second reel is explicitly labelled source footage.
const tc=f=>time(f)
const scan=()=>clips.map((c,i)=>({id:'C'+(i+1),asset:c.id,name:assets[c.id].name,start:c.start,frames:c.end-c.start,caption:c.caption}))
const rushes=()=>assets.slice(0,4).map((a,i)=>({id:'R'+(i+1),asset:i,name:a.name,start:0,frames:a.duration,caption:labels[i]}))
const timeline=s=>s.reel?rushes():s.sequence
const length=s=>sum(timeline(s).map(c=>c.frames))
const start=(s,i)=>sum(timeline(s).slice(0,i).map(c=>c.frames))
const clipAt=s=>timeline(s).find((c,i)=>start(s,i+1)>s.at)||timeline(s).at(-1)
const ranges=s=>clipWindow(timeline(s),s.in,s.out).map(v=>{
  const c=timeline(s).find(c=>c.id===v.id)
  return {id:c.id,name:c.name,from:v.start,toExclusive:v.start+v.frames,outputFrom:v.offset,length:v.frames,caption:c.caption}
})
const encode=s=>({fps,project:s.reel?'原始素材':'海岸線',revision:s.revision,start:s.in,endExclusive:s.out,
  frames:s.out-s.in,clips:ranges(s),markers:s.marks.filter(f=>f>=s.in&&f<s.out).map(f=>f-s.in),sound:s.sound})
const thumb=c=>c.asset<4?base.plate(c.asset):'<span class="plate">本機影片</span>'
const sequenceView=s=>{
  const n=length(s),pct=x=>clamp(x/n*100,0,100)
  return `<div class="ruler"><div class="times">${[0,.25,.5,.75,1].map(k=>'<span>'+tc(Math.floor(n*k)).slice(3)+'</span>').join('')}</div>
    <div class="lane video">${timeline(s).map((c,i)=>action('seek:'+i,thumb(c)+'<span>'+esc(c.name)+'</span>','clip',`style="flex:${c.frames}" aria-label="移至 ${esc(c.name)} ${tc(start(s,i))}"`)).join('')}</div>
    <div class="lane captions">${timeline(s).map(c=>`<span style="flex:${c.frames}">${esc(c.caption||'—')}</span>`).join('')}</div>
    <div class="lane audio-bars" aria-label="示意底音">${Array.from({length:100},(_,i)=>`<i style="height:${s.sound?15+Math.round(Math.abs(Math.sin(i*2.1)*Math.cos(i*.24))*85):0}%"></i>`).join('')}</div>
    <div class="edit-range" style="left:${pct(s.in)}%;width:${Math.max(0,pct(s.out)-pct(s.in))}%"></div>
    ${s.marks.filter(f=>f<n).map(f=>`<i class="locator" style="left:${pct(f)}%"></i>`).join('')}
    <i class="playhead" style="left:${pct(s.at)}%"></i></div>`
}
const compare=(s,older)=>{
  if(!older)return '<p>確認輸出後，可以在此對照前一版剪接。</p>'
  const a=older.sequence,b=s.sequence
  return table(['片段','上一版','目前專案','字幕改動'],Array.from({length:Math.max(a.length,b.length)},(_,i)=>{
    const desc=c=>c?esc(c.name)+'　'+c.start+'–'+(c.start+c.frames):'—'
    return ['C'+(i+1),desc(a[i]),desc(b[i]),a[i]?.caption===b[i]?.caption?'相同':esc(b[i]?.caption||'已移除')]
  }),'同位置的剪接比較')
}
let version=1,last=scan(),delivery
const sync=s=>{
  const next=scan()
  if(JSON.stringify(next)!==JSON.stringify(last)){last=next;version++}
  if(s.revision!==version){s.sequence=next;s.revision=version;s.at=clamp(s.at,0,length(s)-1)}
}
const source=s=>s.reel?'原始素材 · 48 秒':'海岸線 · v'+s.revision
const links=()=>records().filter(s=>!s.reel)
const latest=()=>links().at(-1)
const renderDelivery=()=>{
  const r=latest()
  if(!r)return `<div class="row">${jump('workbench','選擇輸出區間')}<span>整片下載使用目前的完整時間軸。</span></div>`
  return `<div class="stack"><h2>精剪輸出 · v${r.revision}</h2>
    <p>${tc(r.in)} → ${tc(r.out)}　/　${r.out-r.in} 格　/　${ranges(r).length} 段　/　25 fps</p>
    ${version!==r.revision?'<p class="note">目前剪輯已更動。以下下載保留先前確認的版本，更新前請重新核對範圍。</p>':''}
    <div class="row">${button('srt','下載區間字幕')+button('json','下載區間剪輯單')+jump('workbench','重新核對')}</div>
    ${fields(ranges(r).map(c=>[c.name+' · '+c.length+' 格',c.caption||'無字幕']))}</div>`
}
Object.assign(p,{
  dark:true,icon:'layers',kicker:'CUTLINE   /   COAST　25 FPS',steps:['時間軸','輸出預覽','剪輯紀錄'],cta:'核對輸出',commit:'建立剪輯表',
  keys:{i:'set:in',o:'set:out',m:'mark',arrowleft:'jog:-1',arrowright:'jog:1'},
  initial:{at:frame,in:0,out:total(),marks:[],sound:true,reel:0,sequence:scan(),revision:1},format:'剪輯表',
  ready(){
    delivery=port('#summary','range',renderDelivery,{
      json(){download('range.json',JSON.stringify(encode(latest()),null,2))},
      srt(){let n=0;download('range.srt',ranges(latest()).flatMap(c=>c.caption?
        [String(++n),time(c.outputFrom,true)+' --> '+time(c.outputFrom+c.length,true),c.caption,'']:[]).join('\r\n'))}
    },{after:true})
  },
  visit(s,key){sync(s);if(key==='#export')delivery.refresh()},
  enter:sync,reopen:sync,
  draw(s){
    const n=length(s),c=clipAt(s)
    const prior=links().at(-1)
    return `<div class="row">${seg(s,'reel',['目前剪輯','四段原始素材'],'時間軸來源')}<strong>${source(s)}　·　${timeline(s).length} 段　·　${n} 格</strong></div>`+
      split(panel('節目監看',live(thumb(c)+`<div class="row"><b>${tc(s.at)}</b><span>${esc(c.name)}　/　${esc(c.caption||'無字幕')}</span></div>`)+
        range(s,'at','播放頭',0,Math.max(0,n-1),' 格')+
        '<div class="transport">'+action('jog:-1','−1 格')+action('set:in','I　設入點')+action('mark','M　標記')+action('set:out','O　設出點')+action('jog:1','+1 格')+'</div>',pill('25 fps')),
        panel('輸出區間','<div class="two keep">'+num(s,'in','入點',0,Math.max(s.in,n-1),'格')+num(s,'out','出點',1,Math.max(s.out,n),'格')+'</div>'+
          live(facts(['有效格數',Math.max(0,Math.min(n,s.out)-s.in)],['長度',round(Math.max(0,Math.min(n,s.out)-s.in)/fps,2)+' 秒'])+
          line([['開始',tc(s.in)],['結束（不含）',tc(s.out)],['成片結尾',tc(n)]])+(s.out>n?'<p class="bad">原出點已超過成片 '+(s.out-n)+' 格，請重設範圍。</p>':''),'stack')+
          '<h3>剪輯標記</h3><div class="row">'+(s.marks.map(f=>action('locate:'+f,tc(f)+(f>=n?' 已超出':''),'mono')).join('')||'<small>按 M 加入標記</small>')+'</div>'+tick(s,'sound','包含現場聲')))+
      live(sequenceView(s),'timeline-box')+panel('版本對照',compare(s,prior),jump('home','回到剪輯'))
  },
  change(s,key,was){
    if(key==='reel'){
      s.windows??={}
      s.windows[was]={at:s.at,in:s.in,out:s.out,marks:s.marks.slice()}
      Object.assign(s,s.windows[s.reel]||{at:0,in:0,out:length(s),marks:[]})
      s.at=clamp(s.at,0,length(s)-1)
    }
  },
  click(s,cmd,[v]){
    if(cmd==='seek')s.at=start(s,+v)
    if(cmd==='locate')s.at=clamp(+v,0,length(s)-1)
    if(cmd==='set')s[v]=Math.max(s.at,v==='out'?1:0)
    if(cmd==='mark')s.marks=toggle(s.marks,s.at).sort((a,b)=>a-b)
    if(cmd==='jog')s.at=clamp(s.at+(+v),0,length(s)-1)
  },
  issue(s){
    if(s.out>length(s)||s.in>=length(s))return ['原出點已超過成片，請確認目前版本。','收至成片結尾',{out:length(s),in:Math.min(s.in,length(s)-1)},'out']
    if(s.in>=s.out)return ['出點必須在入點之後。','向後取最多 5 秒',{out:Math.min(length(s),s.in+125)},'out']
  },
  proof:s=>table(['素材','入點','出點（不含）','長度','字幕'],ranges(s).map(v=>[esc(v.name),tc(v.from),tc(v.toExclusive),v.length+' 格',esc(v.caption)]),'來源素材時間碼'),
  summary:s=>[['區間',tc(s.in)+' → '+tc(s.out)],['輸出',(s.out-s.in)+' 格'],['專案',source(s)],['整格幀率','25 fps'],['區間標記',s.marks.filter(f=>f>=s.in&&f<s.out).length],['現場聲',s.sound?'保留':'略過']],
  review:s=>tick(s,'sound','保留現場聲')+'<p>輸出包含入點幀，不含出點幀。字幕按裁切結果重新計時。</p>',
  after:s=>s.reel?'原始素材剪輯表與目前專案分開。':jump('export','匯出已確認的區間'),
  export:encode
})
