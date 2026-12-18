(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,num,range,input,area,tick,pill,facts,meter,line,
    live,pad,table,svg,panel,split,sum,round,toggle,move,clamp,esc,clock}=window.Studio
  const plate=(i,html='',style='')=>`<span class="plate frame-${i}" style="${style}">${html}</span>`
  const stamp=sec=>pad(Math.floor(sec/60))+':'+pad(Math.floor(sec%60))
  const arrow=(key,i,n)=>`<span class="arrows">${[-1,1].map(delta=>action(key+':'+i+':'+delta,delta<0?'↑':'↓','',
    `aria-label="第 ${i+1} 項${delta<0?'上':'下'}移" ${i+delta<0||i+delta>=n?'disabled':''}`)).join('')}</span>`
  const wrap=(html,label='')=>`<div class="stack tight">${label?`<small>${label}</small>`:''}${html}</div>`
  const clip=['雨夜公車','街口','一封信','回到海邊']
  const levels=[66,76,80,92]
  const grade=(s,i)=>`--grade:brightness(${s['ex'+i]}%) saturate(${s['sat'+i]}%)`
  const peak=(s,i)=>round(levels[i]*s['ex'+i]/100)
  const match=s=>`<div class="two keep match">
    ${wrap(plate(s.ref),'參考原片 · '+clip[s.ref])}
    ${wrap(plate(s.shot,'',grade(s,s.shot)),'目標 · '+clip[s.shot])}</div>`
  const curve=s=>{
    const wave=[18,29,36,31,38,48,44,35,49,54,63,60,54,48,67,70,82,85,74,64,63,74,83,86,75,70,66,70,85,91,100,96,76,68,60,41,39,40,26,24]
    return svg(660,135,'示意亮度波形，峰值 '+peak(s,s.shot)+'%',
      `${[20,70,120].map((y,i)=>`<path d="M34 ${y}H650" stroke="${i?'var(--line)':'var(--bad)'}"/><text x="0" y="${y+4}">${100-i*50}</text>`).join('')}
      ${wave.map((value,i)=>`<path d="M${44+i*15} 120V${Math.max(0,120-peak(s,s.shot)*value/100)}" stroke-width="10" stroke="${peak(s,s.shot)*value/100>100?'var(--bad)':'var(--chart)'}"/>`).join('')}`)
  }
  const gradeRows=s=>clip.map((name,i)=>[name,s['ex'+i]+'% / '+s['sat'+i]+'%'])
  registry.chroma={
    dark:true,icon:'eye',kicker:'CHROMA　 /　 SHORT FILM 07',steps:['雙鏡比對','檢查全片','調色紀錄'],
    initial:{shot:1,ref:0,ex0:100,ex1:110,ex2:100,ex3:100,sat0:100,sat1:85,sat2:100,sat3:100,space:0},
    cta:'檢查全片',commit:'保存調色表',
    draw(s){
      const i=s.shot
      return split(panel('監看窗',live(match(s))+
        `<div class="filmstrip">${clip.map((name,j)=>choice('shot',j,i,
          plate(j,'',grade(s,j))+`<span>${pad(j+1)}　${name}</span>`,'shot')).join('')}</div>`,
        pill('參考原片 / 調整後'))+
        panel('亮度監看',live(curve(s)),'<small>模擬亮度 · 上限 100%</small>'),
        panel(clip[i],select(s,'ref','參考鏡頭',clip)+range(s,'ex'+i,'亮度',60,155,'%')+
          range(s,'sat'+i,'飽和度',0,180,'%')+live(facts(['原片峰值',levels[i]+'%'],['調整後峰值',peak(s,i)+'%','',peak(s,i)>100?'bad':'ok']))+
          `<div class="wheels">${['陰影','中間調','高光'].map((k,n)=>action('preset:'+n,`<i></i>${k}`)).join('')}</div>
          <small>選擇亮度預設後，仍可逐鏡微調。</small>`+action('neutral',icon('reset')+' 還原此鏡')))
    },
    click(s,cmd,[n]){
      const [ev,sat]=cmd==='neutral'?[100,100]:[[83,115],[105,105],[130,80]][+n]
      s['ex'+s.shot]=ev
      s['sat'+s.shot]=sat
    },
    issue(s){
      const i=levels.findIndex((_,j)=>peak(s,j)>100)
      if(i>=0)return [clip[i]+'的亮度超過 100%，高光會溢出。','壓回上限',{shot:i,['ex'+i]:Math.floor(10000/levels[i])},'ex'+i]
    },
    proof:match,
    summary:s=>[...gradeRows(s),['輸出註記',s.space?'放映版':'網路版']],
    review:s=>seg(s,'space',['網路版','放映版'],'交付版本')+'<p>調色表依序記錄亮度和飽和度。波形使用預先設定的樣本，下載內容為參數，不會轉碼影片。</p>',
    export:s=>({shots:clip.map((name,i)=>({name,brightness:s['ex'+i],saturation:s['sat'+i],peak:peak(s,i)}))})
  }

  const chinese=['每一件玻璃都有自己的時間。','透過顏色，讓光有了形狀。','午後的工房格外安靜。','直到它冷卻，才算完成。']
  const english=['Each piece of glass has its own time.','Color gives light a shape.','The workshop falls quiet in the afternoon.','It is only finished when it cools.']
  const count=txt=>[...txt.replace(/\s/g,'')].length
  const subs=s=>chinese.map((_,i)=>{
    const zh=s['zh'+i].trim(),en=s['en'+i].trim(),duration=s['duration'+i]
    return {zh,en,duration,start:i*4,end:i*4+duration,zc:round(count(zh)/duration),ec:round(count(en)/duration)}
  })
  const subFrame=s=>{
    const {zh,en}=subs(s)[s.cue]
    return plate(s.cue,`<span class="subtitles"><b>${esc(zh)}</b>${s.lang?'':`<span>${esc(en)}</span>`}</span>`)
  }
  const vttTime=sec=>'00:'+stamp(sec)+'.'+String(Math.round((sec%1)*1000)).padStart(3,'0')
  const cueText=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  registry.subtext={
    icon:'file',kicker:'SUBTEXT　/　GLASSWORKS · 00:16',steps:['逐句校訂','匯出設定','校訂紀錄'],cta:'檢查字幕',commit:'產生字幕',format:'WebVTT',
    initial:{cue:0,lang:0,...Object.fromEntries(chinese.flatMap((v,i)=>[['zh'+i,v],['en'+i,english[i]],['duration'+i,4]]))},
    draw(s){
      const i=s.cue,c=subs(s)[i]
      return split(panel('工房的午後',live(subFrame(s))+
        `<div class="stack tight">${subs(s).map(({start,zh},j)=>choice('cue',j,i,
          `<span class="mono">${stamp(start)}</span><b data-live>${esc(zh)}</b>${icon('next',15)}`,'cue-line')).join('')}</div>`,
        seg(s,'lang',['中英','中文'],'字幕顯示')),
        panel('第 '+(i+1)+' 句',input(s,'zh'+i,'繁體中文',45)+input(s,'en'+i,'英文',100)+
          range(s,'duration'+i,'顯示秒數',1,4,' 秒',.5)+
          live(facts(['中文字 / 秒',c.zc,'上限 6',c.zc>6?'bad':'ok'],['英文字 / 秒',c.ec,'上限 16',c.ec>16?'bad':'ok'])+
            line([['入點',vttTime(c.start)],['出點',vttTime(c.end)]]),'stack')+action('restore-cue','還原此句')))
    },
    click(s){
      s['zh'+s.cue]=chinese[s.cue]
      s['en'+s.cue]=english[s.cue]
      s['duration'+s.cue]=4
    },
    issue(s){
      const rows=subs(s)
      const i=rows.findIndex(c=>!c.zh||!c.en||c.zc>6||c.ec>16)
      if(i<0)return
      const c=rows[i],ok=c.zh&&c.en&&count(c.zh)<=24&&count(c.en)<=64
      return ['第 '+(i+1)+' 句'+(!c.en||!c.zh?'仍有空白文字。':'閱讀速度超標。'),ok?'延長至 4 秒':'還原此句',
        {cue:i,['duration'+i]:4,...(ok?{}:{['zh'+i]:chinese[i],['en'+i]:english[i]})},'zh'+i]
    },
    summary:s=>[['字幕版本',s.lang?'繁體中文':'中英雙語'],['共計','4 句'],['最大中文速度',Math.max(...subs(s).map(v=>v.zc))+' 字/秒'],['最後出點',vttTime(subs(s).at(-1).end)]],
    proof:subFrame,
    review:s=>seg(s,'lang',['中英雙語','繁體中文'],'輸出語言')+
      `<ol class="export-lines">${subs(s).map(c=>`<li>${esc(c.zh)}${s.lang?'':`<br>${esc(c.en)}`}</li>`).join('')}</ol>`,
    file:s=>({ext:'vtt',type:'text/vtt',body:'WEBVTT\n\n'+subs(s).map(c=>vttTime(c.start)+' --> '+vttTime(c.end)+'\n'+cueText(c.zh)+(s.lang?'':'\n'+cueText(c.en))).join('\n\n')+'\n'})
  }

  const speech=[
    ['主持人',18,'清晨四點半，第一批載滿蔬菜的小貨車抵達了。','第一班車'],
    ['來賓',12,'等一下，我先把麥克風移近一點。','收音調整'],
    ['主持人',21,'你還記得小時候來市場，第一個聽見的聲音嗎？','最早的聲音'],
    ['來賓',33,'是推車。鐵輪滾過石板的聲音，從巷尾一直滾進客廳。','穿過老街'],
    ['來賓',25,'再來是豆漿舖掀開鍋蓋，蒸氣掠過玻璃，留下一層霧。','豆漿的香氣'],
    ['主持人',29,'天亮了。下一站，我們沿著市場前的街道走到碼頭。','走向碼頭']
  ]
  function cuts(s){
    let start=0
    return s.order.filter(i=>s.keep.includes(i)).map(i=>{
      const [who,length,text,name]=speech[i]
      start+=length
      return {source:i+1,who,name,text,start:start-length,end:start,length}
    })
  }
  const showLength=s=>sum(cuts(s).map(c=>c.length))
  const tape=s=>`<div class="tape">${cuts(s).map(v=>`<span style="flex:${v.length}">${pad(v.source)}</span>`).join('')}</div>`
  registry.aircut={
    icon:'pulse',kicker:'MARKET RADIO   /   EPISODE 12',steps:['聲音剪輯','節目順序','剪輯紀錄'],cta:'核對播出長度',commit:'保存剪輯表',
    initial:{order:[0,1,2,3,4,5],keep:[0,2,3,5],budget:110,notes:true},
    draw(s){
      return split(panel('市場甦醒之前',speech.map((v,i)=>{
        const selected=s.keep.includes(i)
        return action('keep:'+i,`<span class="speaker">${v[0]}<small>${v[1]} 秒</small></span><span>${v[2]}</span>${icon(selected?'check':'plus')}`,
          'transcript',`aria-pressed="${selected}"`)
      }).join(''),'<small>逐字稿 · 原始順序</small>'),
      panel('節目串接',tape(s)+facts(['已選',stamp(showLength(s))],['可用',stamp(s.budget),'',showLength(s)>s.budget?'bad':'ok'])+
        seg(s,'budget',[[95,'1:35'],[110,'1:50'],[130,'2:10']],'節目長度')+
        cuts(s).map((v,j)=>`<div class="row"><b>${stamp(v.start)}　${v.name}</b>${arrow('reorder',j,s.keep.length)}</div>`).join('')))
    },
    click(s,cmd,[a,d]){
      if(cmd==='keep')s.keep=toggle(s.keep,+a)
      if(cmd==='reorder'){
        const order=cuts(s).map(c=>c.source-1)
        move(order,+a,+d)
        s.order=[...order,...s.order.filter(i=>!order.includes(i))]
      }
    },
    issue(s){
      if(cuts(s)[0]?.source!==1)return ['開場必須排在第一段。','把開場放回第一段',v=>{
        v.keep=[...new Set([0,...v.keep])]
        v.order=[0,...v.order.filter(i=>i!==0)]
      }]
      if(s.keep.length<2)return ['請至少保留一段訪談。','補上來賓回憶',{keep:[0,3]}]
      if(showLength(s)>s.budget)return ['節目超過播出長度。','刪減至可用時間',v=>{
        for(const i of [1,4,5,2]){
          if(showLength(v)<=v.budget)break
          v.keep=v.keep.filter(k=>k!==i)
        }
      }]
    },
    proof:tape,summary:s=>[['節目','市場甦醒之前'],['播出長度',stamp(showLength(s))],['順序',cuts(s).map(v=>v.name).join(' → ')],['包含逐字稿',s.notes?'是':'否']],
    review:s=>tick(s,'notes','一併匯出逐字稿')+line(cuts(s).map(c=>[stamp(c.start),c.who+' · '+c.name])),
    export:s=>({edits:cuts(s).map(({text,...part})=>s.notes?{...part,text}:part)})
  }

  const lights=['#ff6a8b','#ffaa4e','#5af8fc','#408cff','#ea80ff','#ae72ff']
  const scenes=[['城市入夜',[95,35,90,77,100,95]],['琥珀獨白',[73,96,12,0,0,22]],['水藍尾聲',[0,0,92,98,30,66]]]
  const minFade=s=>Math.max(1,Math.ceil(Math.max(...lights.map((_,i)=>Math.abs(s['level'+i]-scenes[0][1][i])))/30))
  const theater=s=>svg(720,322,'舞台亮度示意，六區依次為 '+lights.map((_,i)=>s['level'+i]+'%').join('、'),
    `<defs>${lights.map((color,i)=>`<linearGradient id="beam${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".97"/><stop offset="1" stop-color="${color}" stop-opacity=".23"/></linearGradient>`).join('')}</defs>
    <rect width="720" height="322" rx="12" fill="#090910"/>
    <path fill="#191727" d="M62 225H658L720 291H0Z"/>
    <path stroke="#666374" stroke-width="3" d="M36 24H684M0 293H720"/>
    ${lights.map((color,i)=>{
      const x=72+i*115,y=259+(i%2)*12
      const center=x+(i<3?56:-56)
      return `<rect x="${x-17}" y="22" width="34" height="24" rx="4" fill="#494359"/>
        <g data-beam="${i}" opacity="${s['level'+i]/100}"><path fill="url(#beam${i})" d="M${x-14} 46h28L${center+89} ${y}h-178Z"/>
        <ellipse cx="${center}" cy="${y}" rx="90" ry="14" fill="${color}" opacity=".68"/></g>`
    }).join('')}<g fill="#080811"><path d="M342 266l5-86q12-9 26 0l5 86h-11l-7-44-7 44Z"/><circle cx="360" cy="161" r="13"/></g>`)
  registry.lumos={
    icon:'sun',dark:true,kicker:'STAGE 01　/　LX REHEARSAL',steps:['舞台預演','轉場提示','提示紀錄'],
    initial:{scene:1,fade:5,trigger:0,...Object.fromEntries(scenes[1][1].map((v,i)=>['level'+i,v]))},
    cta:'核對轉場',commit:'記錄燈光提示',
    draw(s){
      return split(panel('城市入夜 → '+scenes[s.scene][0],live(theater(s))+
        `<div class="lights">${lights.map((color,i)=>`<div class="fader" style="--lamp:${color}">${range(s,'level'+i,'L'+pad(i+1),0,100,'%')}</div>`).join('')}</div>`,
        action('play-cue',icon('play')+' 試播')),
        panel('目標場景',scenes.map(([name,levels],i)=>choice('scene',i,s.scene,
          `<b>${name}</b><span class="light-keys">${levels.map((v,j)=>`<i style="background:${lights[j]};opacity:${v/100}"></i>`).join('')}</span>`,'light-scene')).join('')+
          range(s,'fade','漸變時間',1,12,' 秒')+live(facts(['最低秒數',minFade(s)+' s'],['變化率',round(Math.max(...lights.map((_,i)=>Math.abs(s['level'+i]-scenes[0][1][i])))/s.fade)+'%/s','',s.fade<minFade(s)?'bad':'ok']))+
          '<small>以每秒 30 個百分點為這場排演的上限。舞台示意不會連接燈具。</small>'))
    },
    change(s,key){if(key==='scene')scenes[s.scene][1].forEach((v,i)=>{s['level'+i]=v})},
    click(s,cmd,args,{announce}){
      if(cmd==='play-cue'){
        const duration=Math.max(minFade(s),s.fade)
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){announce('已顯示轉場終點');return false}
        document.querySelectorAll('[data-beam]').forEach((el,i)=>{
          for(const a of el.getAnimations())a.cancel()
          el.animate([{opacity:scenes[0][1][i]/100},{opacity:s['level'+i]/100}],{duration:duration*1000})
        })
        announce('以 '+duration+' 秒預演轉場')
        return false
      }
    },
    issue:s=>s.fade<minFade(s)?['目前亮度變化太快。','改為 '+minFade(s)+' 秒',{fade:minFade(s)},'fade']:null,
    proof:theater,summary:s=>[['目標場景',scenes[s.scene][0]],['燈區亮度',lights.map((_,i)=>s['level'+i]+'%').join(' · ')],['轉場',s.fade+' 秒'],['觸發',s.trigger?'跟隨上一場':'手動 GO']],
    review:s=>seg(s,'trigger',['手動 GO','跟隨上一場'],'啟動方式')+line(lights.map((_,i)=>['L'+pad(i+1),scenes[0][1][i]+'% → '+s['level'+i]+'%']))
  }

  const jobs=[['Knot / 結',[[5,7],[18,21],[45,50]]],['Plush / 絨',[[14,22],[35,42]]],['Mint / 晶',[[32,48]]],['Fold / 摺',[[1,4],[17,20],[58,60]]]]
  const machines=[['Studio 02',7],['Lab 08',0],['North 12',4]]
  const gaps=s=>jobs[s.job][1].filter((_,i)=>s.chunks.includes(i))
  const frames=s=>sum(gaps(s).map(([lo,hi])=>hi-lo+1))
  const missing=s=>jobs[s.job][1].flatMap(([lo,hi])=>Array.from({length:hi-lo+1},(_,i)=>lo+i))
  const tiles=s=>`<div class="tiles">${Array.from({length:60},(_,i)=>{
    const v=i+1,pending=missing(s).includes(v),picked=gaps(s).some(([lo,hi])=>lo<=v&&hi>=v)
    return `<span class="${picked?'selected':pending?'pending':''}">${pad(v)}</span>`
  }).join('')}</div>`
  registry.renderbay={
    icon:'layers',kicker:'RENDERBAY　/　BATCH 08',steps:['檢查缺格','派送摘要','補算紀錄'],cta:'整理補算工作',commit:'加入補算佇列',
    initial:{job:0,chunks:[0,1,2],worker:0,order:0},
    draw(s){
      return split(panel('作品 · '+jobs[s.job][0],
        `<div class="filmstrip">${jobs.map(([name],i)=>choice('job',i,s.job,plate(i)+name,'shot')).join('')}</div>`+
        tiles(s)+'<small>灰底為已完成，外框標記缺格，實心為本次要補算的影格。</small>',pill((60-missing(s).length)+' / 60 已完成')),
      panel('缺格範圍',jobs[s.job][1].map(([lo,hi],i)=>action('chunk:'+i,
        `<b>F${pad(lo)} — F${pad(hi)}</b><span>${hi-lo+1} 格</span>`,'light-scene',`aria-pressed="${s.chunks.includes(i)}"`)).join('')+
        select(s,'worker','渲染節點',machines.map(([name,sec])=>name+' · '+(sec?sec+' 秒 / 格':'離線')))+
        facts(['已選',frames(s)+' 格'],['預估時間',machines[s.worker][1]?stamp(frames(s)*machines[s.worker][1]):'—'])))
    },
    change(s,key){if(key==='job')s.chunks=jobs[s.job][1].map((_,i)=>i)},
    click(s,cmd,[i]){if(cmd==='chunk')s.chunks=toggle(s.chunks,+i)},
    issue(s){
      if(!frames(s))return ['未選取任何缺格範圍。','選取所有缺格',{chunks:jobs[s.job][1].map((_,i)=>i)}]
      if(!machines[s.worker][1])return ['節點處於離線狀態。','改派 North 12',{worker:2},'worker']
    },
    proof:tiles,
    summary:s=>[['作品',jobs[s.job][0]],['節點',machines[s.worker][0]],['影格',frames(s)+' 格'],['時間',stamp(frames(s)*machines[s.worker][1])],['順序',s.order?'短區間優先':'原始順序']],
    review:s=>seg(s,'order',['原始順序','短區間優先'],'處理順序')+
      line(dispatch(s).map(([lo,hi])=>['F'+pad(lo)+' — F'+pad(hi),(hi-lo+1)*machines[s.worker][1]+' 秒'])),
    export:s=>({rangesInclusive:dispatch(s)})
  }
  function dispatch(s){
    const list=gaps(s)
    return s.order?list.sort(([a,b],[c,d])=>(b-a)-(d-c)):list
  }

  const cams=['主唱特寫','全景','鼓手','貝斯']
  const channels=['直接切','疊化 12 格','疊化 25 格']
  const screen=(cam,label,cls,lower='')=>`<figure class="monitor ${cls}">${plate(cam,`<span class="tally">${label}　${pad(cam+1)}</span>${lower?`<span class="lower">${esc(lower)}</span>`:''}`)}
      <figcaption>${cams[cam]}</figcaption></figure>`
  const preview=s=>`<div class="two monitors">${screen(s.cue,s.cue===3?'訊號中斷':'PREVIEW','preview',s.caption?s.title:'')+screen(s.live,'PROGRAM','program',s.currentTitle)}</div>`
  registry.cuecast={
    dark:true,icon:'screen',kicker:'CUECAST  /  NIGHT SAIL   ·   25 FPS',steps:['現場監看','切換核對','導播紀錄'],cta:'準備切換',commit:'TAKE · 切換',
    initial:{live:1,cue:0,title:'理空樂團 · 夜航',caption:true,currentTitle:'',method:1},
    draw(s){
      return panel('舞台 A　/　彩排',live(preview(s))+
        `<div class="filmstrip">${cams.map((name,i)=>choice('cue',i,s.cue,
          plate(i)+`<span>${i+1}　${name}　${i===3?'中斷':i===s.live?'播出':i===s.cue?'預監':'可用'}</span>`,'shot')).join('')}</div>`,
        pill('模擬訊號 3 / 4','warn'))+`<section class="console-controls">${tick(s,'caption','顯示下標')+input(s,'title','節目下標',30)+seg(s,'method',channels,'轉場方式')+action('review','TAKE '+icon('next'),'primary')}</section>`
    },
    issue(s){
      const standby=[0,1,2].find(i=>i!==s.live)
      if(s.cue===3 || s.cue===s.live)return [s.cue===3?'貝斯機位訊號中斷。':'此鏡頭已在播出中。','改用'+cams[standby],{cue:standby},'cue']
      if(s.caption&&!s.title.trim())return ['節目下標為空白。','隱藏下標',{caption:false}]
    },
    proof:preview,
    summary:s=>[['切出鏡頭',cams[s.cue]],['原播出',cams[s.live]],['轉場',channels[s.method]],['下標',s.caption?s.title:'不顯示']],
    review:s=>seg(s,'method',channels,'轉場方式')+'<p>確認後新鏡頭移到 PROGRAM，原播出鏡頭留在預監。實際訊號不受影響。</p>',
    save(record,s){
      s.currentTitle=s.caption?s.title:''
      const prior=s.live
      s.live=s.cue
      s.cue=prior
    },
    receipt:s=>screen(s.cue,'PROGRAM','program',s.caption?s.title:'')
  }

  const assets=['稜線上的旅人','碎浪','海角燈塔','向前的腳步']
  const tc=frame=>'00:'+stamp(frame/25)+':'+pad(frame%25)
  function intersections(s){
    return assets.flatMap((name,i)=>{
      const start=Math.max(i*300,s.in),end=Math.min(i*300+300,s.out)
      return start<end?[{name,from:start-i*300,toExclusive:end-i*300,outputFrom:start-s.in,length:end-start}]:[]
    })
  }
  const ruler=s=>`<div class="ruler">
      <div class="times">${[0,12,24,36,48].map(sec=>`<span>${stamp(sec)}</span>`).join('')}</div>
      <div class="lane video">${assets.map((name,i)=>action('seek:'+i,plate(i)+`<span>${name}</span>`,'clip')).join('')}</div>
      <div class="lane captions">${['沿著海岸，往北。','聽見浪的呼吸','越過最後一座岬角','繼續走吧。'].map(t=>`<span>${t}</span>`).join('')}</div>
      <div class="lane audio-bars">${Array.from({length:140},(_,i)=>`<i style="height:${15+Math.round(Math.abs(Math.sin(i*2.1)*Math.cos(i*.24))*85)}%"></i>`).join('')}</div>
      <div class="edit-range" style="left:${s.in/12}%;width:${Math.max(0,(s.out-s.in)/12)}%"></div>
      ${s.marks.map(frame=>`<i class="locator" style="left:${frame/12}%"></i>`).join('')}
      <i class="playhead" style="left:${s.at/12}%"></i></div>`
  const segments=s=>table(['素材','入點','出點（不含）','長度'],intersections(s).map(v=>[v.name,tc(v.from),tc(v.toExclusive),v.length+' 格']),'來源素材時間碼')
  registry.cutline={
    dark:true,icon:'layers',kicker:'CUTLINE   /   COAST　25 FPS　·　00:48',steps:['時間軸','輸出預覽','剪輯紀錄'],cta:'核對輸出',commit:'建立剪輯表',
    keys:{i:'set:in',o:'set:out',m:'mark',arrowleft:'jog:-1',arrowright:'jog:1'},
    initial:{at:425,in:125,out:1030,marks:[314,822],sound:true},format:'剪輯表',
    draw(s){
      return split(panel('節目監看',live(plate(Math.floor(s.at/300),`<span class="tc">${tc(s.at)}</span>`))+
        range(s,'at','播放頭',0,1199,' 格')+
        `<div class="transport">${action('jog:-1','−1 格')+action('set:in','I　設入點')+action('mark','M　標記')+action('set:out','O　設出點')+action('jog:1','+1 格')}</div>`,
        pill('1920 × 1080')),
        panel('輸出區間',`<div class="two keep">${num(s,'in','入點',0,1199,'格')+num(s,'out','出點',1,1200,'格')}</div>`+
          live(facts(['有效格數',Math.max(0,s.out-s.in)],['長度',round(Math.max(0,s.out-s.in)/25,2)+' 秒'])+
            line([['開始',tc(s.in)],['結束（不含）',tc(s.out)],['參與片段',intersections(s).length+' 段']]),'stack')+
            '<h3>剪輯標記</h3><div class="row">'+(s.marks.map(f=>action('locate:'+f,tc(f),'mono')).join('')||'<small>按 M 加入標記</small>')+'</div>'+tick(s,'sound','包含現場聲')))+
        live(ruler(s),'timeline-box')
    },
    click(s,cmd,[v]){
      if(cmd==='seek')s.at=+v*300
      if(cmd==='locate')s.at=+v
      if(cmd==='set')s[v]=Math.max(s.at,v==='out'?1:0)
      if(cmd==='mark')s.marks=toggle(s.marks,s.at).sort((a,b)=>a-b)
      if(cmd==='jog')s.at=clamp(s.at+(+v),0,1199)
    },
    issue:s=>s.in>=s.out?['出點必須在入點之後。','向後取最多 5 秒',{out:Math.min(1200,s.in+125)},'out']:null,
    proof:segments,
    summary:s=>[['區間',tc(s.in)+' → '+tc(s.out)],['輸出',(s.out-s.in)+' 格'],['整格幀率','25 fps'],['區間標記',s.marks.filter(f=>f>=s.in&&f<s.out).length],['現場聲',s.sound?'保留':'略過']],
    review:s=>tick(s,'sound','保留現場聲')+'<p>輸出逐格剪輯決定表。區間包含入點幀，不含出點幀。超出區間的標記不匯出。</p>',
    export:s=>({fps:25,start:s.in,endExclusive:s.out,clips:intersections(s),markers:s.marks.filter(f=>f>=s.in&&f<s.out).map(f=>f-s.in),sound:s.sound})
  }

  const shooting=[
    ['月台等候','遠景','月台',25],['傘下回望','近景','站外',18],
    ['握緊傘柄','特寫','站外',12],['列車進站','中景','月台',30]
  ]
  const schedule=s=>{
    let t=s.hour*60+s.minute
    return s.order.map((idx,i)=>{
      const [title,size,location,mins]=shooting[idx]
      const change=i && location!==shooting[s.order[i-1]][2]?10:0
      t+=change+mins
      return {title,size,location,change,start:t-mins,end:t}
    })
  }
  const scheduleProof=s=>line(schedule(s).map(v=>[v.title,clock(v.start)+' – '+clock(v.end)+' · '+v.location]))
  registry.takebook={
    icon:'file',kicker:'SHOT BOOK　/　雨天月台　SC. 04',steps:['今日鏡序','通告預覽','拍攝紀錄'],
    cta:'檢查日照',initial:{order:[0,1,2,3],hour:15,minute:30,meet:0},commit:'建立通告',
    draw(s){
      const slots=schedule(s),end=slots.at(-1).end
      return split(`<div class="story-grid">${s.order.map((idx,i)=>{
        const shot=slots[i]
        return `<section class="story stack tight"><div class="row"><b>SHOT　${pad(idx+1)}</b>${arrow('swap-shot',i,4)}</div>
          ${plate(idx)}<div class="row"><h2>${shot.title}</h2><small>${shot.size} · ${shot.location}</small></div>
          <p>${clock(shot.start)} – ${clock(shot.end)}　${shot.change?'含轉場前置 10 分鐘':'原地開拍'}</p></section>`
      }).join('')}</div>`,
      panel('拍攝時程',`<div class="two keep">${select(s,'hour','開拍時間',[[14,'14 時'],[15,'15 時'],[16,'16 時'],[17,'17 時']])+
        select(s,'minute','分鐘',[0,15,30,45].map(v=>[v,pad(v)+' 分']))}</div>`+
        facts(['收工',clock(end),'日落 17:40',end>1060?'bad':'ok'],['轉場',sum(slots.map(v=>v.change))+' 分'])+
        scheduleProof(s)+action('group-shots','依地點集中拍攝')))
    },
    click(s,cmd,[i,d]){
      if(cmd==='swap-shot')move(s.order,+i,+d)
      if(cmd==='group-shots')s.order=[0,3,1,2]
    },
    issue:s=>schedule(s).at(-1).end>1060?['日落前無法拍完，請調整開拍時間或減少轉場。','提前至 15:30',{hour:15,minute:30},'hour']:null,
    summary:s=>[['第一鏡',schedule(s)[0].title],['開拍',clock(s.hour*60+s.minute)],['收工',clock(schedule(s).at(-1).end)],['集合地點',s.meet?'車站入口':'月台候車區']],
    proof:scheduleProof,review:s=>seg(s,'meet',['月台候車區','車站入口'],'集合地點')+'<p>分鏡卡上的鏡號不會隨拍攝順序更改。跨地點預留 10 分鐘。</p>',
    export:s=>({shots:schedule(s)})
  }

  // A deterministic, short stereo phrase. Meters and export use the same samples.
  const tracks=['鼓組','低音','電琴','旋律']
  const rate=22050,framesPerBeat=Math.round(rate*60/96)
  const length=framesPerBeat*4
  const seeds=tracks.map((_,i)=>Float32Array.from({length},(_,frame)=>{
    const beat=Math.floor(frame/framesPerBeat),t=(frame%framesPerBeat)/rate
    const freq=[[54,54,54,54],[82,98,110,98],[330,392,440,392],[660,784,880,990]][i][beat]
    const decay=i===0?12:i===3?7:3
    return Math.sin(2*Math.PI*freq*t)*Math.exp(-decay*t)*Math.min(1,t*60)*Math.min(1,(framesPerBeat-frame%framesPerBeat)/90)
  }))
  let cached
  function mix(s){
    const key=JSON.stringify(s)
    if(cached?.key===key)return cached
    const channels=[new Float32Array(length),new Float32Array(length)]
    const peaks=[0,0]
    for(const ch of [0,1]){
      for(const [i,seed] of seeds.entries()){
        if(s['mute'+i])continue
        const level=s['gain'+i]/100 * (1+(ch?1:-1)*s['pan'+i]/100)/2 * s.master/100
        for(let f=0;f<length;f++)channels[ch][f]+=seed[f]*level
      }
      for(const v of channels[ch])peaks[ch]=Math.max(peaks[ch],Math.abs(v))
    }
    return cached={key,channels,peaks}
  }
  function wave(s){
    const {channels,peaks}=mix(s)
    const bars=channels.map((data,ch)=>{
      let paths=''
      for(let i=0;i<148;i++){
        let height=0
        for(let j=Math.floor(data.length*i/148);j<Math.floor(data.length*(i+1)/148);j++)height=Math.max(height,Math.abs(data[j]))
        const h=round(Math.min(32,height*31))
        paths+=`M${i*4+25} ${39+ch*78-h}v${2*h}`
      }
      return `<text x="0" y="${44+ch*78}">${ch?'R':'L'}</text><path stroke="${peaks[ch]>=1?'var(--bad)':ch?'var(--chart)':'var(--accent)'}" stroke-width="2.6" d="${paths}"/>`
    }).join('')
    return svg(620,156,'合成立體聲片段，左聲道和右聲道的振幅',bars)
  }
  const peakDb=peak=>peak?round(20*Math.log10(peak))+' dBFS':'靜音'
  function wav(s){
    const {channels}=mix(s)
    const bytes=new ArrayBuffer(44+length*4),out=new DataView(bytes)
    const tag=(i,text)=>[...text].forEach((c,j)=>out.setUint8(i+j,c.charCodeAt(0)))
    tag(0,'RIFF');out.setUint32(4,bytes.byteLength-8,true);tag(8,'WAVEfmt ')
    out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,2,true)
    out.setUint32(24,rate,true);out.setUint32(28,rate*4,true);out.setUint16(32,4,true);out.setUint16(34,16,true)
    tag(36,'data');out.setUint32(40,length*4,true)
    for(let f=0;f<length;f++)for(const ch of [0,1])
      out.setInt16(44+f*4+ch*2,Math.round(clamp(channels[ch][f],-1,1)*32767),true)
    return {ext:'wav',type:'audio/wav',body:bytes}
  }
  let previewAudio
  function stop(){
    if(!previewAudio)return
    previewAudio.pause()
    URL.revokeObjectURL(previewAudio.src)
    previewAudio=null
  }
  window.addEventListener('pagehide',stop)
  window.addEventListener('hashchange',stop)
  const meterPair=s=>facts(...mix(s).peaks.map((v,i)=>[i?'右峰值':'左峰值',peakDb(v),'',v>=1?'bad':'ok']))
  registry.mixroom={
    dark:true,icon:'pulse',kicker:'MIXROOM　/　STEREO 　96 BPM',steps:['混音台','輸出檢查','音檔紀錄'],
    initial:{gain0:53,gain1:42,gain2:34,gain3:48,pan0:0,pan1:-15,pan2:-42,pan3:52,
      mute0:false,mute1:false,mute2:false,mute3:false,master:85},
    cta:'檢查峰值',commit:'產生立體聲',format:'WAV',
    draw(s){
      return split(`<div class="mix-channels">${tracks.map((name,i)=>`<section class="channel stack"><small>CH ${pad(i+1)}</small><h2>${name}</h2>
        <div class="knob" style="--turn:${s['pan'+i]}deg" data-live></div>
        ${range(s,'pan'+i,'聲像',-100,100)}
        ${range(s,'gain'+i,'音軌增益',0,150,'%')}
        ${tick(s,'mute'+i,'靜音')}</section>`).join('')}</div>`+
        panel('混音訊號',live(wave(s)),'<small>實際取樣 · 4 拍</small>'),
        panel('主輸出',live(meterPair(s))+range(s,'master','總增益',10,180,'%')+
          action('listen',icon('play')+' 試聽 4 拍')+action('silence','停止試聽')+
          '<p class="hint">向左為負，向右為正。峰值須低於 0 dBFS。試聽音量為輸出的 20%。</p>',pill('L / R')))
    },
    change:stop,
    click(s,cmd,args,{announce,el}){
      stop()
      if(cmd==='listen'){
        const err=this.issue(s)
        const report=message=>{
          announce(message)
          const note=el.parentElement.querySelector('.hint')
          if(note)note.textContent=message
        }
        if(err){report(err[0]);return false}
        previewAudio=new Audio(URL.createObjectURL(new Blob([wav(s).body],{type:'audio/wav'})))
        previewAudio.volume=.2
        previewAudio.onended=()=>{stop();report('試聽結束')}
        previewAudio.play().then(()=>report('正在試聽 4 拍')).catch(()=>report('無法播放，請核對瀏覽器音訊權限。'))
      }
      if(cmd==='silence')return '已停止試聽'
      return false
    },
    issue(s){
      const peak=Math.max(...mix(s).peaks)
      if(peak>=1)return ['輸出峰值過高，會造成削波。','降低總增益',{master:Math.floor(s.master*.9/peak)},'master']
      if(!peak)return ['沒有可聽見的音軌。','打開旋律',{mute3:false,gain3:48},'gain3']
    },
    proof:wave,summary:s=>[['檔案格式','PCM 16 bit · 22,050 Hz'],['總增益',s.master+'%'],['左峰值',peakDb(mix(s).peaks[0])],['右峰值',peakDb(mix(s).peaks[1])]],
    review:s=>line(tracks.map((name,i)=>[name,s['mute'+i]?'靜音':s['gain'+i]+'% · 聲像 '+s['pan'+i]]))+
      '<p>以這四軌合成訊號產生約 2.5 秒的本機立體聲檔案。</p>',
    file:wav
  }
})()
