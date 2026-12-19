(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,num,range,input,area,tick,pill,facts,meter,line,
    live,feature,photo,cover,money,pad,clock,svg,table,panel,split,sum,round,toggle,move,clamp,esc}=studio
  const primary=text=>action('review',text+icon('next'),'primary')

  const tideDays=['06.06','06.07','06.08']
  const tides=[
    [65,70,81,100,117,135,148,150,136,121,102,95],
    [139,153,154,145,128,106,88,65,50,60,80,104],
    [60,55,63,77,96,122,143,167,171,165,140,111]
  ]
  const lessons=[['初學團體班',80,120,1600],['個人練習',125,170,2400]]
  const oceanTime=k=>clock((6+k)*60)
  const matchesTide=(s,i)=>{
    const [,low,high]=lessons[s.course]
    const t=tides[s.day][i]
    return t>=low&&t<=high
  }
  const windowAt=s=>[...tides[s.day].keys()].map(i=>(s.slot+i+1)%12).find(i=>matchesTide(s,i))
  const sea=s=>{
    const pts=tides[s.day].map((v,i)=>[30+i*50,215-v]),[,low,high]=lessons[s.course]
    return svg(610,237,'示範潮高曲線，'+oceanTime(s.slot)+' '+tides[s.day][s.slot]+' 公分',
      `<rect x="14" width="582" y="${215-high}" height="${high-low}" fill="var(--tint)"/>
      <path d="M30 189 L${pts.join(' ')} L580 189Z" fill="var(--chart)" opacity=".28"/>
      <path d="M${pts.join(' ')}" stroke="var(--accent)" stroke-width="4" fill="none"/>
      <path stroke="var(--ink)" stroke-dasharray="4,4" d="M${pts[s.slot][0]} 14V193"/>
      ${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" fill="${i===s.slot?'var(--ink)':'var(--accent)'}" r="${i===s.slot?9:4}"/>
      <text x="${x}" y="${y-16}" text-anchor="middle">${tides[s.day][i]}</text>
      <text x="${x}" y="214" text-anchor="middle">${pad(i+6)}</text>`).join('')}`)
  }
  registry.brine={
    matchesTide,tideDays,lessons,oceanTime,tides,
    custom:true,icon:'sun',kicker:'BRINE　/　SURF SCHOOL',steps:['選浪','課前通知','我的課表'],cta:'預覽課表',commit:'留下課表',
    initial:{day:0,slot:3,course:0,rental:true},
    draw(s){
      const [,low,high]=lessons[s.course]
      return `<div class="surf-school"><section class="shore">
        ${cover('brine','衝浪者沿碧綠浪壁滑行')}${feature('BRINE  /  SURF SCHOOL','今天，幾點下水？')}
        </section><section class="stack"><div class="row"><h2>潮位課表</h2>${seg(s,'day',tideDays,'日期')}</div>
        ${seg(s,'course',lessons.map(l=>l[0]),'課程')}
        <div class="row"><span>課堂練習區間　${low}–${high} cm</span>${pill(oceanTime(s.slot)+' · '+tides[s.day][s.slot]+' cm',matchesTide(s,s.slot)?'ok':'bad')}</div>
        ${sea(s)}
        <div class="surf-hours">${tides[s.day].map((v,i)=>choice('slot',i,s.slot,oceanTime(i),matchesTide(s,i)?'open-hour':'',
          `aria-label="${oceanTime(i)} ${v} 公分 ${matchesTide(s,i)?'符合':'不符'}"`)).join('')}</div>
        <small>有底線的時段符合練習條件。潮位與課程區間都是虛構資料，請勿用於實際水上活動。</small>
        <div class="row">${action('next-tide','下一個可用時段')}${primary('查看課前通知')}</div></section></div>`
    },
    click(s,cmd){if(cmd==='next-tide')s.slot=windowAt(s)},
    issue:s=>!matchesTide(s,s.slot)?['選定的時間不符合這堂課的潮位條件。','移到 '+oceanTime(windowAt(s)),{slot:windowAt(s)},'slot']:null,
    proof:sea,
    summary:s=>[['課程',lessons[s.course][0]],['開課',tideDays[s.day]+' '+oceanTime(s.slot)],['集合',clock((6+s.slot)*60-20)],['衝浪板',s.rental?'借用':'自備'],['示範費用',money(lessons[s.course][3])]],
    review:s=>tick(s,'rental','借用課程附的板子')+line([['集合點','浪校木棧板'],['示範潮高',tides[s.day][s.slot]+' cm']])
  }

  const scenes=[['湖岸',45],['星野',90],['銀白',30]]
  const seconds=s=>s.count*s.expose+(s.count-1)*s.gap
  const timecode=n=>pad(Math.floor(n/60))+':'+pad(n%60)
  const capacity=s=>scenes[s.scene][1]*60*(s.condition===2?0:s.condition===1?.5:1)
  const stars=s=>{
    const arc=Math.min(340,seconds(s)/240),angle=arc*Math.PI/180
    return svg(360,260,'示意星軌旋轉 '+round(arc,2)+' 度',
      `<g stroke="currentColor" fill="none">
      ${Array.from({length:170},(_,i)=>{
        const r=10+(i*941%180),a=i*17%360
        return `<path transform="translate(180 126) rotate(${a})" opacity="${.3+i%7/10}" stroke-width="${i%7===0?2:1}" stroke-linecap="round" d="M${r} 0 A${r} ${r} 0 ${arc>180?1:0} 1 ${r*Math.cos(angle)} ${r*Math.sin(angle)}"/>`
      }).join('')}</g>`,'star-field')
  }
  const shutter=s=>facts(['拍攝長度',timecode(seconds(s)),'分 : 秒',seconds(s)>capacity(s)?'bad':''],['觀測窗口',capacity(s)/60+' 分'],['疊合角度',round(seconds(s)/240,2)+'°'])
  registry.aurora={
    scenes,capacity,seconds,timecode,
    custom:true,dark:true,icon:'moon',kicker:'NÓTT　/　STAR TRAILS',steps:['曝光計算','拍攝序列','觀測日誌'],cta:'檢查序列',commit:'保存拍攝表',
    initial:{scene:0,expose:12,gap:2,count:140,first:0},
    draw(s){
      return `<div class="polar"><figure>${cover('aurora','紫綠極光映照雪山與湖畔木屋')}
        ${live(stars(s),'star-box')}<figcaption>星軌疊合示意　／　每小時約 15°</figcaption></figure>
        <section class="stack">${feature('NÓTT　／　WINTER 26','把星光，留久一些。')}
        ${seg(s,'scene',scenes.map(a=>a[0]),'觀測地點')}${live(shutter(s)+meter(seconds(s)/Math.max(1,capacity(s))*100,seconds(s)>capacity(s)?'bad':'chart'),'stack tight')}
        ${range(s,'expose','單張曝光',2,30,' 秒')}${range(s,'gap','張與張之間',0,8,' 秒')}${range(s,'count','張數',10,300,' 張')}
        <small>最後一張不另加間隔。影像為示意，沒有連接相機。</small>${primary('查看拍攝序列')}</section></div>`
    },
    issue(s){
      if(seconds(s)>capacity(s)){
        const count=Math.floor((capacity(s)+s.gap)/(s.expose+s.gap))
        return ['總拍攝長度超出觀測窗口。','縮為 '+count+' 張',{count},'count']
      }
    },
    proof:shutter,
    summary:s=>[['觀測點',scenes[s.scene][0]],['張數',s.count+' 張'],['每張曝光',s.expose+' 秒'],['間隔',s.gap+' 秒'],['總時長',timecode(seconds(s))],['首張編號',s.first?'1001':'0001']],
    review:s=>seg(s,'first',['0001','1001'],'首張編號')+line([0,1,s.count-1].map(i=>['#'+String(i+1+1000*s.first).padStart(4,'0'),
      timecode(i*(s.expose+s.gap))+' – '+timecode(i*(s.expose+s.gap)+s.expose)])),
    export:s=>({exposures:Array.from({length:s.count},(_,i)=>({frame:i+1+1000*s.first,offsetSeconds:i*(s.expose+s.gap),seconds:s.expose}))})
  }

  const scents=[['橘皮與晨露','柚子與月桂'],['玉蘭與玫瑰','茉莉與晚香玉'],['安息香與雪松','岩蘭與白麝香']]
  const layers=['前調','中調','後調']
  const parts=s=>layers.map((_,i)=>s['part'+i])
  const scentLabel=(s,i)=>scents[i][s['scent'+i]]
  const scentChart=s=>{
    let start=0
    return `<div class="nose">${svg(176,176,'試香比例 '+parts(s).join('、'),
      `<circle cx="88" cy="88" r="69" stroke-width="19" fill="none" stroke="var(--line)"/>`+
      parts(s).map((n,i)=>{
        const p=clamp(n,0,100-start)
        const node=`<circle cx="88" cy="88" r="69" stroke-width="19" fill="none" pathLength="100" stroke-dasharray="${p} ${100-p}" stroke-dashoffset="-${start}" stroke="var(--${['accent','chart','chart2'][i]})" transform="rotate(-90 88 88)"/>`
        start+=p
        return node
      }).join('')+`<text x="88" y="96" text-anchor="middle" style="font:28px var(--serif)">${sum(parts(s))}%</text>`)}
      ${line(layers.map((name,i)=>[scentLabel(s,i),parts(s)[i]+'%']))}</div>`
  }
  registry.parfum={
    parts,scentLabel,
    custom:true,icon:'sun',kicker:'MIETTE　/　ATELIER',steps:['試配','命名','氣味藏書'],cta:'寫配方',commit:'收進氣味藏書',
    initial:{scent0:0,scent1:0,scent2:0,part0:25,part1:45,part2:30,name:'花信'},
    draw(s){
      return `<div class="parfum"><figure>${cover('parfum','花信香水、玉蘭花和橘皮')}</figure>
      <section class="stack">${feature('MIETTE　・　ATELIER 01','為記憶，調一束香。')}
      ${layers.map((name,i)=>`<div class="two">${select(s,'scent'+i,name,scents[i])}${range(s,'part'+i,'比重',0,100,'%',5)}</div>`).join('')}
      ${live(scentChart(s))}<small>比重只描述想像中的氣味強度，不代表實際用料。</small>${primary('為氣味命名')}</section></div>`
    },
    issue(s){
      if(sum(parts(s))!==100){
        const head=s.part0,mid=Math.min(s.part1,100-head)
        return ['三段比重合計應為 100%。',mid===s.part1?'配平後調':'先縮小中調並配平後調',{part1:mid,part2:100-head-mid},'part2']
      }
    },
    proof:scentChart,summary:s=>[['香名',s.name],...layers.map((k,i)=>[k,scentLabel(s,i)+' '+parts(s)[i]+'%'])],
    review:s=>input(s,'name','配方名字',32)+line([['主調',scentLabel(s,parts(s).indexOf(Math.max(...parts(s))))]]),
    reviewIssue:s=>s.name.trim()?null:['請為香氣命名。','命名為花信',{name:'花信'},'name']
  }

  const shoeLength=s=>Math.max(s.left,s.right)+s.allowance
  const shoeSizes=Array.from({length:26},(_,i)=>200+i*5)
  const shoeFit=s=>s.size-shoeLength(s)
  const feet=s=>`<div class="foot-rules">${['left','right'].map((k,i)=>`<div class="row"><b>${i?'右':'左'}腳</b><span>鞋內剩餘 ${s.size-s[k]} mm</span>
    <div class="last" style="width:${s.size/325*100}%"><i style="width:${s[k]/s.size*100}%"></i></div></div>`).join('')}</div>`
  registry.drift={
    shoeLength,
    custom:true,icon:'pulse',kicker:'DRIFT　/　FIT LAB',steps:['尺寸比對','試穿卡','尺碼夾'],cta:'預覽尺碼',commit:'保存試穿卡',
    initial:{left:246,right:250,size:260,allowance:10,width:0},
    draw(s){
      return `<div class="drift-grid"><div class="drift-hero">${cover('drift','鈷藍背景中揚起水花的白色跑鞋')}
        <div class="speed-copy">${feature('DRIFT　/　CITY RUNNER','左右都合腳。')}</div></div>
        <section class="fit-lab stack"><h2>01　雙腳長度</h2><div class="two">${num(s,'left','左腳',190,310,'mm')}${num(s,'right','右腳',190,310,'mm')}</div>
        ${seg(s,'allowance',[5,10,15].map(n=>[n,'預留 '+n+' mm']),'額外空間')}
        <hr><h2>02　比較鞋內長</h2>${range(s,'size','鞋楦內長',200,325,' mm',5)}
        ${live(feet(s)+line([['目標內長',shoeLength(s)+' mm'],['與目標相差',(shoeFit(s)>0?'+':'')+shoeFit(s)+' mm']]),'stack')}
        <small>以較長的腳加上自訂空間，每半公分一個尺碼。規格僅供示範。</small>${primary('查看試穿卡')}</section></div>`
    },
    issue(s){
      const size=shoeSizes.find(n=>n>=shoeLength(s))
      if(shoeFit(s)<0||shoeFit(s)>=5)return [shoeFit(s)<0?'預留空間不足。':'還有更貼近目標的尺碼。','選 '+size+' mm',{size},'size']
    },
    proof:feet,summary:s=>[['內長',(s.size/10).toFixed(1)+' cm'],['雙腳',s.left+' / '+s.right+' mm'],['預留',s.allowance+' mm'],['鞋楦',s.width?'寬楦':'標準楦']],
    review:s=>seg(s,'width',['標準楦','寬楦'],'試穿楦型')+line([['系列','City Runner'],['標價',money(3600)]])
  }

  // Playback is opt-in. Only synthesize the short excerpt requested by the listener.
  let context,source
  function silence(){
    if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source=undefined}
    const label=scope.querySelector('[data-audio-status]')
    if(label)label.textContent='已停止'
  }
  function playSnippet(seconds,signal,label){
    silence()
    const status=scope.querySelector('[data-audio-status]')
    try{
      context??=new AudioContext()
      const node=context.createBufferSource()
      const rate=24000
      const buffer=context.createBuffer(1,Math.ceil(seconds*rate),rate),samples=buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++){
        const t=i/rate
        samples[i]=clamp(signal(t),-1,1)*.16*Math.min(1,t*25,(seconds-t)*25)
      }
      node.buffer=buffer
      source=node
      node.onended=()=>{if(source===node){node.disconnect();source=undefined;status.textContent='試聽結束'}}
      node.connect(context.destination)
      context.resume().then(()=>{
        if(source!==node)return
        status.textContent=label
        node.start()
      }).catch(()=>{if(source===node){silence();status.textContent='音訊權限不足'}})
    }catch{status.textContent='瀏覽器不支援試聽'}
    return false
  }
  window.addEventListener('pagehide',silence)
  window.addEventListener('hashchange',silence)
  scope.addEventListener('click',event=>{
    if(event.target.closest('[data-cmd="confirm-reset"],[data-cmd="edit"],[data-cmd="review"]'))silence()
  })
  const player=(play,label)=>`<div class="row listen">${action(play,icon('play')+label)}${action('silence','停止')}<small role="status" data-audio-status>尚未播放</small></div>`
  const filters=['125 Hz','1 kHz','4 kHz']
  const presets=[[0,0,0],[8,-1,-6],[-6,-1,7]]
  const db=v=>(v>0?'+':'')+v+' dB'
  const levels=s=>filters.map((_,i)=>s['band'+i])
  const peak=s=>Math.max(...levels(s))+s.trim
  const eq=s=>{
    const gains=levels(s)
    const pts=gains.map((n,i)=>[55+i*180,130-(n+s.trim)*4.4])
    return svg(470,275,'試聽三頻增益 '+gains.map(db).join('、'),
      `<path stroke="var(--control)" stroke-dasharray="4,6" d="M15 130H455"/>
      <path d="M${pts.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="4"/>
      ${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="7" fill="var(--accent)"/>
        <text x="${x}" y="${y-14}" text-anchor="middle">${db(gains[i]+s.trim)}</text>
        <text x="${x}" y="264" text-anchor="middle">${filters[i]}</text>`).join('')}`)
  }
  const harmonic=(s,t,flat)=>sum([125,1000,4000].map((n,i)=>{
    const level=flat?0:levels(s)[i]+s.trim
    return Math.sin(t*n*2*Math.PI)*10**(level/20)*[.42,.22,.1][i]
  }))*(.8+.2*Math.cos(t*4*Math.PI))
  registry.orbital={
    peak,db,
    custom:true,dark:true,icon:'tune',kicker:'ORBITAL　/　LISTENING LAB',steps:['三頻調音','設定檔','預設集'],cta:'檢查增益',commit:'保存等化器',
    initial:{band0:6,band1:-1,band2:2,trim:-6,name:'夜間細節'},
    draw(s){
      return `<div class="headphone"><figure>${cover('orbital','帶琥珀指示燈的鈦色耳罩')}
        <figcaption>${feature('ORBITAL　 /　 PERSONAL EQ','聽一點不同。')}</figcaption></figure>
        <section class="eq-pane stack">
          <div class="row"><h2>頻段與總增益</h2><div class="row">${['均衡','深沉','明亮'].map((v,i)=>action('preset:'+i,v)).join('')}</div></div>
          ${live(eq(s),'eq-graph')}
          <div class="two">${filters.map((name,i)=>range(s,'band'+i,name,-12,12,' dB')).join('')}${range(s,'trim','總增益',-12,0,' dB')}</div>
          ${live(`<div class="row">${pill('最高頻段 '+db(peak(s)),peak(s)>0?'bad':'ok')}<small>試聽前，各頻段含總增益需 ≤ 0 dB</small></div>`)}
          <div class="row">${action('flat','聽原聲')}${player('listen','試聽 3 秒')}</div>${primary('建立設定檔')}
        </section></div>`
    },
    change(){silence()},
    click(s,cmd,[v]){
      silence()
      if(cmd==='preset'){
        presets[+v].forEach((value,i)=>s['band'+i]=value)
        s.trim=-Math.max(...presets[+v])
      }
      if(cmd==='listen'&&peak(s)>0){
        scope.querySelector('[data-audio-status]').textContent='請先降低總增益'
        return false
      }
      if(cmd==='flat'||cmd==='listen')return playSnippet(3,t=>harmonic(s,t,cmd==='flat'),cmd==='flat'?'原聲播放中':'自訂音色播放中')
      if(cmd==='silence')return false
    },
    issue:s=>peak(s)>0?['最高頻段超過 0 dB。','降低總增益',{trim:-Math.max(...levels(s))},'trim']:null,
    proof:eq,summary:s=>[['名稱',s.name],...filters.map((f,i)=>[f,db(levels(s)[i])]),['總增益',db(s.trim)]],
    review:s=>input(s,'name','設定檔名稱',40)+line([['補償後最高頻段',db(peak(s))]])+'<small>本機合成三頻樣本，未與耳機連線。</small>',
    reviewIssue:s=>s.name.trim()?null:['請提供設定檔名稱。','使用預設名稱',{name:'自訂設定'},'name'],
    export:s=>({frequencies:[125,1000,4000],gainDb:levels(s),trimDb:s.trim})
  }

  const rooms=[['杉景木屋',6800,[4,5,11,19,20,26]],['霧浴套房',8400,[3,9,10,16,21,22,27]]]
  const nights=s=>Array.from({length:s.stay},(_,i)=>s.day+i)
  const days=s=>s.month===4?30:28
  const booked=(s,i)=>s.month===4?[3,4,7,12,17,23,24,28].includes(i):rooms[s.room][2].includes(i)
  const canStay=s=>nights(s).every(d=>!booked(s,d)&&d<=days(s))
  const nextDate=s=>Array.from({length:days(s)},(_,i)=>(s.day+i)%days(s)+1).find(day=>canStay({...s,day}))
  const checkout=s=>s.day+s.stay===days(s)+1?pad(s.month+1)+' / 01':pad(s.month)+' / '+pad(s.day+s.stay)
  const cost=s=>rooms[s.room][1]*s.stay
  const booking=s=>line([['房型',rooms[s.room][0]],['入住',pad(s.month)+' / '+pad(s.day)+'　15:00'],['退房',canStay(s)?checkout(s)+'　11:00':'請另選日期'],['住宿含早',money(cost(s))]])
  registry['mist-lodge']={
    cost,nights,checkout,rooms,
    custom:true,icon:'calendar',kicker:'霧棲山居　/　早春',steps:['查空房','核對行程','住宿紀錄'],cta:'查看行程',commit:'保存行程',
    initial:{room:0,month:4,day:16,stay:1,people:2,breakfast:0,ride:false},
    enter(s){
      const read=id=>document.getElementById(id)
      const entry={day:+read('date').value,stay:+read('nights').value,people:+read('people').value,
        room:read('room').selectedIndex,ride:read('ride').checked,breakfast:read('meal').selectedIndex}
      const signature=JSON.stringify(entry)
      if(signature!==s.selection)Object.assign(s,entry,{month:4,selection:signature})
    },
    change(s,key){
      if(key==='month')s.day=Math.min(s.day,days(s))
    },
    draw(s){
      return `<div class="lodge"><figure>${photo('mist-lodge',s.room?3:0,rooms[s.room][0])}
        <figcaption>${feature('霧棲山居　 ／　 '+(s.month===4?'四':'二')+' 月','在霧裡，多留一晚。')}
        ${seg(s,'room',rooms.map(r=>r[0]),'房型')}${booking(s)}</figcaption></figure>
        <section class="stack"><div class="row"><h2>2027 年</h2>${seg(s,'month',[[2,'2 月'],[4,'4 月']],'入住月份')}${seg(s,'stay',[1,2,3,4].map(n=>[n,n+' 晚']),'連住晚數')}</div>
        <div class="vacancies">${[...'一二三四五六日'].map(d=>`<span>${d}</span>`).join('')}
        ${s.month===4?'<i></i><i></i><i></i>':''}
        ${Array.from({length:days(s)},(_,i)=>{
          const d=i+1,occupied=booked(s,d)
          return choice('day',d,s.day,`<b>${pad(d)}</b><small>${occupied?'滿':nights(s).includes(d)?'住':'可訂'}</small>`,
            (nights(s).includes(d)?'stay ':'')+(occupied?'occupied':''),`aria-label="${s.month} 月 ${d} 日 ${occupied?'已滿':'有空房'}"`)
        }).join('')}</div>
        <p>點選入住日，整段色塊為連住日期。日曆使用示範房況。</p>
        <div class="row">${action('find-night','下一段連續空房')}${primary('核對行程')}</div></section></div>`
    },
    click(s,cmd){if(cmd==='find-night')s.day=nextDate(s)},
    issue:s=>!canStay(s)?['連住範圍遇到滿房或超出本月。','改從 '+s.month+' 月 '+nextDate(s)+' 日起',{day:nextDate(s)},'day']:null,
    proof:s=>photo('mist-lodge',s.room?3:0,rooms[s.room][0])+booking(s),
    summary:s=>[['入住',pad(s.month)+' / '+pad(s.day)],['退房',checkout(s)],['房型',rooms[s.room][0]],['晚數',s.stay],['入住人數',s.people+' 位大人'],['總計',money(cost(s))],
      ['早餐',s.breakfast?'純植物餐':'山居朝食'],['交通',s.ride?'山腳茶站接駁 14:10':'自行抵達']],
    review:s=>seg(s,'people',[[1,'1 位大人'],[2,'2 位大人']],'入住人數')+seg(s,'breakfast',['山居朝食','純植物餐'],'早餐選擇')+tick(s,'ride','加上免費接駁')+'<small>試排行程，沒有訂房與扣款。</small>'
  }

  const tastes=['橙光氣泡','香草漂浮','橙香濃縮']
  const drinks=s=>tastes.map((_,i)=>s['bottle'+i])
  const amount=s=>sum(drinks(s))
  const price=s=>s.size===6?330:600
  const crate=s=>`<div class="bottle-case">${drinks(s).flatMap((n,i)=>Array.from({length:n},()=>i))
    .concat(Array(Math.max(0,s.size-amount(s))).fill(-1)).map((v,i)=>
      `<span class="can flavor-${v} ${i>=s.size?'extra':''}">${v<0?'＋':['橙','香','濃'][v]}</span>`).join('')}</div>
      <div class="row"><strong>${amount(s)} / ${s.size} 瓶</strong>${pill(amount(s)===s.size?'剛好一箱':amount(s)<s.size?'還少 '+(s.size-amount(s))+' 瓶':'多了 '+(amount(s)-s.size)+' 瓶',amount(s)===s.size?'ok':'warn')}</div>`
  const interval=['每週','每兩週','每四週']
  const delivery=s=>Array.from({length:3},(_,i)=>{
    const date=new Date(Date.UTC(2027,0,4+7*s.start+7*2**s.period*i))
    return pad(date.getUTCMonth()+1)+' / '+pad(date.getUTCDate())
  })
  registry.sunzip={
    drinks,price,tastes,delivery,
    custom:true,icon:'sun',kicker:'SUNZIP　/　MIX A CASE',steps:['裝果箱','配送週期','訂閱紀錄'],cta:'安排配送',commit:'保存配送單',
    initial:{size:6,bottle0:3,bottle1:2,bottle2:1,favorite:0,period:1,start:0},
    draw(s){
      return `<div class="orange"><figure>${cover('sunzip','甜橙汽水、柳橙切片和水花')}<figcaption>${feature('SUNZIP　 /　 果 汁 俱 樂 部','一箱陽光！')}</figcaption></figure>
        <section class="stack"><div class="row"><h2>自由配一箱</h2>${seg(s,'size',[[6,'6 瓶'],[12,'12 瓶']],'箱型')}</div>
        ${tastes.map((v,i)=>`<div class="juice-row">${photo('sunzip',i,v)}<b>${v}</b>
          <div>${action('minus:'+i,'−','',`aria-label="減少${v}" ${s['bottle'+i]?'':'disabled'}`)}
          <strong>${s['bottle'+i]}</strong>${action('plus:'+i,'＋','',`aria-label="增加${v}" ${s['bottle'+i]===12?'disabled':''}`)}</div></div>`).join('')}
        ${crate(s)}${select(s,'favorite','未滿箱優先補入',tastes)}
        <div class="row"><strong>每箱 ${money(price(s))}</strong>${primary('安排配送')}</div></section></div>`
    },
    click(s,cmd,[i]){
      const k='bottle'+i
      if(cmd==='minus'||cmd==='plus')s[k]=clamp(s[k]+(cmd==='plus'?1:-1),0,12)
    },
    issue(s){
      if(amount(s)<s.size)return ['瓶數未滿一箱。','用'+tastes[s.favorite]+'補齊',v=>v['bottle'+v.favorite]+=v.size-amount(v)]
      if(amount(s)>s.size)return ['超過這一箱的瓶數。','優先保留'+tastes[s.favorite],v=>{
        let free=v.size
        for(const i of [v.favorite,...[0,1,2].filter(n=>n!==v.favorite)]){
          v['bottle'+i]=Math.min(free,v['bottle'+i])
          free-=v['bottle'+i]
        }
      }]
    },
    proof:s=>crate(s)+line(tastes.map((v,i)=>[v,drinks(s)[i]+' 瓶'])),
    summary:s=>[['箱型',s.size+' 瓶'],['週期',interval[s.period]],['前三次配送',delivery(s).join('、')],['每次含運',money(price(s)+90)]],
    review:s=>seg(s,'period',interval,'週期')+seg(s,'start',['01 / 04','01 / 11'],'首週配送')+line([['每次運費',money(90)],['起始年度','2027']])+'<small>模擬訂閱，無實際付款與寄送。</small>',
    export:s=>({quantities:Object.fromEntries(tastes.map((v,i)=>[v,drinks(s)[i]])),year:2027})
  }

  const music=[
    ['Afterglow',24,146.83,[0,7,12,14,17,14,9,7]],['Orbit',30,174.61,[12,5,10,0,8,12,15,10]],['Vesper',36,130.81,[16,14,12,7,4,2,7,12]]
  ]
  const fadeLimit=s=>Math.floor(Math.min(...s.queue.map(i=>s['length'+i]))/2)
  const timeline=s=>{
    let offset=0
    return s.queue.map(i=>{
      const seconds=s['length'+i],start=offset
      offset+=seconds-s.fade
      return {index:i,title:music[i][0],start,end:start+seconds}
    })
  }
  const setLength=s=>timeline(s).at(-1).end
  const setList=s=>line(timeline(s).map(v=>[v.title,timecode(v.start)+' – '+timecode(v.end)]))
  const strip=s=>{
    if(s.fade>fadeLimit(s))return `<div class="inset bad">交疊過長，目前上限為 ${fadeLimit(s)} 秒。</div>`
    return `<div class="wave-list">${timeline(s).map(v=>`<div style="width:${(v.end-v.start)/setLength(s)*100}%;margin-left:${v.start/setLength(s)*100}%">
      ${Array.from({length:40},(_,i)=>`<i style="height:${24+Math.abs(Math.sin(i/5)*Math.cos(i*2+v.index))*75}%"></i>`).join('')}</div>`).join('')}</div>
        ${setList(s)}`
  }
  function snippet(s){
    const cues=timeline(s)
    const transition=cues[s.listen+1].start
    const start=Math.max(0,transition-1)
    const length=Math.min(setLength(s)-start,s.fade+2)
    return playSnippet(length,t=>sum(cues.map(({index,start:from,end},j)=>{
      const position=start+t-from
      if(position<0||start+t>=end)return 0
      const [,,pitch,notes]=music[index]
      const ramp=s.fade||.02
      const gain=Math.min(1,j?position/ramp:1,j<2?(end-start-t)/ramp:1)
      const note=notes[Math.floor(position*2)%8]
      return .56*Math.sin(Math.PI*2*pitch*2**(note/12)*(position%.5))*gain*Math.sin(Math.PI*(position*2%1))
    })),'正在播放第 '+(s.listen+1)+' 段轉場')
  }
  registry['night-wave']={
    timeline,setLength,timecode,fadeLimit,
    custom:true,dark:true,icon:'play',kicker:'NIGHTWAVE　/　MIXTAPE',steps:['編曲順序','轉場清單','歌單庫'],cta:'核對時間',commit:'保存歌單',
    initial:{queue:[0,1,2],length0:20,length1:24,length2:28,fade:4,listen:0,name:'午夜環線'},
    draw(s){
      return `<div class="album-banner">${cover('night-wave','紫藍色纖維交織成的光環')}${feature('NIGHTWAVE　/　03 TRACKS','深夜的三首歌')}</div>
        <div class="dj-grid"><section class="stack">
        ${s.queue.map((i,j)=>`<div class="cue">${photo('night-wave',i,music[i][0])}
          ${range(s,'length'+i,pad(j+1)+'　'+music[i][0],6,music[i][1],' 秒',2)}
          <div>${action('up:'+j,'↑','',`aria-label="上移 ${music[i][0]}" ${j===0?'disabled':''}`)}
          ${action('down:'+j,'↓','',`aria-label="下移 ${music[i][0]}" ${j===2?'disabled':''}`)}</div></div>`).join('')}
        ${range(s,'fade','相鄰曲目交疊',0,14,' 秒')}
        <small>交疊最多為最短片段的一半，試聽以原作的音符在本機合成。</small></section>
        <section class="stack"><h2>轉場與時間軸</h2>${live(strip(s))}
        ${seg(s,'listen',['第一段轉場','第二段轉場'],'轉場位置')}${player('listen','試播轉場')}${primary('核對歌單')}</section></div>`
    },
    change(){silence()},
    click(s,cmd,[v]){
      silence()
      if(cmd==='up'||cmd==='down')move(s.queue,+v,cmd==='up'?-1:1)
      if(cmd==='listen'&&s.fade<=fadeLimit(s))return snippet(s)
      if(cmd==='listen'){scope.querySelector('[data-audio-status]').textContent='請先縮短交疊';return false}
      if(cmd==='silence')return false
    },
    issue:s=>s.fade>fadeLimit(s)?['交疊時間超出最短片段的一半。','縮短至 '+fadeLimit(s)+' 秒',{fade:fadeLimit(s)},'fade']:null,
    proof:strip,summary:s=>[['名稱',s.name],['曲序',s.queue.map(i=>music[i][0]).join(' → ')],['交疊',s.fade+' 秒'],['總長',timecode(setLength(s))]],
    review:s=>input(s,'name','歌單名稱',38)+line([['扣除交疊',s.fade*2+' 秒']]),
    reviewIssue:s=>s.name.trim()?null:['缺少歌單名稱。','使用第一首歌名',{name:music[s.queue[0]][0]},'name'],
    export:s=>({tracks:timeline(s)})
  }
})()
