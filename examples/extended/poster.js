(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,num,range,input,area,tick,pill,facts,meter,line,
    live,feature,photo,cover,money,pad,clock,svg,table,panel,split,sum,round,toggle,move,clamp,esc}=studio
  const primary=text=>action('review',text+icon('next'),'primary')

  // The art itself has its own inks. UI palettes do not recolor a finished drawing.
  const vector=markup=>({ext:'svg',type:'image/svg+xml',body:'<?xml version="1.0" encoding="UTF-8"?>\n'+markup+'\n'})
  const workshops=[['09:30　天空的臉',2],['13:00　草地故事',4],['15:00　彩虹編隊',6]]
  const kiteColors=[['金黃海藍','#ffca19','#183c9a'],['珊瑚薄荷','#ff6245','#087260'],['暮色葡萄','#593ba0','#fd9ac9']]
  const bows=s=>Array.from({length:s.bows},(_,i)=>{
    const t=(i+1)/(s.bows+1)
    return [360+122*Math.sin(t*Math.PI*1.45),264+183*t]
  })
  const kite=s=>{
    const [,a,b]=kiteColors[s.paint]
    return svg(640,478,kiteColors[s.paint][0]+'風箏，'+s.bows+' 個蝴蝶結',
      `<rect width="640" height="478" rx="24" fill="#a0ddfb"/>
      <circle cx="114" cy="91" r="56" fill="#ffda41"/>
      <path d="M0 384Q150 272 302 396Q442 345 640 389V478H0Z" fill="#3e875d"/>
      <path d="M0 446Q380 365 640 439V478H0Z" fill="#98c96c"/>
      <path d="M23 209Q25 186 58 191Q84 134 121 183Q165 169 179 209Z M459 121Q460 102 485 105Q523 53 553 101Q603 91 609 121Z" fill="#fffde8"/>
      <path d="M360 264L${bows(s).join(' ')}L238 452" fill="none" stroke="#163565" stroke-width="3"/>
      ${bows(s).map(([x,y],i)=>`<path d="M-18 -10L18 10V-10L-18 10Z" fill="${i%2?b:a}" transform="translate(${x} ${y}) rotate(${i%2?-20:23})"/>`).join('')}
      <g transform="rotate(-18 360 264)">
      <path d="M360 24L496 124L360 264L224 124Z" fill="${a}"/>
      <path d="M360 24L496 124H360V264L224 124H360Z" fill="${b}"/>
      <path d="M360 24V264M224 124H496" stroke="#fff9dc" stroke-width="3"/>
      <circle cx="360" cy="128" r="41" fill="#fff9dc"/>
      <path d="M342 114v11m36-11v11m-34 14q16 20 32 0" stroke="#1e2542" stroke-linecap="round" stroke-width="6" fill="none"/></g>`,'kite')
  }
  registry.kite={
    workshops,
    custom:true,icon:'sun',kicker:'風來啦　/　KITE CLUB',steps:['設計風箏','材料袋','風箏冊'],cta:'預覽風箏',commit:'保存風箏',format:'SVG',
    initial:{paint:0,bows:5,slot:0,qty:2,handle:0},
    draw(s,free=i=>workshops[i][1]){
      return `<div class="kite-lawn"><section>${feature('風 來 啦　 /　 草 地 風 箏 節','今天的風，吹什麼顏色？')}
        ${live(kite(s))}</section><section class="kite-desk stack">
        <h2>01　選一組紙色</h2>
        <div class="paper-pair">${kiteColors.map(([name,a,b],i)=>choice('paint',i,s.paint,`<i style="background:linear-gradient(45deg,${a} 50%,${b} 50%)"></i>${name}`)).join('')}</div>
        ${range(s,'bows','尾帶蝴蝶結',1,9,' 個')}<hr><h2>02　來草地一起做</h2>
        ${select(s,'slot','工坊場次',workshops.map((v,i)=>v[0]+' · 剩 '+free(i)+' 包'))}
        ${range(s,'qty','人數',1,6,' 人')}${live(line([['每人一包',s.qty+' 包'],['蝴蝶結總數',s.bows*s.qty+' 個']]))}
        ${primary('檢查材料袋')}</section></div>`
    },
    issue(s){
      if(s.qty>workshops[s.slot][1]){
        const slot=workshops.findIndex(v=>v[1]>=s.qty)
        return ['這場的材料包不足。','改選 '+workshops[slot][0],{slot},'slot']
      }
    },
    proof:kite,summary:s=>[['配色',kiteColors[s.paint][0]],['尾帶',s.bows+' 結'],['場次',workshops[s.slot][0]],['人數',s.qty],['線把',s.handle?'圓輪':'雙頭板']],
    review:s=>seg(s,'handle',['雙頭板','圓輪'],'線把')+'<p>可下載紙鳶圖樣。人數與材料袋留在本次紀錄，未送出報名。</p>',
    file:s=>vector(kite(s))
  }

  const sights=['坡上書房','夏日冰菓室','橘色燈塔']
  const stamp=s=>`<div class="mail-stamp" aria-hidden="true"><span>小 港 漫 遊</span><b>0${s.stamp+1}</b><span>${sights[s.stamp]}</span></div>`
  const card=s=>`<div class="port-card corner-${s.corner}">${photo('parade',s.front+1,sights[s.front])}
    ${stamp(s)}<div><strong>${esc(s.hello)||'寫給夏天的一張明信片'}</strong><small>${s.stops.map(i=>sights[i]).join(' → ')||'請選擇散步地點'}</small></div></div>`
  registry.parade={
    sights,
    custom:true,icon:'pin',kicker:'小港漫遊　/　夏日手帖',steps:['散步路線','明信片','紀念冊'],cta:'排版郵戳',commit:'收藏明信片',
    initial:{stops:[0,2],stamp:2,corner:0,front:0,hello:'寄一點海風給遠方的你。'},
    draw(s){
      return `<div class="post-town">${feature('小 港 漫 遊　 /　 JUL. 24','走一段，寄一張。')}
        <div class="post-layout"><div class="stack">${card(s)}<small>正面插畫</small>${seg(s,'front',sights,'正面插畫')}</div>
        <div class="post-controls stack"><h2>依拜訪順序選取地點</h2>
        ${sights.map((v,i)=>choice('visit',i,s.stops.includes(i)?i:-1,`<b>${s.stops.includes(i)?pad(s.stops.indexOf(i)+1):'＋'}</b>${v}${photo('parade',i+1,v)}`,'post-stop')).join('')}
        ${select(s,'stamp','紀念郵戳',sights)}${seg(s,'corner',['右上','右下','左上'],'落印位置')}
        <p>再按一次可以移除停靠點。郵戳限於走過的站。</p>${primary('寫給遠方')}</div></div></div>`
    },
    change(s,key){if(key==='visit')s.stops=toggle(s.stops,s.visit)},
    issue:s=>!s.stops.includes(s.stamp)?['這枚郵戳來自尚未到訪的地點。','將'+sights[s.stamp]+'排在最後',v=>v.stops.push(v.stamp),'visit']:null,
    proof:s=>live(card(s)),
    summary:s=>[['插畫',sights[s.front]],['路線',s.stops.map(i=>sights[i]).join(' → ')],['郵戳',sights[s.stamp]],['位置',['右上','右下','左上'][s.corner]],['問候',s.hello||'空白']],
    review:s=>area(s,'hello','寫一句話',50)+'<small>保留這次的問候與路線，不會寄出信件。</small>'
  }

  // A second stage deliberately introduces transit time into the original line-up.
  const artists=[['深夜游泳社',0,1080,35],['Low Tide',1,1120,35],['五分糖',0,1150,35],['合成樹',1,1200,40],['斷訊',0,1260,45]]
  const stageStart=(s,i)=>artists[i][2]+(s.delay&&i===2?20:0)
  const actTime=(s,i)=>clock(stageStart(s,i))+' — '+clock(stageStart(s,i)+artists[i][3])
  const acts=s=>artists.flatMap((_,i)=>s['show'+i]?[i]:[])
  const clash=s=>{
    const list=acts(s)
    return list.find((n,i)=>{
      if(!i)return false
      const [,stage,,duration]=artists[list[i-1]]
      return stageStart(s,list[i-1])+duration+(stage===artists[n][1]?0:s.walk)>stageStart(s,n)
    })
  }
  const shows=s=>line(acts(s).map(i=>[artists[i][0],actTime(s,i)+' · '+(artists[i][1]?'B':'A')]))
  const runningOrder=s=>`<div class="stage-poster">${[0,1].map(j=>`<section class="stack">
    <h2>${j?'B　地下室':'A　大廳'}</h2>
    ${artists.map(([name,k],i)=>k!==j?'':choice('show'+i,true,s['show'+i],
      `<small>${actTime(s,i)}</small><b>${name}</b><span>${s['show'+i]?'✓ 收進夜場':'＋ 加入'}</span>`,'gig')).join('')}</section>`).join('')}</div>`
  registry.soundcheck={
    bands:artists,acts,
    custom:true,dark:true,icon:'pulse',kicker:'SOUND CHECK　/　SIDE B',steps:['追場','順場表','夜場清單'],cta:'核對路線',commit:'保存夜場',
    initial:{show0:true,show1:false,show2:true,show3:true,show4:false,walk:10,buffer:1},
    draw(s){
      return `<div class="gig-title">${feature('地下音樂夜　 /　 特別場','兩座舞台，一雙腳。')}<b>18—22</b></div>
        <div class="gig-board">${runningOrder(s)}<section class="gig-list stack">
        <h2>我的夜場　${acts(s).length} 組</h2>${range(s,'walk','換舞台時間',5,20,' 分鐘',5)}
        ${live(shows(s)+(clash(s)==null?pill('沒有撞場','ok'):pill('趕不上 '+artists[clash(s)][0],'bad')),'stack')}
        ${primary('確認追場時間')}</section></div>`
    },
    change(s,key,previous){if(key.startsWith('show'))s[key]=!previous},
    issue(s){
      if(!acts(s).length)return ['還沒選演出。','加入開場',{show0:true}]
      const i=clash(s)
      if(i!==undefined){
        const alt=artists.findIndex((_,j)=>j>i&&!s['show'+j]&&clash({...s,['show'+i]:false,['show'+j]:true})===undefined)
        return ['換舞台來不及，會錯過 '+artists[i][0]+' 開場。',alt<0?'移除衝突演出':'改聽 '+artists[alt][0],
          {['show'+i]:false,...(alt<0?{}:{['show'+alt]:true})}]
      }
    },
    proof:shows,
    summary:s=>[['第一場',artists[acts(s)[0]][0]],['演出數',acts(s).length+' 組'],['換場',s.walk+' 分鐘'],['集合',clock(artists[acts(s)[0]][2]-[10,20,30][s.buffer])]],
    review:s=>seg(s,'buffer',['提早 10 分','提早 20 分','提早 30 分'],'集合時間'),
    export:s=>({shows:acts(s).map(i=>({artist:artists[i][0],stage:artists[i][1]?'B':'A',time:actTime(s,i)}))})
  }

  const seeds=[
    ['金蓮花','Tropaeolum majus',2,30,'小雲',0],
    ['甜羅勒','Ocimum basilicum',0,12,'柚子',1],
    ['金盞花','Calendula officinalis',2,24,'阿祈',0],
    ['蒔蘿','Anethum graveolens',1,18,'玲子',1]
  ]
  const sunlight=['明亮窗台','上午日照','向陽露臺']
  const goods=['花卉種子','香草幼苗']
  const suitable=(s,i)=>seeds[i][2]<=s.light&&seeds[i][3]<=s.pot
  const swap=s=>seeds[s.seed]
  const suitableList=s=>seeds.flatMap((a,i)=>suitable(s,i)?[i]:[])
  const seedLabel=s=>`<div class="seed-frame">${photo('sprout',s.seed,swap(s)[0]+'植物圖譜')}
    <div class="row"><b>${swap(s)[0]}</b><i>${swap(s)[1]}</i></div></div>`
  registry.sprout={
    suitable,swap,
    custom:true,icon:'sun',kicker:'種子會　／　SWAP TABLE',steps:['交換圖譜','配對卡','我的紙袋'],cta:'檢查配對',commit:'保存交換卡',
    initial:{light:2,pot:35,seed:0,give:0,pick:0},
    draw(s){
      return `<div class="seed-title">${feature('種子會　・　春日溫室','讓一株幼苗，換個家。')}</div>
        <div class="greenhouse"><section class="stack"><h2>01　我的窗邊</h2>
        ${select(s,'light','光線條件',sunlight)}${seg(s,'pot',[12,20,25,35].map(n=>[n,n+' cm']),'可用盆徑')}
        <div class="row"><small>可用盆徑</small><b>${s.pot} cm</b></div>
        ${select(s,'give','我帶來了',goods)}
        <small>篩選以這次交換會的虛構攤位條件為準。</small></section>
        ${seedLabel(s)}
        <section class="stack"><h2>02　挑一位交換者</h2>
        ${seeds.map(([name,,light,diameter,owner,want],i)=>choice('seed',i,s.seed,
          `<span><strong>${name} · ${owner}</strong><small>${sunlight[light]}　${diameter} cm</small><small>徵 ${goods[want]}</small></span>
          ${pill(!suitable(s,i)?'空間或光線':s.give!==want?'交換品':'符合',suitable(s,i)&&s.give===want?'ok':'warn')}`,'seed-slip')).join('')}
        ${primary('檢查交換條件')}</section></div>`
    },
    issue(s){
      if(!suitable(s,s.seed)){
        const list=suitableList(s),seed=list.find(i=>seeds[i][5]===s.give)??list[0]
        return ['光線或空間不符這株幼苗的條件。','改配'+seeds[seed][0],{seed},'seed']
      }
      if(s.give!==swap(s)[5])return ['對方徵求的品項不同。','改帶'+goods[swap(s)[5]],{give:swap(s)[5]},'give']
    },
    proof:seedLabel,summary:s=>[['換入',swap(s)[0]],['交換者',swap(s)[4]],['帶去',goods[s.give]],['可用空間',sunlight[s.light]+' · '+s.pot+' cm'],['集合時間',s.pick?'14:00':'10:30']],
    review:s=>seg(s,'pick',['10:30','14:00'],'河畔溫室時段')+line([['交換攤位','B–0'+(s.seed+1)]])
  }

  const zones=[['寧靜海',8],['彩虹灣',13],['月背基地',21]]
  const inks=[['星黃','#ffdc54','#282080'],['櫻粉','#f2a3d6','#531954'],['水藍','#77d7fb','#122463']]
  const values=[1,3,5]
  const stampCount=(s,i)=>s['qty'+i]
  const postage=s=>sum(values.map((v,i)=>v*stampCount(s,i)))
  const envelope=s=>{
    const [,paper,ink]=inks[s.ink]
    const charge=postage(s)
    return svg(720,446,'寄往'+zones[s.zone][0]+'的信封，貼票 '+charge+' 月幣',
      `<rect x="2" y="2" width="716" height="442" rx="20" fill="${paper}" stroke="${ink}" stroke-width="4"/>
      <path d="M26 26H694V420H26Z" stroke="${ink}" stroke-dasharray="13,9" stroke-width="6" fill="none"/>
      <g fill="${ink}"><circle cx="126" cy="128" r="61"/><ellipse cx="126" cy="128" rx="91" ry="19" transform="rotate(-24 126 128)" stroke="${ink}" stroke-width="6" fill="none"/>
      <circle cx="126" cy="128" r="45" fill="${paper}"/><circle cx="143" cy="118" r="38"/>
      <path d="M64 309H642V312H64ZM64 375H642V378H64Z"/>
      <g fill="${ink}" style="color:${ink}">
      <text x="62" y="231" style="font:bold 20px monospace">MOONMAIL / 003</text>
      <text x="62" y="294" style="font:bold 35px sans-serif">TO　${zones[s.zone][0]}　${esc(s.to).replace(/[\u0000-\u001f]/g,'')}</text>
      <text x="62" y="362" style="font:26px monospace">VIA LUNAR POST　·　${charge} M</text>
      ${values.map((v,i)=>stampCount(s,i)?`<g transform="translate(${313+i*119} 64)">
        <rect width="95" height="113" fill="#fff9e8" stroke="${ink}" stroke-dasharray="5 4" stroke-width="4"/>
        ${registry.moonmail.art(s)}
        <text x="47" y="100" text-anchor="middle" style="font:bold 19px monospace">${v} × ${stampCount(s,i)}</text></g>`:'').join('')}</g></g>`)
  }
  registry.moonmail={
    envelope,
    custom:true,dark:true,icon:'mail',kicker:'MOONMAIL　/　LUNAR POST',steps:['貼郵票','收件人','集郵冊'],cta:'寫信封',commit:'收藏信封',format:'SVG',
    initial:{zone:1,qty0:0,qty1:1,qty2:2,ink:0,to:'月兔'},
    draw(s){
      return `<div class="lunar"><section class="stack">${feature('MOONMAIL　/　月 球 郵 便 局','今天，寄往哪顆星？')}
        ${live(envelope(s))}${seg(s,'ink',inks.map(i=>i[0]),'信封套色')}</section>
        <section class="stamp-counter stack">
        ${select(s,'zone','收件星區',zones.map(([name,cost])=>name+' · '+cost+' 月幣'))}
        ${values.map((v,i)=>range(s,'qty'+i,v+' 月幣郵票',0,8,' 枚')).join('')}
        ${live(line([['應付',zones[s.zone][1]+' 月幣'],['已貼',postage(s)+' 月幣'],['差額',(zones[s.zone][1]-postage(s))+' 月幣']]))}
        ${primary('填寫收件代號')}</section></div>`
    },
    issue(s){
      const diff=zones[s.zone][1]-postage(s)
      if(!diff)return
      const rest=diff<0?zones[s.zone][1]:diff
      const base=values.map((_,i)=>diff<0?0:stampCount(s,i))
      let remaining=rest
      for(const i of [2,1,0]){
        const n=Math.min(8-base[i],Math.floor(remaining/values[i]))
        remaining-=n*values[i]
        base[i]+=n
      }
      if(remaining){
        const n=zones[s.zone][1]
        base.splice(0,3,n%5%3,Math.floor(n%5/3),Math.floor(n/5))
      }
      return [diff>0?'郵資不足，還差 '+diff+' 月幣。':'郵資超出所需面額。',diff>0&&!remaining?'補足差額':'重新配票',
        {qty0:base[0],qty1:base[1],qty2:base[2]}]
    },
    proof:s=>live(envelope(s)),summary:s=>[['收件星區',zones[s.zone][0]],['代號',s.to],['郵資',postage(s)+' 月幣'],['套色',inks[s.ink][0]]],
    review:s=>input(s,'to','收件代號，最多八字',8)+'<small>請使用虛構代號。只匯出圖案，不會投遞。</small>',
    reviewIssue:s=>s.to.trim()?null:['還沒有填代號。','填入月兔',{to:'月兔'},'to'],
    file:s=>vector(envelope(s))
  }

  const showsAt=[['沙洲','絹印','一樓'],['漂流','數位版畫','二樓'],['回聲','聲音裝置','二樓']]
  const exhibit=index=>{
    const palette=[['#153749','#ff7749','#85d6ce'],['#e66c48','#f9e8a7','#172f46'],['#204c58','#f8ebcf','#d9b171']][index]
    return svg(300,175,showsAt[index][0]+'展區示意',
      `<rect width="300" height="175" fill="${palette[0]}"/><circle cx="${index===2?156:207}" cy="${index===1?116:76}" r="61" fill="${palette[1]}"/>
      ${Array.from({length:18},(_,j)=>`<path stroke="${palette[2]}" stroke-width="2" fill="none" d="M0 ${45+j*5}q${90+j*4} ${j*6} 300 ${index===0?18:55-j*6}"/>`).join('')}`)
  }
  const museum=s=>{
    let time=s.start
    return s.tour.map((i,j)=>{
      if(j)time+=(showsAt[i][2]===showsAt[s.tour[j-1]][2]?3:8)
      const enter=time
      time+=s['mins'+i]
      return {name:showsAt[i][0],room:showsAt[i][2],enter,leave:time}
    })
  }
  const tourList=s=>line(museum(s).map(v=>[v.room+' · '+v.name,clock(v.enter)+' – '+clock(v.leave)]))
  registry.exhibition={
    museum,showsAt,
    custom:true,icon:'grid',kicker:'海岸美術館　/　潮間帶',steps:['選作品','導覽卡','我的行程'],cta:'排出路線',commit:'保存導覽卡',
    initial:{tour:[0,1,2],mins0:20,mins1:25,mins2:15,start:900,door:0},
    draw(s){
      return `<div class="tide-title">${feature('INTERTIDAL　／　海 岸 美 術 館','沿著潮線，逛一圈。')}<span>10:00 — 18:00</span></div>
      <div class="art-wall">${showsAt.map(([name,form,room],i)=>`<section class="stack tight">${exhibit(i)}
        <div class="row"><h2>${name}</h2><span>${room} ／ ${form}</span></div>
        ${range(s,'mins'+i,'預計停留',5,45,' 分鐘',5)}
        ${action('work:'+i,s.tour.includes(i)?'0'+(s.tour.indexOf(i)+1)+' · 移出路線':'加入路線末端','',`aria-pressed="${s.tour.includes(i)}" aria-label="切換作品 ${name}"`)}</section>`).join('')}</div>
        <section class="walk-times"><div class="stack">${select(s,'start','入館時間',Array.from({length:16},(_,i)=>[600+i*30,clock(600+i*30)]))}
        <small>依選取順序排定。換樓層預留 8 分鐘，同樓層預留 3 分鐘。</small></div>
        ${live(tourList(s)||'<p>請加入作品</p>')}${primary('核對閉館時間')}</section>`
    },
    click(s,cmd,[v]){if(cmd==='work')s.tour=toggle(s.tour,+v)},
    issue(s){
      if(!s.tour.length)return ['目前沒有作品。','加回沙洲',{tour:[0]}]
      const end=museum(s).at(-1).leave
      if(end>1080){
        const start=s.start-Math.ceil((end-1080)/30)*30
        return ['離館時間超過閉館時間。','改在 '+clock(start)+' 入館',{start},'start']
      }
    },
    proof:tourList,
    summary:s=>[['入館',clock(s.start)],['離館',clock(museum(s).at(-1).leave)],['順序',museum(s).map(v=>v.name).join(' → ')],['集合',s.door?'海景窗邊':'一樓大廳']],
    review:s=>seg(s,'door',['一樓大廳','海景窗邊'],'集合地點')+'<small>導覽卡是參觀計畫，需另行預約入場。</small>',
    export:s=>({visits:museum(s)})
  }

  const prints=[['潮汐之前','#efdfb8','#cc4926','#18493b'],['風過稜線','#f5eac6','#b65529','#28452e'],['夜渡','#3a4c63','#f5db97','#101c35']]
  const frames=[['胡桃木','#553522'],['煙黑','#232529'],['原木','#cda97c']]
  const papers=[[30,20],[45,30],[60,40]]
  const mounts=[[40,30],[60,45],[80,60]]
  const units=pair=>pair.join(' × ')+' cm'
  const fits=(s,i=s.mount)=>papers[s.paper].every((n,j)=>n+s.margin*2<=mounts[i][j])
  const engraved=s=>{
    const [name,sky,sun,hill]=prints[s.print]
    const [w,h]=mounts[s.mount].map(n=>n*10),[pw,ph]=papers[s.paper].map(n=>n*10)
    const x=(w-pw)/2,y=(h-ph)/2
    const min=Math.max(0,s.margin*10)
    // Draw the real paper outline relative to the selected frame, including an invalid overhang.
    const padX=Math.max(22,-x+22),padY=Math.max(22,-y+22)
    const coast=s.print===1?'M0 135L90 50L127 82L165 58L300 135Z':
      'M0 105L38 80L77 93L120 104L179 113L242 94L300 64V135H0Z'
    return svg(w+padX*2,h+padY*2,name+' · '+units(mounts[s.mount])+' 畫框',
      `<g transform="translate(${padX} ${padY})">
      <rect width="${w}" height="${h}" fill="#fffcf2" stroke="${frames[s.frame][1]}" stroke-width="27"/>
      <svg x="${x}" y="${y}" width="${pw}" height="${ph}" viewBox="0 0 300 200">
      <rect width="300" height="200" fill="${sky}"/>
      <circle cx="${s.print===0?105:201}" cy="70" r="36" fill="${sun}"/>
      <path d="${coast}" fill="${hill}"/>
      <path d="M0 122H300V200H0Z" fill="${hill}"/>
      ${Array.from({length:25},(_,j)=>`<path d="M-18 ${126+j*3.5}q${65+j*2} ${j%9-6} 174 ${j%4-4}t164 0" stroke="${sky}" stroke-width="${j%2 ? .55 : 1.4}" fill="none"/>`).join('')}
      ${s.print===2?`<path fill="${sun}" d="M159 143H211L201 148H169ZM179 141V108L202 141Z"/>`:''}
      </svg>
      <rect x="${min}" y="${min}" width="${w-2*min}" height="${h-2*min}" stroke="${fits(s)?'#807663':'#c42524'}" stroke-dasharray="6 4" stroke-width="${fits(s)?1:4}" fill="none"/>
      </g>`,'mounted-art')
  }
  const mat=s=>line([['左右留白',(mounts[s.mount][0]-papers[s.paper][0])/2+' cm'],['上下留白',(mounts[s.mount][1]-papers[s.paper][1])/2+' cm']])
  registry.folio={
    papers,mounts,prints,units,
    custom:true,icon:'grid',kicker:'島的側影　/　FRAME STUDY',steps:['試掛','裝裱尺寸','收藏室'],cta:'核對尺寸',commit:'保存裝裱圖',format:'SVG',
    initial:{print:0,paper:0,mount:0,margin:4,frame:0,glass:0},
    draw(s){
      return `<div class="frame-study"><section class="print-wall">${live(engraved(s))}
        <div class="row"><b>島的側影　／　0${s.print+1}</b><span>${prints[s.print][0]}</span></div></section>
        <section class="stack">${feature('EDITION 　/　 ONE OF TWENTY','想留下，哪一刻？')}
        ${seg(s,'print',prints.map(v=>v[0]),'作品')}<div class="two">${select(s,'paper','畫芯尺寸',papers.map(units))}${select(s,'mount','框面尺寸',mounts.map(units))}</div>
        ${range(s,'margin','每邊最少留白',2,10,' cm')}${live(mat(s))}
        ${seg(s,'frame',frames.map(v=>v[0]),'木框顏色')}
        <small>虛線內為可用範圍。框面尺寸不含外框厚度。</small>${primary('檢查畫框')}</section></div>`
    },
    issue(s){
      if(!fits(s)){
        const mount=mounts.findIndex((v,i)=>fits(s,i))
        return ['畫芯超過留白後的可用範圍。','換成 '+units(mounts[mount]),{mount},'mount']
      }
    },
    proof:engraved,summary:s=>[['作品',prints[s.print][0]],['畫芯',units(papers[s.paper])],['框面',units(mounts[s.mount])],['最少留白',s.margin+' cm'],['木框',frames[s.frame][0]],['表面',s.glass?'霧面':'透明']],
    review:s=>mat(s)+seg(s,'glass',['透明','霧面'],'表面')+'<small>下載內容為版畫及裝裱尺寸示意，表面處理記在本頁。</small>',
    file:s=>vector(engraved(s))
  }

  const blossoms=[['波斯菊',5,95,'#ea7837'],['桔梗',9,85,'#95629a'],['洋甘菊',12,70,'#f9e8a6']]
  const secondary=['白色小菊','粉色小菊']
  const leaves=['尤加利','蕨葉']
  const stemPrice=s=>blossoms[s.main][2]*s.stems+s.side*35+s.greens*25
  const flowerDrawing=s=>{
    const {stems,greens,side}=s
    const flowers=Array.from({length:stems+side},(_,i)=>{
      const r=20+Math.sqrt(i)*27,a=i*2.399
      return {x:210+r*Math.cos(a),y:141+r*Math.sin(a)*.79,large:i<stems}
    })
    return svg(420,375,'花束示意，'+blossoms[s.main][0]+' '+stems+' 枝',
      `<path d="M63 127L166 362L246 351L363 126Z" fill="#e9cb96"/>
      ${Array.from({length:greens},(_,i)=>`<g transform="rotate(${(i-(greens-1)/2)*Math.min(22,140/greens)} 210 220)">
      <path d="M210 308V22" stroke="#27593f" stroke-width="3"/>
      ${Array.from({length:5},(_,j)=>`<ellipse cx="${j%2?222:198}" cy="${29+j*27}" rx="${s.leaf?8:16}" ry="24" fill="${s.leaf?'#43603e':'#507963'}" transform="rotate(${j%2?35:-35} ${j%2?222:198} ${29+j*27})"/>`).join('')}</g>`).join('')}
      ${flowers.map(f=>`<path d="M${f.x} ${f.y}L210 306" fill="none" stroke="#345f39" stroke-width="3"/>`).join('')}
      ${flowers.reverse().map(f=>`<g transform="translate(${f.x} ${f.y}) scale(${f.large?1:.55})">
        ${Array.from({length:8},(_,j)=>`<ellipse cy="-22" rx="13" ry="20" fill="${f.large?blossoms[s.main][3]:s.filler?'#f5b7bc':'#fff9ec'}" stroke="#633c26" stroke-width=".65" transform="rotate(${j*45})"/>`).join('')}
        <circle r="11" fill="#693817"/><circle r="6" fill="#ffc35a"/></g>`).join('')}
      <path d="M160 282L253 315M260 272L168 318" stroke="#b34430" stroke-width="10"/>`,'bouquet')
  }
  registry.studio={
    blossoms,stemPrice,secondary,leaves,
    custom:true,icon:'sun',kicker:'小暑花房　/　花束手記',steps:['選花材','束花卡','花束簿'],cta:'對照花材',commit:'收藏配方',
    initial:{main:0,stems:4,side:5,greens:4,filler:0,leaf:0,message:'謝謝這段相伴。'},
    draw(s){
      return `<div class="flower-shop"><section>${feature('小 暑 花 房　/　 SEASONAL','今天，包一束花。')}
        <div class="row florist">${photo('studio',2,'季節花束插畫')}<p>每調整一枝花材，花束與費用就會更新。</p></div>
        ${live(flowerDrawing(s))}</section>
        <section class="stack">${select(s,'main','主花',blossoms.map(([name,n])=>name+' · 可用 '+n+' 枝'))}
          ${range(s,'stems','主花數量',1,12,' 枝')}<hr>
          ${seg(s,'filler',secondary,'配花')}${range(s,'side','配花數量',0,10,' 枝')}
          ${seg(s,'leaf',leaves,'葉材')}${range(s,'greens','葉材數量',0,10,' 枝')}
          ${live(line([['主花每枝',money(blossoms[s.main][2])],['配花與葉材每枝','NT$ 35 ／ 25'],['花材合計',money(stemPrice(s))]]))}
          ${primary('查看花束卡')}</section></div>`
    },
    issue(s){
      if(s.stems>blossoms[s.main][1]){
        const main=blossoms.findIndex(v=>v[1]>=s.stems)
        return ['這季的主花庫存不足。','換成'+blossoms[main][0],{main},'main']
      }
    },
    proof:flowerDrawing,
    summary:s=>[['主花',blossoms[s.main][0]+' × '+s.stems],['配花',secondary[s.filler]+' × '+s.side],['葉材',leaves[s.leaf]+' × '+s.greens],['合計',money(stemPrice(s))],['花卡',s.message||'留白']],
    review:s=>area(s,'message','花卡文字',110)+photo('studio',0,'陽光下的橘白花與陶瓶')
  }

  const pottery=[['赤土線紋杯',1,280,680,0,3],['青灰淺缽',2,460,920,2,2],['米釉圓盤',2,590,760,1,4]]
  const cartons=[['四格盒',4,1100],['八格盒',8,2300],['雙層禮箱',16,4300]]
  const pieces=s=>pottery.map((v,i)=>s['n'+i])
  const totalBy=(s,key)=>sum(pottery.map((v,i)=>v[key]*s['n'+i]))
  const boxFits=(s,i)=>cartons[i][1]>=totalBy(s,1)&&cartons[i][2]>=totalBy(s,2)
  const packing=s=>{
    const filled=totalBy(s,1),capacity=cartons[s.box][1]
    return `<div class="crate-layout">${[2,1,0].map(i=>Array.from({length:s['n'+i]},()=>`<div style="grid-column:span ${pottery[i][1]}">${['杯','缽','盤'][i]}</div>`).join('')).join('')}
      ${Array.from({length:Math.max(0,capacity-filled)},()=>'<span>空</span>').join('')}</div>`+
      line([['佔用格數',filled+' / '+capacity+' 格'],['器物重量',totalBy(s,2)+' / '+cartons[s.box][2]+' g']])
  }
  registry['market-cart']={
    pottery,cartons,pieces,boxFits,packing,totalBy,
    custom:true,icon:'grid',kicker:'日常土器　/　GIFT BOX',steps:['禮盒裝箱','核對內容','裝箱紀錄'],cta:'核對禮盒',commit:'保存裝箱圖',
    initial:{n0:2,n1:1,n2:0,box:0,ship:0},
    draw(s,diagram=packing){
      return `<div class="gift-title">${feature('日 常 土 器　/　季 節 禮 盒','一份禮，裝進日常。')}</div>
      <div class="gift-grid"><section class="stack">${pottery.map(([name,slots,g,cost,index,limit],i)=>`<article class="pottery-item">
        ${photo('market-cart',index,name)}<div class="stack tight"><h2>${name}</h2><small>${g} g　·　${slots} 格　·　${money(cost)}</small>
        ${range(s,'n'+i,'數量',0,limit,' 件')}</div></article>`).join('')}</section>
        <section class="packing-panel stack">${seg(s,'box',cartons.map(c=>c[0]),'包裝選擇')}
        ${live(diagram(s)+line([['商品合計',money(totalBy(s,3))]]),'stack')}
        <p>缽和盤需相鄰兩格，先裝大件，再放杯子。示範費用不含包裝。</p>${primary('核對禮盒')}</section></div>`
    },
    issue(s){
      if(!totalBy(s,1))return ['禮盒裡還沒有器物。','放入一只杯子',{n0:1},'n0']
      if(!boxFits(s,s.box)){
        const box=cartons.findIndex((_,i)=>boxFits(s,i))
        return ['超過這個禮盒的格數或重量。','換成'+cartons[box][0],{box},'box']
      }
    },
    proof:packing,summary:s=>[['包裝',cartons[s.box][0]],['件數',sum(pieces(s))],['重量',totalBy(s,2)+' g'],['取貨',s.ship?'宅配':'工作室自取'],['含運總計',money(totalBy(s,3)+s.ship*120)]],
    review:s=>line(pottery.map((v,i)=>[v[0],s['n'+i]+' 件']))+seg(s,'ship',['自取','宅配 +120'],'取貨方式'),
    export:s=>({contents:pottery.map(([name,slots],i)=>({name,slots,count:s['n'+i]}))})
  }
})()
