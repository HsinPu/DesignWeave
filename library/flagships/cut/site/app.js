// Takeframe. All time coordinates are integers in [start,end), at 25 frames per second.
;(()=>{
  'use strict'
  const {icon,esc:E,opt,btn,head,tool,badge,empty,download,$}=Weave
  const pages=[['timeline','時間軸','cut','工作區'],['projects','專案庫','folder'],['media','素材瀏覽','grid'],
    ['source','來源監看','video'],['program','成片監看','monitor'],['inspector','屬性檢查','settings'],
    ['mixer','音訊混合','audio','後製'],['captions','字幕編輯','chatbox'],['versions','版本歷史','history'],['output','輸出佇列','downfile']]
  const scenarios={'cut-01':['source','取材與定位'],'cut-02':['timeline','分割與復原'],'cut-03':['inspector','修剪與吸附'],
    'cut-04':['captions','雙行字幕校時'],'cut-05':['mixer','混音與版本輸出']}
  const fps=25,duration=1400
  const pad=(n,d=2)=>String(n).padStart(d,'0')
  const tc=f=>'00:'+pad(Math.floor(f/1500))+':'+pad(Math.floor(f/25)%60)+':'+pad(f%25)
  const ms=f=>tc(f).slice(0,8)+','+pad(f%25*40,3)
  const tracks=['V1','V2','A1','A2','V3','V4','A3','A4','V5','V6','A5','A6']
  const titles=['海岸快線','雪線以南','入夜以後','島嶼來信']
  const names=['晨間渡口','藍色時刻','遠山暮雪','城市天際','新月灣','黃昏列車','沙丘夕照','夏日潮聲']
  const media=Array.from({length:32},(_,i)=>({id:'M-'+pad(i+1),name:names[i===8?7:i%8],duration:600+i%4*100}))
  const asset=id=>media.find(m=>m.id===id)
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
  const integer=n=>Number.isInteger(n)&&n>=0
  const intersect=(a,b)=>a.start<b.end&&b.start<a.end
  const contains=(c,f)=>c.start<=f&&f<c.end
  const from=(c,f)=>c.offset+f-c.start
  const span=c=>'['+c.start+', '+c.end+')'
  function project(scene,k){
    const clips=[]
    for(const [i,track] of tracks.entries()){
      const size=i<4?14:13
      for(let j=0;j<size;j++){
        const middle=i===0&&j===1
        if(middle&&scene==='cut-01')continue
        const m=middle?'M-08':media[(i*7+j+k*4)%media.length].id
        clips.push({id:track+'-'+pad(j+1),track,m,start:100*j,end:100*(j+1),offset:middle?300:(j*29+i*13)%360})
      }
    }
    const captions=Array.from({length:48},(_,i)=>{
      const start=i<11?i*13:i===11?150:200+(i-12)*32
      return {id:'S-'+pad(i+1),start,end:start+(i<11?12:i===11?50:28),text:i===11?'一列車穿過海岸線':['旅程從清晨開始','往海的方向去','慢慢靠近遠山','等風穿過樹影','在山與海的交界','往下一座港口','日光落在橋面','海面映著晚霞'][i%8]}
    })
    const mix=Object.fromEntries(tracks.filter(t=>t.startsWith('A')).map((t,i)=>[t,{db:-8-i*2,mute:false}]))
    return {clips,captions,locked:['A1','V6'],mix,revision:1}
  }
  function seed(scene){
    const model=project(scene,0)
    const start=scene==='cut-01'
    return {model,project:0,archive:{},focus:start?'V1-01':'V1-02',track:'V1',playhead:start?110:scene==='cut-04'?150:125,
      media:scene?'M-08':'M-03',sourceFrame:scene?300:84,inside:300,outside:400,place:100,placement:'V1',
      snap:true,trim:200,zoom:1.5,ratio:50,mode:'program',past:[],future:[],serial:160,subtitle:{...model.captions[11]},
      linkError:'',take:'M-24',against:'',notice:'',notes:[],batch:[],nextJob:1,term:'',fail:true}
  }
  const editor=role=>role==='editor'
  const canCaption=role=>role==='captioner'||editor(role)
  const segment=(s,f=s.playhead)=>s.model.clips.find(c=>c.track==='V1'&&contains(c,f))
  const active=s=>s.model.clips.find(c=>c.id===s.focus)
  const primary=s=>s.model.captions.find(c=>contains(c,s.playhead))
  const editable=(ctx,track)=>editor(ctx.role)&&!ctx.s.model.locked.includes(track)
  const range=(id,value,min,max,label,step=1)=>`<input aria-label="${label}" type="range" id="${id}" min="${min}" max="${max}" value="${value}" step="${step}">`
  const field=(id,label,value,min=0,max=duration)=>`<label class="field">${label}<input id="${id}" type="number" min="${min}" max="${max}" value="${E(value)}" step="1"></label>`
  const select=(id,arr,v,label)=>`<select id="${id}" aria-label="${label}">${arr.map(([k,t])=>opt(k,t,v)).join('')}</select>`
  const note=s=>s.notice?`<div class="strip-note bad" role="alert">${E(s.notice)}</div>`:''
  function fail(ctx,text){
    ctx.s.notice=text
    ctx.draw()
    const here=$('#content .strip-note[role="alert"]')
    if(!here)return ctx.announce(text,'bad')
    // Prefer the persistent error next to the editor. Do not repeat it over the retry action.
    const rect=here.getBoundingClientRect(),active=document.activeElement
    if(rect.top<0||rect.bottom>innerHeight){
      const retry=active.getBoundingClientRect()
      const start=Math.min(rect.top,retry.top),end=Math.max(rect.bottom,retry.bottom)
      if(active.matches('button,input,textarea')&&end-start>innerHeight-16)return ctx.announce(text,'bad')
      if(active.matches('button,input,textarea'))window.scrollBy({top:(start+end-innerHeight)/2,behavior:'instant'})
      else here.scrollIntoView({block:'center',behavior:'instant'})
    }
    ctx.announce('')
  }
  function edit(ctx,reason,apply){
    const s=ctx.s
    const frame={model:s.model,focus:s.focus,reason,track:s.track,playhead:s.playhead}
    const copy=structuredClone(s.model)
    apply(copy)
    copy.revision++
    s.past.push(frame)
    if(s.past.length>30)s.past.shift()
    s.future=[];s.model=copy;s.notice=''
  }
  function focus(s,c){
    s.focus=c.id;s.track=c.track;s.trim=c.end
  }
  function restore(ctx,reverse){
    const s=ctx.s,a=reverse?s.future:s.past,b=reverse?s.past:s.future
    if(!a.length||!ctx.allow('editor'))return
    const old=a.pop()
    b.push({model:s.model,focus:s.focus,track:s.track,playhead:s.playhead,reason:old.reason})
    s.model=old.model;s.focus=old.focus;s.playhead=old.playhead;s.track=old.track
    s.trim=active(s).end;s.notice=''
    s.subtitle={...s.model.captions.find(c=>c.id===s.subtitle.id)}
    ctx.announce((reverse?'重做':'復原')+' · '+old.reason)
  }
  // Frames are generated locally from the media ID and source frame. UI palettes never affect pixels.
  function paint(canvas,id,frame,caption=''){
    if(!canvas)return
    const g=canvas.getContext('2d')
    const w=canvas.width,h=canvas.height
    g.setTransform(w/960,0,0,h/540,0,0)
    const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
    const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
    const path=(points,c)=>{g.fillStyle=c;g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fill()}
    if(!id){rect(0,0,960,540,'#090c11');return}
    const n=Number(id.slice(2)),t=frame/25
    g.imageSmoothingEnabled=true
    const colors=[
      ['#437596','#f7ba86','#fff2bf','#74667a','#252f43','#446b80'],
      ['#343353','#d991ae','#fbddbc','#6d5679','#18273d','#445378'],
      ['#245369','#e99a66','#fff5cc','#676378','#132c43','#356175'],
      ['#6491a5','#f1d6b6','#fffde2','#7992a5','#274359','#447083']
    ][n%4]
    const [top,bottom,sun,far,dark,sea]=colors
    const sky=g.createLinearGradient(0,0,0,310)
    sky.addColorStop(0,top);sky.addColorStop(1,bottom)
    rect(0,0,960,328,sky)
    const sx=177+(n*157)%605,sy=100+n%3*30
    const halo=g.createRadialGradient(sx,sy,22,sx,sy,195)
    halo.addColorStop(0,'#fff3d466');halo.addColorStop(1,'#fff3d400')
    rect(0,0,960,330,halo);dot(sx,sy,42,sun)
    for(let i=0;i<15;i++){
      const x=(i*137+t*(2+i%3))%1170-180,y=34+i%6*22
      path([[x,y],[x+55,y-3],[x+85,y-9],[x+126,y-4],[x+180,y]],'#fff4dd32')
    }
    for(let i=0;i<3;i++){
      const ridge=[[0,338]]
      for(let x=0;x<=972;x+=12){
        const u=x+(t*3+i*27)*(i+1)+n*40
        const y=202+i*47+Math.sin(u/92)*49+Math.cos(u/43)*13+Math.sin(u/17)*6
        ridge.push([x,y])
      }
      ridge.push([972,338])
      g.globalAlpha=.52+i*.16;path(ridge,i===2?dark:far);g.globalAlpha=1
      if(n%4===3&&i===0)for(let j=1;j<ridge.length-2;j++){
        const a=ridge[j-1],b=ridge[j],c=ridge[j+1]
        if(b[1]<170)path([a,b,c,[b[0]-7,b[1]+13+(j%5)*4]],'#e8f6fc')
      }
    }
    const water=g.createLinearGradient(0,317,0,540)
    water.addColorStop(0,sea);water.addColorStop(1,dark)
    rect(0,317,960,223,water)
    for(let i=0;i<100;i++){
      const y=320+(i*53)%210,x=(i*193+t*6)%1100-100
      rect(x,y,20+i%9*4,1+i%3,'#e9f4fc27')
      if(i%2===1)rect(sx+Math.sin(t*1.6+i*4)*18-i%8*7,y,8+(i%6)*16,2,'#ffd28d62')
    }
    const bx=70+(n*61)%285+t*3
    path([[bx,349],[bx+52,349],[bx+45,355],[bx+9,355]],dark)
    path([[bx+30,301],[bx+29,346],[bx+3,346]],'#fff1c8')
    if(n%2===0){
      for(let i=0;i<7;i++){
        const x=45+i*151
        rect(x-7,413,14,127,dark)
        path([[x-42,416],[x+42,416],[x,458]],dark)
      }
      rect(0,408,960,13,dark);rect(0,403,960,3,'#e5b483')
      const start=(t*49+150)%1580-450
      for(let i=0;i<4;i++){
        const x=start+i*116
        rect(x,373,114,28,'#eae4d5');rect(x,393,114,6,'#c65633')
        for(let j=0;j<7;j++)rect(x+5+15*j,377,11,11,'#253c50')
        dot(x+24,401,4,dark);dot(x+94,401,4,dark)
      }
    }else{
      for(let i=0;i<34;i++){
        const x=(i*181-t*12+1700)%1160-100,y=368+(i*23)%152
        const size=30+i%4*14
        path([[x,y-size],[x-size*.36,y+4],[x+size*.36,y+4]],dark)
        rect(x-2,y,5,160,dark)
      }
      path([[0,435],[163,470],[349,422],[605,490],[805,404],[960,451],[960,540],[0,540]],dark)
    }
    if(caption){
      const lines=caption.split('\n')
      g.font='bold 25px "Microsoft JhengHei",sans-serif';g.textAlign='center'
      for(const [i,line] of lines.entries()){
        const y=488-(lines.length-i-1)*34,wide=Math.min(870,g.measureText(line).width+28)
        rect((960-wide)/2,y-26,wide,34,'#080a11c9')
        g.fillStyle='#fff';g.fillText(line,480,y,844)
      }
    }
  }
  let frameId=0,playing=false,audio=null
  const playingLabel=()=>tool('play',playing?'暫停':'播放',playing?'pause':'play')
  function sound(s){
    if(!window.AudioContext)return
    const ac=new AudioContext(),nodes=[]
    for(const [i,[id,v]] of Object.entries(s.model.mix).entries()){
      if(v.mute)continue
      const note=ac.createOscillator(),gain=ac.createGain()
      note.frequency.value=[110,165,220,277,330,415][i]
      note.type='sine';gain.gain.value=.037*Math.pow(10,v.db/20)
      note.connect(gain);gain.connect(ac.destination);note.start()
      nodes.push(note)
    }
    audio={ac,nodes}
  }
  function quiet(){
    if(audio){
      for(const n of audio.nodes)n.stop()
      audio.ac.close().catch(()=>{})
      audio=null
    }
  }
  function pause(){
    if(frameId)cancelAnimationFrame(frameId)
    frameId=0;playing=false;quiet()
  }
  function paintNow(s){
    const c=segment(s),caption=primary(s)
    const text=caption?.text||''
    paint($('#program'),c?.m,c?from(c,s.playhead):0,text)
    paint($('#source'),s.media,s.sourceFrame)
    for(const el of document.querySelectorAll('[data-head]'))el.textContent=tc(s.playhead)
    if($('#frame'))$('#frame').textContent=String(s.playhead)
    if($('#at'))$('#at').value=s.playhead
    if($('#jump'))$('#jump').value=s.playhead
    if($('#source-at'))$('#source-at').value=s.sourceFrame
    if($('#src-clock'))$('#src-clock').textContent=tc(s.sourceFrame)
    if($('#src-frame'))$('#src-frame').textContent=String(s.sourceFrame)
    if($('#monitor-id'))$('#monitor-id').textContent=c?c.m+' · 來源 '+from(c,s.playhead)+' 幀':'V1 空段'
    if($('#line')){
      const scroll=$('.strip-scroll'),x=$('.cuts').offsetWidth*s.playhead/duration
      $('#line').style.left=(100*s.playhead/duration)+'%'
      if(scroll.clientWidth&&(x<scroll.scrollLeft||x>scroll.scrollLeft+scroll.clientWidth-85))scroll.scrollLeft=Math.max(0,x-scroll.clientWidth/3)
    }
    if($('#spoken'))$('#spoken').textContent=text
  }
  function play(ctx){
    const {s}=ctx
    if(playing){pause();ctx.draw();return}
    if(s.playhead===duration-1)s.playhead=0
    const origin=performance.now(),first=s.playhead
    playing=true
    $('#play').innerHTML=playingLabel()
    $('[data-do=play]').focus({preventScroll:true})
    if(ctx.audioOn)sound(s)
    function tick(now){
      if(!playing)return
      const next=clamp(first+Math.floor((now-origin)*fps/1000),first,duration-1)
      if(next!==s.playhead){s.playhead=next;paintNow(s)}
      if(next===duration-1){pause();ctx.draw();return}
      frameId=requestAnimationFrame(tick)
    }
    frameId=requestAnimationFrame(tick)
  }
  const transport=ctx=>`<div class="transport"><div class="scrub">${range('at',ctx.s.playhead,0,duration-1,'成片播放頭')}</div>
    <div class="row spread"><div class="row">${tool('prev','前一幀','left')}<span id="play">${playingLabel()}</span>${tool('next','後一幀','right')}
    ${tool('audio',ctx.audioOn?'關閉合成音訊':'開啟合成音訊','audio','','aria-pressed="'+!!ctx.audioOn+'"')}<small>${ctx.audioOn?'合成音訊':'靜音'}</small></div>
    <div class="row"><input type="number" id="jump" aria-label="成片幀號" min="0" max="1399" value="${ctx.s.playhead}">${btn('go','跳幀','','mini')}</div></div></div>`
  const sourceView=s=>`<section class="screen src"><div class="screen-top row spread"><b>來源 · ${asset(s.media).name}</b><span>${s.media}</span></div>
    <canvas id="source" width="960" height="540" aria-label="來源影像"></canvas>
    <div class="screen-time row spread"><span id="src-clock">${tc(s.sourceFrame)}</span><small>來源 <b id="src-frame">${s.sourceFrame}</b> 幀</small></div></section>`
  const programView=s=>`<section class="screen pgm"><div class="screen-top row spread"><b>成片 · ${titles[s.project]}</b><span>V1 · 25 fps</span></div>
    <canvas id="program" width="960" height="540" aria-label="成片監看，預覽 V1 和字幕"></canvas>
    <div class="screen-time row spread"><span data-head>${tc(s.playhead)}</span><small id="monitor-id"></small></div></section>`
  function actions(ctx){
    const {role,s}=ctx
    return `<div class="actions hide-sm">${editor(role)?tool('undo','復原','undo','',s.past.length?'':'disabled')+tool('redo','重做','redo','',s.future.length?'':'disabled'):''}
      ${btn('versions','歷史','','mini','history')}${btn('output','輸出','','primary mini','downfile')}</div>`
  }
  function ribbon(ctx){
    const {s}=ctx,d=active(s)
    const tools=editable(ctx,d.track)?btn('split','分割',d.id,'primary mini','cut')+btn('inspector','修剪','','mini','settings'):
      badge(editor(ctx.role)?'鎖定軌':'不可剪輯')
    return `<div class="ribbon row spread"><div class="row"><strong>${d.track}</strong><span id="focus">${d.id} · ${d.m} · ${span(d)}</span>${tools}</div>
      <div class="row zoom">${select('track',tracks.map(t=>[t,t+(s.model.locked.includes(t)?' · 鎖定':'')]),s.track,'選擇軌道')}
      <label>縮放 ${range('zoom',s.zoom,1,4,'時間軸縮放',.25)}</label></div></div>`
  }
  function segmentStrip(s,d){
    const audio=d.track[0]==='A',i=Number(d.m.slice(2))
    const waves=audio?`<svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none">
      ${Array.from({length:48},(_,k)=>{const h=2+Math.abs(Math.sin(k*17+i)*Math.sin(k/8+i))*19
        return `<rect x="${2*k}" width="1.4" y="${(24-h)/2}" height="${h}"/>`}).join('')}</svg>`:''
    return `<button type="button" data-do="clip" data-id="${d.id}" data-range="${d.start}:${d.end}:${d.offset}" class="clip ${audio?'wave':''} ${s.focus===d.id?'selected':''}" style="left:${100*d.start/duration}%;width:${100*(d.end-d.start)/duration}%" aria-label="${d.id} ${d.m} ${span(d)}">${waves}<span>${d.m} · ${asset(d.m).name}</span></button>`
  }
  function trackList(s){
    return `<div class="strip-scroll" tabindex="0" aria-label="12 軌時間軸"><div class="reel" style="width:${s.zoom*100}%">
      <div class="reel-side"><b>軌道</b>${tracks.map(t=>`<button data-do="track" data-id="${t}" aria-pressed="${t===s.track}">${t} ${s.model.locked.includes(t)?icon('lock',12):''}</button>`).join('')}</div>
      <div class="cuts"><div class="scale">${Array.from({length:14},(_,i)=>`<button data-do="seek" data-id="${i*100}">${pad(i*4)}s</button>`).join('')}</div>
      ${tracks.map(t=>`<div class="track" data-track="${t}">${s.model.clips.filter(d=>d.track===t).map(d=>segmentStrip(s,d)).join('')}</div>`).join('')}
      <i id="line"></i></div></div></div>
      <div class="single-track">${s.model.clips.filter(d=>d.track===s.track).map(d=>
        `<button class="track-item" data-do="clip" data-id="${d.id}" aria-pressed="${s.focus===d.id}"><b>${d.id} · ${d.m}</b><span>${span(d)}</span></button>`).join('')}</div>`
  }
  function timeline(ctx){
    const {s}=ctx
    return head('時間軸','',actions(ctx))+
      `<div class="row spread project-info"><div class="row"><strong>${titles[s.project]}</strong>${badge('v'+s.model.revision)}<small>12 軌 · ${s.model.clips.length} 段</small></div>
      <div class="row"><label class="divider">面板比例 ${range('ratio',s.ratio,32,68,'雙監看面板比例')}</label>
      <span class="screen-pick">${btn('screen','來源','source','mini','','aria-pressed="'+(s.mode==='source')+'"')}${btn('screen','成片','program','mini','','aria-pressed="'+(s.mode==='program')+'"')}</span>
      ${btn('source','取材','','mini','video')}</div></div>
      <div class="double ${s.mode}" style="--left:${s.ratio}fr;--right:${100-s.ratio}fr">${sourceView(s)}${programView(s)}</div>
      ${transport(ctx)}${note(s)}
      <section class="nle">${ribbon(ctx)}${trackList(s)}</section>
      <div class="row spread tail"><small>空白鍵播放 · 左右鍵逐幀 · S 分割 · 畫面預覽 V1 與字幕</small>${actions(ctx).replace('hide-sm','show-sm')}</div>`
  }
  function source(ctx){
    const {s}=ctx,m=asset(s.media)
    return head('來源監看','來源與成片均以幀為單位，結束幀不包含在片段內。',btn('timeline','回到時間軸','','','back'))+
      `<div class="edit-layout"><div class="stack">${sourceView(s)}
      ${range('source-at',s.sourceFrame,0,m.duration-1,'來源位置')}
      <div class="row spread"><div class="actions">${btn('mark-in','設為入點')}${btn('mark-out','設為出點')}</div><small>共 ${m.duration} 幀</small></div></div>
      <section class="pane stack"><h2>放置片段</h2>${select('medium',media.map(v=>[v.id,v.id+' · '+v.name]),s.media,'素材編號')}
        <div class="pair">${field('inside','來源入點',s.inside)}${field('outside','來源出點',s.outside)}</div>
        <div class="pair">${field('place','成片起點',s.place)}<label class="field">軌道${select('placement',tracks.map(t=>[t,t]),s.placement,'放置軌道')}</label></div>
        ${note(s)}${editor(ctx.role)?btn('place-clip','放至時間軸','','primary','plus'):badge('唯讀預覽')}
        <p>使用 M-08 的 300 到 400 幀，在「取材與定位」情境的 V1 第 100 幀放置。遇到其他片段或鎖定軌會停止。</p>
      </section></div>`
  }
  function program(ctx){
    const {s}=ctx
    return head('成片監看','V1 影像與字幕 · 25 fps',btn('timeline','時間軸','','','cut'))+
      `<div class="edit-layout"><div>${programView(s)}${transport(ctx)}</div>
      <section class="pane stack"><h2>審片註記</h2><form id="annotation" class="stack"><label class="field">目前幀的註記<textarea id="remark" maxlength="220" required></textarea></label>
      <button class="btn primary">新增註記</button></form>${s.notes.map(a=>btn('seek',tc(a.f)+'　'+a.note,String(a.f),'mini')).join('')}</section></div>`
  }
  function inspector(ctx){
    const {s}=ctx,d=active(s)
    return head('屬性檢查',d.id+' · '+d.track,actions(ctx))+
      `<div class="edit-layout"><div class="stack">${programView(s)}${transport(ctx)}</div><section class="pane stack">
        <h2>${d.m} · ${asset(d.m).name}</h2>
        <div class="row spread"><b>成片</b><span class="num" id="cut-range">${span(d)}</span></div>
        <div class="row spread"><b>來源</b><span class="num" id="source-range">${span({start:d.offset,end:from(d,d.end)})}</span></div>
        <div class="row spread"><b>片長</b><span>${d.end-d.start} 幀</span></div>
        ${editable(ctx,d.track)?`<label class="row"><input type="checkbox" id="snap" ${s.snap?'checked':''}> 吸附相鄰邊界（相差 1 幀內）</label>
          ${field('trim','新結束幀',s.trim)}${btn('trim-end','套用修剪',d.id,'primary','cut')}`:badge('無法修改鎖定軌或唯讀片段')}
        ${note(s)}${btn('timeline','返回時間軸','','','back')}</section></div>`
  }
  const projects=({s})=>head('專案庫','四個分開儲存的合成專案 · 25 fps')+
    `<div class="tile-grid">${titles.map((t,i)=>`<button class="tile" data-do="project" data-id="${i}">
      <canvas width="480" height="270" data-thumb="${media[i].id}" aria-label="${t}"></canvas>
      <strong>${t}</strong><small>${s.project===i?'使用中':s.archive[i]?'已儲存':'尚未開啟'} · 56 秒</small></button>`).join('')}</div>`
  function library({s}){
    const found=media.filter(m=>[m.id,m.name].join(' ').toLowerCase().includes(s.term.toLowerCase()))
    return head('素材瀏覽','32 份本機合成素材 · 使用編號區分同名檔案',`<input id="search" type="search" placeholder="名稱或素材編號" aria-label="搜尋素材" value="${E(s.term)}">`)+
      (found.length?`<div class="tile-grid">${found.map(m=>`<button class="tile" data-do="medium" data-id="${m.id}">
        <canvas width="320" height="180" data-thumb="${m.id}" aria-label="${m.name}"></canvas><strong>${m.id} · ${m.name}</strong>
        <small>${m.duration} 幀 · ${m.duration/fps} 秒</small></button>`).join('')}</div>`:empty('未找到素材','請改用素材編號。'))
  }
  function mixer(ctx){
    const {s}=ctx
    return head('音訊混合','示範振盪音 · 開啟合成音訊後按播放試聽',btn('output','查看佇列','','','list'))+
      `<div class="mixer">${Object.entries(s.model.mix).map(([track,v])=>{
        const can=editable(ctx,track)
        return `<section class="pane stack" data-channel="${track}"><div class="row spread"><h2>${track}</h2>${!can?icon('lock'):badge(v.mute?'靜音':'開啟',v.mute?'neutral':'ok')}</div>
          <div class="meter"><i style="height:${v.mute?0:(v.db+60)*100/66}%"></i></div>
          <b class="num">${v.db} dB</b>
          ${can?`<label class="field">增益 dB<input id="volume-${track}" value="${v.db}" min="-60" max="6" type="number"></label>
            ${btn('gain','設定',track,'mini')}${btn('mute',v.mute?'取消靜音':'靜音',track,'mini','','aria-pressed="'+v.mute+'"')}`:
              '<p>唯讀</p>'}</section>`
      }).join('')}</div>${transport(ctx)}${note(s)}
      <div class="row spread"><small>專案版本 v${s.model.revision} · 軌序與音量會保存在輸出快照。</small>
      ${editor(ctx.role)?btn('queue','快照加入佇列','','primary','plus'):''}</div>`
  }
  const cueOK=(s,d)=>integer(d.start)&&integer(d.end)&&d.start<d.end&&d.end<=duration&&
    !!d.text.trim()&&d.text.split('\n').length<=2&&d.text.split('\n').every(l=>l.trim().length>0)&&
    !s.model.captions.some(c=>c.id!==d.id&&intersect(c,d))
  function captions(ctx){
    const {s,role}=ctx,d=s.subtitle
    const ready=cueOK(s,d)&&JSON.stringify(d)===JSON.stringify(s.model.captions.find(c=>c.id===d.id))
    return head('字幕編輯','48 段字幕 · 毫秒由 25 fps 換算',canCaption(role)?btn('srt','匯出 SRT','','primary','downfile',ready?'':'disabled'):'')+
      `<div class="edit-layout"><div>${programView(s)}${transport(ctx)}<p class="spoken" id="spoken"></p></div>
      <section class="pane stack"><h2>字幕區間</h2>
        ${select('caption',s.model.captions.map(v=>[v.id,v.id+'　'+tc(v.start)]),d.id,'字幕編號')}
        ${canCaption(role)?`<div class="pair">${field('begin','入點',d.start)}${field('end','出點',d.end)}</div>
          <label class="field">字幕文字（最多兩行）<textarea id="words" rows="4" maxlength="140">${E(d.text)}</textarea></label>
          ${note(s)}${btn('commit-caption','更新並預覽',d.id,'primary','check')}<p id="caption-hint" role="status">${ready?'可下載已儲存字幕。':'先更新有效區間才能匯出。'}</p>`:`<p>${E(d.text)}</p>`}</section></div>`
  }
  function versions(ctx){
    const {s}=ctx
    return head('版本歷史','最多保留 30 次編輯。',actions(ctx))+
      `<div class="pane stack"><h2>${titles[s.project]} · v${s.model.revision}</h2><p>${s.model.clips.length} 個片段　·　${s.model.captions.length} 段字幕　·　可重做 ${s.future.length} 次</p>
      ${s.past.length?[...s.past].reverse().map(item=>`<div class="row spread"><b>v${item.model.revision+1}　${E(item.reason)}</b><small>${tc(item.playhead)}</small></div>`).join(''):empty('保留原版','在時間軸、混音或字幕編輯後，這裡會顯示每次變更。')}
      ${btn('timeline','回到時間軸','','','cut')}</div>`
  }
  function snapshot(s){
    return structuredClone({project:titles[s.project],fps,duration,tracks,...s.model})
  }
  function output({s,role}){
    const can=editor(role)
    return head('輸出佇列','只下載剪輯決策清單 JSON。影片轉碼與伺服器上傳均未啟用。',can?btn('queue','加入目前快照','','primary','plus'):'')+
      (s.batch.length?`<div class="stack">${can?`<label class="row"><input type="checkbox" id="simulate" ${s.fail?'checked':''}> 模擬下一筆輸出失敗</label>`:''}
        ${s.batch.map(job=>`<article class="pane row spread" data-job="${job.id}"><div><h2>${job.id} · ${job.data.project}</h2>
          <p>v${job.data.revision} · A2　${job.data.mix.A2.db} dB · ${job.data.clips.length} 個片段</p></div>
          ${badge(job.state,job.state==='失敗'?'bad':job.state==='已完成'?'ok':'neutral')}
          <div class="actions">${can&&['待處理','失敗'].includes(job.state)?
            btn('export',job.state==='失敗'?'重試':'輸出 JSON',job.id,'primary','downfile')+btn('cancel-job','取消',job.id):
            job.state==='已完成'?'已下載 1 份':''}</div></article>`).join('')}</div>`:
        empty('尚無輸出項目','可以在混音後選擇「快照加入佇列」。',btn('mixer','音訊混合','','','audio')))
  }
  function insert(ctx){
    const {s}=ctx,track=s.placement
    if(!editable(ctx,track))return fail(ctx,'無法放到鎖定軌。')
    const {inside:a,outside:b,place:t}=s
    if(![a,b,t].every(integer)||a>=b||b>asset(s.media).duration||t+b-a>duration)return fail(ctx,'入點或出點超出可用範圍。')
    const c={id:track+'-N'+(s.serial+1),track,m:s.media,start:t,end:t+b-a,offset:a}
    if(s.model.clips.some(other=>other.track===track&&intersect(other,c)))return fail(ctx,'與原有片段重疊，請重新選擇位置。')
    edit(ctx,'放置 '+c.m,m=>{m.clips.push(c);m.clips.sort((a,b)=>tracks.indexOf(a.track)-tracks.indexOf(b.track)||a.start-b.start)})
    s.serial++;focus(s,c);s.playhead=t;s.mode='program'
    ctx.go('timeline')
  }
  function split(ctx,id){
    const {s}=ctx,c=active(s),f=s.playhead
    if(c.id!==id||!editable(ctx,c.track)||!(c.start<f&&f<c.end))return fail(ctx,'請在選取且未鎖定的片段內分割。')
    const right={...c,id:c.track+'-N'+(++s.serial),start:f,offset:from(c,f)}
    edit(ctx,'分割 '+c.id,m=>m.clips.splice(m.clips.findIndex(d=>d.id===id),1,{...c,end:f},right))
    focus(s,right);ctx.draw();ctx.announce('已分割 · '+c.id+' / '+right.id)
  }
  function trim(ctx,id){
    const {s}=ctx,d=active(s),t=s.trim
    const next=s.model.clips.find(n=>n.track===d.track&&n.start>=d.end)
    if(d.id!==id||!editable(ctx,d.track)||!integer(t)||t<=d.start||t>duration||t>(next?.start??duration))return fail(ctx,'修剪超出軌道或與鄰段重疊。')
    const end=s.snap&&next&&next.start-t<=1?next.start:t
    if(from(d,end)>asset(d.m).duration)return fail(ctx,'來源長度不足。')
    if(end!==d.end)edit(ctx,'修剪 '+d.id,m=>{m.clips.find(c=>c.id===id).end=end})
    s.trim=end;s.notice='';ctx.draw();ctx.announce('結束幀 '+end)
  }
  function jump(ctx,f){
    if(!integer(f)||f>=duration)return fail(ctx,'請輸入 0 至 1399 的整數幀號。')
    pause();ctx.s.notice='';ctx.s.playhead=f;paintNow(ctx.s);ctx.save()
    if($('#play'))$('#play').innerHTML=playingLabel()
    if(ctx.route==='versions')ctx.go('timeline')
    if(ctx.route==='program'&&$('#remark'))$('#remark').setAttribute('aria-description','成片 '+f+' 幀')
  }
  function chooseMedium(s,id){
    if(!asset(id))return
    s.media=id;s.sourceFrame=s.inside=0;s.outside=100;s.notice=''
  }
  // The recovery bin contains four synthetic takes with identical display names.
  // A matching reel, rate and frame count are required before replacing proxy references.
  const reels=[
    {id:'M-24',slate:'B07',rate:30},{id:'M-09',slate:'B07',rate:25},
    {id:'M-32',slate:'A10',rate:25},{id:'M-16',slate:'B07',rate:25}
  ]
  const refs=s=>s.model.clips.filter(c=>c.m==='M-08'||c.proxy==='M-08')
  const baseline=s=>s.batch.find(j=>j.id===s.against)?.data||s.batch[0]?.data||s.past[0]?.model||s.model
  const selectedFrame=m=>f=>m.clips.find(c=>c.track==='V1'&&contains(c,f))
  const frameLabel=(m,f)=>{
    const c=selectedFrame(m)(f),caption=m.captions.find(v=>contains(v,f))
    return (c?c.id+' · '+c.m+' 第 '+from(c,f)+' 幀':'空段')+' / '+(caption?.id||'無字幕')
  }
  function productPane({s,role,route}){
    const targets=refs(s)
    const count=targets.filter(c=>c.proxy).length
    const locked=targets.filter(c=>s.model.locked.includes(c.track))
    const editableCount=targets.length-count-locked.length
    if(route==='source'&&s.media==='M-08'||route==='media'){
      return `<section class="pane stack" id="product"><h2>代理重連　／　M-08 · 夏日潮聲</h2>
        <p>場記 B07 · 25 fps · 900 幀。重連只替換可編輯軌的來源，剪接點和來源偏移不變。</p>
        <div class="row">${badge('已重連 '+count,'ok')}${badge('待重連 '+editableCount)}
        ${badge('鎖軌保留 '+locked.length,'warn')}</div>
        ${locked.length?`<small>保留代理　${locked.map(c=>c.id).join('、')}</small>`:''}
        ${editor(role)&&editableCount?`<div class="actions">${select('match-media',reels.map(r=>[r.id,asset(r.id).name+' '+r.slate+' / '+r.rate+' fps / '+asset(r.id).duration+' 幀']),s.take||'M-24','替換素材')}
          ${btn('product-link','檢查來源並重連','','primary')}</div>`:''}
        ${s.linkError?`<p class="strip-note warn" role="alert">${E(s.linkError)}</p>`:''}
        <div class="actions">${targets.map(c=>btn('product-locate',c.id+' · '+c.m,c.id,'mini')).join('')}</div>
        <a href="#versions">逐幀比對版本</a></section>`
    }
    if(route==='captions'){
      const d=s.model.captions.find(c=>c.id===s.subtitle.id)
      return `<section class="pane stack" id="product"><h2>邊界檢查　／　${d.id}</h2>
        <p>已儲存 ${span(d)}。最後一幀 ${tc(d.end-1)}，下一幀 ${tc(d.end)}。</p>
        <div class="actions">${btn('product-at','最後一幀',d.end-1)}${btn('product-at','下一幀',d.end)}
        <a href="#mixer">到混音台試聽</a></div></section>`
    }
    if(!['versions','output'].includes(route))return ''
    const old=baseline(s),now=s.model,f=s.playhead
    const changes=now.clips.filter(c=>old.clips.find(v=>v.id===c.id)?.m!==c.m)
    const subs=now.captions.filter(c=>JSON.stringify(old.captions.find(v=>v.id===c.id))!==JSON.stringify(c))
    const view=(m,n)=>`<div class="stack"><b>${n} · v${m.revision} · A2 ${m.mix.A2.mute?'靜音':m.mix.A2.db+' dB'}</b>
      <canvas id="check-${n}" width="480" height="270" style="width:100%;max-width:100%" aria-label="${n} 第 ${f} 幀"></canvas>
      <small data-reference="${n}">${frameLabel(m,f)}</small></div>`
    return `<section class="pane stack" id="product"><div class="row spread"><h2>版本比對 · ${tc(f)}</h2>
      ${s.batch.length?select('compare-job',s.batch.map(j=>[j.id,j.id+' · v'+j.data.revision]),s.against||s.batch[0].id,'基準快照'):badge('最早可回讀版本')}</div>
      <div class="pair">${view(old,'基準')}${view(now,'目前')}</div>
      <div class="actions">${btn('product-at','上一幀',clamp(f-1,0,duration-1))}${btn('product-at','下一幀',clamp(f+1,0,duration-1))}
        ${btn('product-source','開啟 M-08 素材重連')}<a href="#captions">字幕編輯</a></div>
      <div class="actions">來源變更或新增 ${changes.length} 段　${changes.map(c=>btn('product-at',c.id,c.start,'mini')).join('')}</div>
      <div class="actions">字幕變更 ${subs.length} 段　${subs.map(d=>btn('product-at',d.id+' '+span(d),d.end,'mini')).join('')}</div>
      <p>已重連 ${count} 段 · 鎖軌保留 ${locked.length} 段。比較最近選取的快照與工作中版本。</p></section>`
  }
  function productAction(ctx,op,id){
    const {s,role,go,draw}=ctx
    if(op==='source'){chooseMedium(s,'M-08');return go('source')}
    if(op==='locate'){
      const c=refs(s).find(v=>v.id===id)
      if(!c)return
      focus(s,c);s.playhead=c.start;return go('inspector')
    }
    if(op==='at'&&integer(+id)&&+id<duration)s.playhead=+id
    if(op==='link'&&editor(role)&&$('#match-media')){
      const r=reels.find(v=>v.id===$('#match-media').value)
      if(!r)return
      s.take=r.id
      const m=asset(r.id),original=asset('M-08')
      s.linkError=r.rate!==fps?'幀率不同，請選 25 fps':m.duration!==original.duration?'總幀數不同，請選 900 幀':
        r.slate!=='B07'||m.name!==original.name?'場記不符，需使用 B07':''
      const changes=refs(s).filter(c=>c.m===original.id&&editable(ctx,c.track)).map(c=>c.id)
      if(!s.linkError&&changes.length)edit(ctx,'重連 M-08 → '+r.id+' · '+changes.length+' 段',model=>{
        for(const c of model.clips)if(changes.includes(c.id)){c.proxy=c.m;c.m=r.id}
      })
    }
    draw()
  }
  function action(ctx,op,id){
    if(op.startsWith('product-'))return productAction(ctx,op.slice(8),id)
    const {s,role,go,draw,announce}=ctx
    if(['timeline','media','source','program','inspector','mixer','output','versions'].includes(op))return go(op)
    if(op==='medium'){chooseMedium(s,id);return go('source')}
    if(op==='project'&&titles[+id]){
      if(+id!==s.project){
        const {archive,...old}=structuredClone(s)
        archive[s.project]=old
        const target=archive[id]||{...seed(''),project:+id,model:project('',+id)}
        delete archive[id]
        Object.assign(s,target,{archive})
      }
      return go('timeline')
    }
    if(op==='play')return play(ctx)
    if(op==='audio'){
      pause();ctx.audioOn=!ctx.audioOn
      announce(ctx.audioOn?'已啟用合成音訊。按播放試聽。':'已靜音')
    }
    if(op==='go'||op==='seek')return jump(ctx,op==='seek'?+id:$('#jump').valueAsNumber)
    if(op==='next'||op==='prev')return jump(ctx,clamp(s.playhead+(op==='prev'?-1:1),0,duration-1))
    if(op==='screen'&&['source','program'].includes(id))s.mode=id
    if(op==='mark-in')s.inside=s.sourceFrame
    if(op==='mark-out')s.outside=s.sourceFrame+1
    if(op==='track'||op==='clip'){
      const c=s.model.clips.find(c=>op==='clip'?c.id===id:c.track===id&&contains(c,s.playhead))||s.model.clips.find(c=>c.track===id)
      if(c){
        focus(s,c)
        if(op==='clip')s.playhead=c.start
        s.notice=''
      }
    }
    if(op==='commit-caption'||op==='srt'){
      const d=s.subtitle
      if(!canCaption(role))return
      if(!cueOK(s,d))return fail(ctx,'請檢查起訖幀、重疊或空白行，最多兩行字幕。')
      if(op==='commit-caption'){
        if(d.id!==id)return
        edit(ctx,'修改字幕 '+d.id,m=>{m.captions[m.captions.findIndex(c=>c.id===id)]={...d}})
        s.playhead=d.start
        announce('')
        draw()
        $('#caption-hint').textContent='已更新字幕 '+id+'，可下載已儲存字幕。'
        return
      }else if(JSON.stringify(d)===JSON.stringify(s.model.captions.find(c=>c.id===d.id))){
        const file=[...s.model.captions].sort((a,b)=>a.start-b.start).map((c,i)=>
          [i+1,ms(c.start)+' --> '+ms(c.end),c.text].join('\n')).join('\n\n')
        return download('takeframe.srt',file+'\n','application/x-subrip')
      }
    }
    if(['place-clip','split','trim-end','undo','redo','queue','cancel-job','export','gain','mute'].includes(op)){
      if(!ctx.allow('editor'))return
      if(op==='place-clip')return insert(ctx)
      if(op==='split')return split(ctx,id)
      if(op==='trim-end')return trim(ctx,id)
      if(op==='undo'||op==='redo')restore(ctx,op==='redo')
      if((op==='gain'||op==='mute')&&editable(ctx,id)&&Object.hasOwn(s.model.mix,id)){
        if(op==='gain'){
          const db=$('#volume-'+id).valueAsNumber
          if(!Number.isInteger(db)||db< -60||db>6)return fail(ctx,'增益請設定為 -60 到 6 dB 的整數。')
          edit(ctx,id+' 音量 '+db+' dB',m=>{m.mix[id].db=db})
        }else edit(ctx,id+' 靜音',m=>{m.mix[id].mute=!m.mix[id].mute})
      }
      if(op==='queue'){
        if(s.batch.length>=24)return fail(ctx,'此示範最多保留 24 筆快照。')
        const job={id:'J-'+pad(s.nextJob++),data:snapshot(s),state:'待處理'}
        s.batch.push(job);announce(job.id+' 已加入佇列')
      }
      if(op==='cancel-job'||op==='export'){
        const job=s.batch.find(j=>j.id===id)
        if(!job||!['待處理','失敗'].includes(job.state))return
        if(op==='cancel-job')job.state='已取消'
        else if(s.fail){s.fail=false;job.state='失敗';announce('本機模擬失敗，快照已保留。','bad')}
        else{
          job.state='已完成'
          download('takeframe-'+id+'.json',JSON.stringify(job.data,null,2)+'\n','application/json')
        }
      }
    }
    draw()
  }
  function input(ctx,el){
    const {s,draw}=ctx
    const id=el.id,val=el.value,n=el.valueAsNumber
    if(id==='search'){s.term=val;draw()}
    if(id==='at')jump(ctx,n)
    if(id==='source-at'){s.sourceFrame=n;paintNow(s)}
    if(id==='ratio'){
      s.ratio=n
      $('.double').style.setProperty('--left',n+'fr')
      $('.double').style.setProperty('--right',100-n+'fr')
    }
    if(id==='zoom'){s.zoom=n;$('.reel').style.width=n*100+'%'}
    if(['inside','outside','trim','place'].includes(id))s[id]=Number.isFinite(n)?n:null
    if(['begin','end','words'].includes(id)){
      if(id==='words')s.subtitle.text=val
      else s.subtitle[id==='begin'?'start':'end']=Number.isFinite(n)?n:null
      const send=$('[data-do=srt]')
      if(send)send.disabled=true
      $('#caption-hint').textContent='修改尚未儲存，先更新有效區間才能匯出。'
    }
  }
  const views={timeline,projects,media:library,source,program,inspector,mixer,captions,versions,output}
  let previous
  Weave.start({id:'cut',name:'Takeframe',avatar:'影',person:'剪輯工作室',section:'青嶼影像',theme:'dark',version:'1.1.0',
    logo:'<span class="blade"></span>',workspace:'<div class="format">25 FPS　/　16:9</div>',
    roles:{editor:'剪輯師',captioner:'字幕員',reviewer:'審片者'},role:new URLSearchParams(location.search).get('task')==='cut-04'?'captioner':'editor',
    scenarios,pages,seed,action,input,render:ctx=>views[ctx.route](ctx)+productPane(ctx),
    change({s,draw},el){
      if(el.id==='match-media')s.take=el.value
      else if(el.id==='compare-job'){s.against=el.value;draw()}
      else if(el.id==='snap')s.snap=el.checked
      else if(el.id==='simulate')s.fail=el.checked
      else if(el.id==='track'){
        s.track=el.value
        const c=s.model.clips.find(d=>d.track===s.track&&contains(d,s.playhead))||s.model.clips.find(d=>d.track===s.track)
        focus(s,c);draw()
      }else if(el.id==='medium'){chooseMedium(s,el.value);draw()}
      else if(el.id==='placement')s.placement=el.value
      else if(el.id==='caption'){
        const d=s.model.captions.find(c=>c.id===el.value)
        s.subtitle={...d};s.playhead=d.start;s.notice='';draw()
      }
    },
    submit({s,draw},el){
      if(el.id==='annotation'&&$('#remark').value.trim()){
        s.notes.push({f:s.playhead,note:$('#remark').value.trim()});draw()
      }
    },
    mount(ctx){
      const {s}=ctx
      paintNow(s)
      for(const [label,model] of [['基準',baseline(s)],['目前',s.model]]){
        const frame=$('#check-'+label)
        if(!frame)continue
        const c=selectedFrame(model)(s.playhead)
        const sub=model.captions.find(v=>contains(v,s.playhead))
        paint(frame,c?.m,c?from(c,s.playhead):0,sub?.text||'')
      }
      for(const c of document.querySelectorAll('canvas[data-thumb]'))paint(c,c.dataset.thumb,325)
      return pause
    },
    key(ctx,e){
      if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button,a,dialog')||!$('#play'))return
      const op=({' ':'play',ArrowLeft:'prev',ArrowRight:'next',s:'split',S:'split'})[e.key]
      if(op&&!(op==='split'&&(ctx.route!=='timeline'||!editor(ctx.role)))){
        e.preventDefault();action(ctx,op,ctx.s.focus);ctx.save()
      }
    },
    switchRole(ctx){
      const {s}=ctx
      ctx.audioOn=false;s.subtitle={...s.model.captions.find(c=>c.id===s.subtitle.id)};s.notice=''
    },
    enter(ctx){
      if(ctx.s!==previous){ctx.audioOn=false;previous=ctx.s}
      ctx.s.notice=''
    }
  })
})()
