(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,num,range,input,area,tick,pill,facts,meter,line,
    live,feature,photo,cover,money,pad,clock,svg,table,panel,split,sum,round,toggle,move,clamp,esc}=studio
  const primary=text=>action('review',text+icon('next'),'primary')

  const teas=[
    ['梨山烏龍',93,[55,45,60],'梨子與桂花','山裡的霧散了，葉底還留著蜜香。'],
    ['文山包種',88,[45,35,50],'梔子與青竹','留一點空間，讓條索舒展。'],
    ['日月潭紅玉',90,[40,35,45],'薄荷與肉桂','一盞琥珀色，帶清涼的尾韻。']
  ]
  const strengths=['清淡','適中','濃郁']
  const steep=s=>teas[s.tea][2].map(n=>n+(s.strength-1)*10+(s.season?5:0))
  const recipe=s=>`<div class="tea-rounds">${steep(s).map((seconds,i)=>`<div>
    <small>第 ${'一二三'[i]} 泡</small><b>${seconds} <i>秒</i></b>${meter(seconds/70*100,'chart')}
    </div>`).join('')}</div>`
  const grams=s=>round(s.ml/20)
  registry['tea-day']={
    steep,
    custom:true,icon:'sun',kicker:'日茶所　/　四時茶帖',steps:['調茶','核對茶譜','品茶記'],cta:'製作茶譜',commit:'收進品茶記',
    initial:{tea:0,temp:93,strength:1,ml:140,notes:'',cup:0},
    draw(s){
      const [name,t,,aroma,note]=teas[s.tea]
      return `<div class="tea-spread"><figure>${photo('tea-day',0,'茶壺正注入白瓷盞')}<figcaption>白 露　・　卷 四</figcaption>
        <div class="row"><h2>${name}</h2><span>${aroma}</span></div><p>${note}</p></figure>
        <section class="stack">${feature('日 茶 所　　／　　試 泡','為自己，沏三盞茶。')}
        ${seg(s,'tea',teas.map(t=>t[0]),'茶款')}
        <div class="two">${range(s,'ml','茶壺容量',80,240,' ml',10)}${range(s,'temp','注水溫度',75,100,' °C')}</div>
        ${live(`<div class="row"><span>茶葉　<strong>${grams(s)} g</strong></span>
          ${pill('參考 '+(t-2)+'–'+(t+2)+' °C',Math.abs(s.temp-t)>2?'warn':'ok')}</div>`)}
        ${seg(s,'strength',strengths,'口感')}${recipe(s)}
        <div class="row"><small>每 20 ml 配一克茶，依口感調整時間。</small>${primary('寫下茶譜')}</div>
        </section></div>`
    },
    change(s,key){if(key==='tea')s.temp=teas[s.tea][1]},
    issue(s){
      if(Math.abs(s.temp-teas[s.tea][1])>2)return ['超出這款茶的溫區。','改用建議水溫',{temp:teas[s.tea][1]},'temp']
    },
    proof:recipe,
    summary:s=>[['茶款',teas[s.tea][0]],['茶量',grams(s)+' g / '+s.ml+' ml'],['水溫',s.temp+' °C'],['口感',strengths[s.strength]],
      ['三泡秒數',steep(s).join(' · ')],['最喜歡的茶湯','第 '+(s.cup+1)+' 泡'],['手記',s.notes||'留白']],
    review:s=>seg(s,'cup',['第一泡','第二泡','第三泡'],'最喜歡的茶湯')+area(s,'notes','記下這一壺',160)+photo('tea-day',1,'清晨山間茶園')
  }

  const woods=[['原色橡木',8400],['胡桃木',11200],['炭黑橡木',9200]]
  const tableLengths=[120,180,240]
  const dimension=s=>({x:round((s.width-tableLengths[s.size])/2),y:round((s.depth-80)/2-51),
    pitch:round(tableLengths[s.size]/(s.seats/2))})
  const seating=s=>{
    const {x,y,pitch}=dimension(s),l=tableLengths[s.size]
    const rect=(x,y,w,h,fill,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="currentColor" stroke-width="1.1"/>`
    return svg(s.width+8,s.depth+8,'餐桌俯視圖，長 '+l+' cm，兩側共 '+s.seats+' 席',
      `<g transform="translate(4 4)">${rect(0,0,s.width,s.depth,'var(--panel)')}
      ${rect(x,(s.depth-80)/2,l,80,'var(--tint)',8)}
      <g font-weight="600" text-anchor="middle"><text x="${s.width/2}" y="${s.depth/2+4}">${l} × 80</text>
      <text x="${s.width/2}" y="24">${s.width} cm</text><text x="${s.width/2}" y="${s.depth-11}">${s.depth} cm 深</text></g>
      ${Array.from({length:s.seats},(_,i)=>{
        const top=i<s.seats/2
        const start=x+(i%(s.seats/2)+.5)*pitch-27
        const end=top?y:s.depth-y-51
        return rect(start,end,54,51,pitch<60?'var(--tint)':'var(--soft)',12)+
          rect(start+3,top?end+2:end+43,48,6,'var(--accent)',3)
      }).join('')}</g>`,'dining-plan')
  }
  const sizes=s=>{
    const {x,y,pitch}=dimension(s)
    return facts(['每席寬度',pitch+' cm','目標 60',pitch<60?'bad':''],['端距',x+' cm','目標 40',x<40?'bad':''],['椅背後方',y+' cm','目標 40',y<40?'bad':''])
  }
  registry.stillwood={
    dimension,
    custom:true,icon:'grid',kicker:'STILLWOOD　/　LOOP 01',steps:['空間試擺','搭配單','我的空間'],cta:'確認搭配',commit:'保存配置圖',
    initial:{size:1,seats:6,width:360,depth:320,wood:0,mat:false},
    draw(s){
      return `<div class="wood-grid">
        <div class="wood-copy">${feature('LOOP 01　/　DINING','留一點，給走動的空間。')}${photo('stillwood',0,'橡木桌與弧背椅')}<p>椅寬 54、深 51 公分。俯視圖以最外側椅背估算剩餘空間。</p></div>
        <section class="wood-canvas stack">${live(seating(s)+sizes(s),'stack')}</section>
        <section class="wood-config stack"><h2>01　房間尺寸</h2>
        ${range(s,'width','寬',270,480,' cm',10)}${range(s,'depth','深',240,400,' cm',10)}
        <hr><h2>02　餐桌與座位</h2>${seg(s,'size',tableLengths.map(l=>l+' cm'),'桌長')}
        ${seg(s,'seats',[4,6,8].map(n=>[n,n+' 席']),'椅數')}
        ${select(s,'wood','木色',woods.map(w=>w[0]))}${primary('查看搭配')}</section></div>`
    },
    issue(s){
      const {x,y,pitch}=dimension(s)
      if(y<40)return ['椅背後方空間不足。','將房深調為 270 cm',{depth:270},'depth']
      if(x<40||pitch<60){
        const size=Math.min(s.size,s.width<320?1:2),seats=Math.min(s.seats,tableLengths[size]/30)
        return ['每席寬度或桌端距離不足。','改用 '+tableLengths[size]+' cm · '+seats+' 席',{size,seats},'seats']
      }
    },
    proof:seating,
    summary:s=>[['桌面',tableLengths[s.size]+' × 80 cm'],['房間',s.width+' × '+s.depth+' cm'],['椅數',s.seats+' 席'],
      ['木色',woods[s.wood][0]],['椅腳墊',s.mat?'加購':'無'],['椅子與配件合計',money(s.seats*(woods[s.wood][1]+(s.mat?180:0)))]],
    review:s=>photo('stillwood',s.wood+1,woods[s.wood][0]+'弧背椅')+sizes(s)+tick(s,'mat','每席加配椅腳墊 · NT$ 180')+
      line([['椅子單價',money(woods[s.wood][1])],['餐桌','僅示意尺寸，不列價']]),
    export:s=>({clearanceCm:dimension(s)})
  }

  // Fictional compatibility bands for the sample board. This is not a kiln controller.
  const bodies=[['赤陶 A',980,1080],['白陶 B',1150,1230],['砂陶 C',1190,1260]]
  const glazes=[['落日橙',1000,1080,'#ce4827'],['抹茶綠',1180,1220,'#697740'],['海洋藍',1200,1250,'#254792']]
  const vessels=['馬克杯','小花瓶']
  const band=r=>r[1]+'–'+r[2]+' °C'
  const overlap=(a,b)=>[Math.max(a[1],b[1]),Math.min(a[2],b[2])]
  const claySketch=s=>svg(400,310,glazes[s.glaze][0]+vessels[s.form],
    `<ellipse cx="200" cy="270" rx="160" ry="17" fill="currentColor" opacity=".13"/>
    <g fill="${glazes[s.glaze][3]}" stroke="currentColor" stroke-width="2" transform="rotate(-5 200 152)">
    ${s.form?'<path d="M145 40H252L244 102Q341 144 276 258Q197 273 113 254Q57 151 156 102Z"/><ellipse cx="199" cy="40" rx="53" ry="9" fill="var(--ink)"/>':
      `<path fill="none" stroke="${glazes[s.glaze][3]}" stroke-width="25" d="M254 109Q371 70 328 171Q307 210 247 196"/>
      <path d="M71 80 Q151 91 273 80 L254 253 Q177 268 92 253 Z"/><ellipse cx="172" cy="80" rx="101" ry="13" fill="var(--ink)"/>`}
      <path d="${s.form?'M105 182':'M88 165'}q14 42 30 0t30 0t30 0t30 0t30 0" fill="none" stroke="#fff6e4" stroke-width="9"/>
      </g>`,'pottery')
  const firing=s=>{
    const [a,b]=overlap(bodies[s.body],glazes[s.glaze])
    return `<div class="firing stack tight">${[bodies[s.body],glazes[s.glaze]].map(v=>`<div class="row"><b>${v[0]}</b><span>${band(v)}</span>
      <div class="temperature"><i style="margin-left:${(v[1]-950)/3.5}%;width:${(v[2]-v[1])/3.5}%"></i><u style="left:${(s.temp-950)/3.5}%"></u></div></div>`).join('')}
      ${pill(a>b?'溫區沒有交集':'重疊溫區 '+a+'–'+b+' °C',a<=s.temp&&b>=s.temp?'ok':'bad')}</div>`
  }
  registry.clayroom={
    glazes,bodies,vessels,
    custom:true,kicker:'土曜日　/　KILN CLUB',icon:'layers',steps:['搭配','檢查溫區','作品籤'],cta:'做標籤',commit:'收進作品簿',
    initial:{body:1,glaze:1,temp:1200,form:0,mark:'圓與波'},
    draw(s){
      return `<div class="clay-studio"><section>${feature('土 曜 日 ‧ 試 片 室','這一窯，燒什麼？')}
        ${claySketch(s)}${seg(s,'form',vessels,'器型')}</section>
        <div class="clay-sheet stack"><h2>01　泥料與釉色</h2>${seg(s,'body',bodies.map(v=>v[0]),'泥料')}
        <div class="glaze-grid">${glazes.map(([name,,,color],i)=>choice('glaze',i,s.glaze,`<i style="background:${color}"></i>${name}`)).join('')}</div>
        <hr><h2>02　溫區比對</h2>
        ${range(s,'temp','溫度標記',950,1300,' °C',10)}${live(firing(s))}${primary('製作入窯標籤')}
        <small>虛構試片，只用於搭配練習。請勿用來操作窯爐。</small></div></div>`
    },
    issue(s){
      const clay=bodies[s.body]
      const [a,b]=overlap(clay,glazes[s.glaze])
      if(a>b){
        const glaze=s.body?1:0
        return ['泥料和釉色沒有共同溫區。','換成'+glazes[glaze][0]+'並調溫',{glaze,temp:glaze?1200:1040},'glaze']
      }
      if(s.temp<a||s.temp>b)return ['溫度標記在重疊區以外。','移至最近邊界',{temp:clamp(s.temp,a,b)},'temp']
    },
    proof:claySketch,summary:s=>[['落款',s.mark],['器型',vessels[s.form]],['泥料',bodies[s.body][0]],['釉色',glazes[s.glaze][0]],['示意溫度',s.temp+' °C']],
    review:s=>input(s,'mark','標籤落款',20)+firing(s),
    reviewIssue:s=>s.mark.trim()?null:['請留下作品落款。','使用器型名',{mark:vessels[s.form]},'mark']
  }

  const tracks=[
    ['河岸緩行',24,[6,15,16,10,21,9,17,8,6],['河堤','北橋','水門','車站']],
    ['岬角折返',48,[6,17,63,54,114,54,63,17,6],['漁港','岬角平台','漁港','車站']],
    ['山線環道',72,[6,60,94,45,235,189,320,85,6],['林道口','茶亭','稜線','車站']]
  ]
  const ride=s=>{
    const [,km,height,stops]=tracks[s.route]
    let time=s.depart
    return stops.map((stop,i)=>{
      const slice=height.slice(i*2,i*2+3)
      const rise=sum(slice.slice(1).map((h,j)=>Math.max(0,h-slice[j])))
      const minutes=Math.ceil(km/4/s['pace'+i]*60)
      if(i===2)time+=s.rest
      time+=minutes
      return {stop,rise,minutes,km:km/4*(i+1),time}
    })
  }
  const profile=s=>{
    const [,km,h]=tracks[s.route]
    const points=h.map((n,i)=>[i*75,154-n/Math.max(...h)*123])
    return svg(600,190,km+' 公里路線海拔',
      `<path d="M0 154L${points.join(' ')}L600 154Z" fill="var(--tint)"/>
        <path d="M${points.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="4"/>
        ${points.map(([x,y],i)=>i%2?'':`<circle cx="${x}" cy="${y}" r="5" fill="var(--ink)"/><text text-anchor="${i===0?'start':i===8?'end':'middle'}" x="${x}" y="182">${i*km/8} km</text>`).join('')}`)
  }
  const ridePlan=s=>line(ride(s).map(({stop,rise,km,time},i)=>[km+' km · '+stop+(i===1?' 補給':''),'↑ '+rise+' m　'+clock(time)]))
  const arrival=s=>ride(s).at(-1).time
  registry.pedal={
    ride,arrival,
    custom:true,icon:'pulse',kicker:'PEDAL　/　SUNDAY CLUB',steps:['路線設定','分段路書','騎乘紀錄'],cta:'整理路書',commit:'保存車隊路書',
    initial:{route:1,depart:420,rest:15,pace0:23,pace1:16,pace2:21,pace3:28,meet:1},
    draw(s){
      const [title,km,,stops]=tracks[s.route]
      return `<div class="bike-hero">${cover('pedal','車隊沿海疾行')}${feature('SUNDAY CLUB　/　0'+(s.route+1),km+' KM　'+title)}</div>`+
        split(seg(s,'route',tracks.map(t=>t[0]),'路線')+profile(s)+
          live(facts(['爬升',sum(ride(s).map(r=>r.rise))+' m'],['補給',s.rest+' 分鐘'],['預計抵達',clock(arrival(s)),'12:00 收隊',arrival(s)>720?'bad':''])+ridePlan(s),'stack'),
          panel('四段配速',`<div class="two">${stops.map((v,i)=>num(s,'pace'+i,(i+1)+' · '+v,12,40,'km/h')).join('')}</div>`+
            select(s,'depart','出發時間',Array.from({length:13},(_,i)=>[300+i*30,clock(300+i*30)]))+
            range(s,'rest','中途補給',0,30,' 分鐘',5)+'<small>以各段填入的平均速度估時，爬升另列。示範路線，非導航。</small>'+primary('核對路書')))
    },
    issue(s){
      if(arrival(s)>720){
        const depart=Math.floor((720-arrival(s)+s.depart)/30)*30
        return ['隊伍將在收隊時間後抵達。','提前到 '+clock(depart)+' 出發',{depart},'depart']
      }
    },
    proof:s=>profile(s)+ridePlan(s),
    summary:s=>[['路線',tracks[s.route][0]],['出發',clock(s.depart)],['補給',s.rest+' 分鐘'],['抵達',clock(arrival(s))],['集合點',s.meet?'車站東口':'停車場']],
    review:s=>seg(s,'meet',['停車場','車站東口'],'集合點')+line(ride(s).map((r,i)=>['第 '+(i+1)+' 段',s['pace'+i]+' km/h · '+r.minutes+' 分鐘'])),
    export:s=>({stages:ride(s)})
  }

  const nights=['10.16　19:30','10.17　15:00']
  const sold=[[1,2,6,9,11,14,23],[0,2,3,10,12,16,20]]
  const seatName=i=>'ABCD'[Math.floor(i/6)]+(i%6+1)
  const section=i=>i<12?0:1
  const available=(s,i)=>!sold[s.night].includes(i)&&s.zone===section(i)
  const pair=s=>{
    const candidates=Array.from({length:24},(_,i)=>i)
      .filter(i=>i%6<5 && available(s,i) && available(s,i+1))
      .sort((a,b)=>Math.abs(a-(s.selected[0]??0))-Math.abs(b-(s.selected[0]??0)))
    const first=candidates[0]
    return first==null?[]:[first,first+1]
  }
  const adjacent=s=>s.selected.length===2&&s.selected[1]===s.selected[0]+1&&s.selected[0]%6<5&&s.selected.every(i=>available(s,i))
  const seatLabels=s=>s.selected.map(seatName).join(' · ')||'尚未選座'
  const rateFor=s=>s.zone?800:1200
  const concertCost=s=>money(rateFor(s)*s.selected.length*(s.ticket ? .8 : 1))
  const concert=s=>`<div class="concert-ticket"><small>SONATA　｜　弦與夜</small>
    <h2>${seatLabels(s)}</h2><span>序曲小廳　·　${nights[s.night]}</span><small>示範預選票，無入場效力</small></div>`
  registry.sonata={
    inventory:sold,pair,adjacent,seatLabels,concertCost,
    custom:true,dark:true,icon:'moon',kicker:'SONATA　/　弦與夜',steps:['連席選位','預選票','我的票券'],cta:'檢查座位',commit:'保存預選票',
    initial:{night:0,zone:0,selected:[3,4],ticket:0},
    draw(s){
      return `<div class="auditorium"><section class="concert-copy stack">
      ${feature('SONATA　/　序 曲 小 廳','與你相鄰。','弧光　／　看不見的河　／　沒有燈的房間')}
      ${seg(s,'night',nights,'場次')}${seg(s,'zone',['A、B 排 · 1,200','C、D 排 · 800'],'每席票價')}
      <p>選兩張同排相鄰的座位。換場或換區會重新配對。再點已選的座位可以取消。</p>
      ${line([['已選',seatLabels(s)],['兩席全票合計',money(rateFor(s)*2)]])}
      <div class="row">${action('nearest','幫我配對')}${primary('核對座位')}</div>
      </section><section class="hall-seats">
      <div class="stage-arch">舞　　台</div>
      <div class="seat-grid">${Array.from({length:24},(_,i)=>{
        const taken=sold[s.night].includes(i)
        return action('seat:'+i,taken?'×':seatName(i),'seat',
          `aria-label="${seatName(i)}${taken?' 已售':s.zone===section(i)?'':' 其他票區'}" aria-pressed="${s.selected.includes(i)}" ${available(s,i)?'':'disabled'}`)
      }).join('')}</div>
      <div class="row"><small>× 已售　／　灰字為其他票區</small>${pill(adjacent(s)?'同排相鄰':'待配對',adjacent(s)?'ok':'warn')}</div></section></div>`
    },
    change(s,key){if(key==='night'||key==='zone')s.selected=pair(s)},
    click(s,cmd,[v]){
      if(cmd==='nearest')s.selected=pair(s)
      if(cmd==='seat'&&available(s,+v))s.selected=s.selected.includes(+v)?toggle(s.selected,+v):[...s.selected.slice(-1),+v].sort((a,b)=>a-b)
    },
    issue:s=>!adjacent(s)?['請選兩個同排相鄰的席位。','改用 '+pair(s).map(seatName).join('、'),{selected:pair(s)}]:null,
    proof:concert,summary:s=>[['座位',seatLabels(s)],['場次',nights[s.night]],['票種',s.ticket?'雙人套票':'全票'],['合計',concertCost(s)]],
    review:s=>seg(s,'ticket',['全票','雙人套票 8 折'],'票種')+line([['入場',s.night?'14:40':'19:10'],['演出時間','80 分鐘，含中場休息']])
  }

  const courses=['Antipasti　前菜','Primo　第一道','Secondo　主菜','Dolci　甜點']
  const dishes=[
    [['牛番茄與布拉塔',320,'奶'],['香草橄欖',240,'']],
    [['番茄手工波浪麵',380,'奶'],['羅勒野菇燉飯',360,'']],
    [['檸檬奶油鮮魚',520,'魚奶'],['爐烤時蔬',340,''],['香草烤魚',500,'魚']],
    [['大桌提拉米蘇',180,'奶'],['檸檬雪酪',160,'']]
  ]
  const familyDishes=s=>dishes.map((course,i)=>course[s['dish'+i]])
  const repeats=s=>Math.ceil(s.guests/2)
  const menuTotal=s=>sum(familyDishes(s).map(d=>d[1]))*repeats(s)
  const conflicts=(s,d)=>s.noFish&&d[2].includes('魚')||s.noMilk&&d[2].includes('奶')
  const meal=s=>line(familyDishes(s).map(d=>[d[0]+' × '+repeats(s),money(d[1]*repeats(s))]))
  registry.tavola={
    menuTotal,
    custom:true,kicker:'TAVOLA　/　PER LA TAVOLA',icon:'grid',steps:['配菜','桌次','餐桌紀錄'],cta:'檢查菜單',commit:'收藏桌菜',
    initial:{guests:4,noMilk:false,noFish:false,dish0:0,dish1:0,dish2:0,dish3:0,table:0},
    draw(s){
      return `<div class="tablecloth">
        <section class="trattoria"><div>${feature('TAVOLA　/　MENU DA CONDIVIDERE','今晚一起吃。','兩人共享一份，依人數備四道菜。')}${photo('tavola',3,'傍晚點燈的小館')}</div>
        <div class="stack">${seg(s,'guests',[1,2,3,4].map(n=>[n,n+' 人']),'用餐人數')}
        <div class="row">${tick(s,'noMilk','不選奶類')}${tick(s,'noFish','不選魚類')}</div>
        <small>示範菜單只標記兩種偏好，未做過敏原核對。</small></div></section>
        <section class="tavola-menu"><div class="two">${dishes.map((course,i)=>{
          const d=familyDishes(s)[i]
          return `<article class="stack tight">
            ${i===1?cover('tavola','番茄手工波浪麵'):photo('tavola',[0,0,1,2][i],course[0][0])}
            ${select(s,'dish'+i,courses[i],course.map(d=>d[0]))}
            <div class="row"><small>圖為原菜　·　${money(d[1])} / 份</small>${pill(d[2]||'不含奶、魚',conflicts(s,d)?'bad':'')}</div></article>`
        }).join('')}</div>
        <div class="row"><strong>各 ${repeats(s)} 份　·　${money(menuTotal(s))}</strong>${primary('核對餐桌')}</div></section></div>`
    },
    issue(s){
      const bad=familyDishes(s).map((d,i)=>conflicts(s,d)?i:-1).filter(i=>i>=0)
      if(!bad.length)return null
      return [bad.map(i=>familyDishes(s)[i][0]).join('、')+' 不符飲食偏好。','只替換不合的 '+bad.length+' 道',
        v=>{for(const i of bad)v['dish'+i]=dishes[i].findIndex(d=>!conflicts(v,d))},'dish'+bad[0]]
    },
    proof:meal,
    summary:s=>[['開桌',s.table?'20:00':'18:00'],['人數',s.guests+' 人'],['共用份數','每道 '+repeats(s)+' 份'],
      ['偏好',[s.noFish?'無魚':'',s.noMilk?'無奶':''].filter(Boolean).join('、')||'不限'],['總計',money(menuTotal(s))]],
    review:s=>seg(s,'table',['18:00','20:00'],'用餐時段')+'<p>菜單可留存，未向餐廳訂位。</p>',
    export:s=>({menu:familyDishes(s).map(([name,price])=>({name,price,portions:repeats(s)}))})
  }

  const hikes=[
    ['青岬稜線',[0,2.4,4.6,6.8],[10,230,430,25],['漁港','草坡','青岬','漁村']],
    ['蕨林舊線',[0,.8,2.1,3.4],[70,140,180,120],['林場','木橋','舊站','溪邊']],
    ['燈塔夕徑',[0,.6,1.2,1.9],[5,42,60,18],['沙灣','觀海臺','燈塔','候船亭']]
  ]
  function schedule(s){
    const [,km,height,place]=hikes[s.trail]
    const outbound=Array.from({length:s.stop+1},(_,i)=>i)
    let time=s.start
    const points=[...outbound,...outbound.slice(0,-1).reverse()]
    return points.map((j,i)=>{
      if(i){
        const previous=points[i-1]
        if(i===s.stop+1)time+=s.rest
        time+=Math.ceil(Math.abs(km[j]-km[previous])*s.pace+Math.max(0,height[j]-height[previous])/10)
      }
      return {place:place[j],turn:s.stop===i,height:height[j],time}
    })
  }
  const backAt=s=>schedule(s).at(-1).time
  const hikeTable=s=>line(schedule(s).map(p=>[(p.turn?'折返 · ':'')+p.place,p.height+' m　'+clock(p.time)]))
  const walk=s=>`<div class="trail-stats">${facts(['來回',round(hikes[s.trail][1][s.stop]*2)+' km'],['回到起點',clock(backAt(s)),'',backAt(s)>1035?'bad':''],['日落前餘裕',(1035-backAt(s))+' 分鐘'])}</div>`+hikeTable(s)
  registry['wild-coast']={
    backAt,schedule,
    custom:true,dark:true,icon:'pin',kicker:'野岸　/　OUT & BACK',steps:['估算時間','行程表','路書夾'],cta:'核對行程',commit:'放進路書夾',
    initial:{trail:0,stop:2,rest:25,start:660,pace:23,kit:0},
    draw(s){
      const [name,km,height,places]=hikes[s.trail]
      return `<div class="coast-head">${feature('野 岸　 /　 來 回 練 習','到哪裡折返？')}${seg(s,'trail',hikes.map(t=>t[0]),'步道')}</div>
        <div class="itinerary"><article class="stack">${photo('wild-coast',s.trail,name)}
        <div class="row"><h2>${name}</h2><span>日落假設　17:15</span></div>
        <div class="trail-options">${places.slice(1).map((v,i)=>choice('stop',i+1,s.stop,`<strong>${v}</strong><span>${km[i+1]} km ／ ${height[i+1]} m</span>`)).join('')}</div>
        <small>示範以相同路線來回，每爬升 10 公尺加 1 分鐘。地點、日照和時間為虛構資料，不作行程依據。</small></article>
        <section class="stack">${select(s,'start','出發時間',Array.from({length:18},(_,i)=>[420+i*30,clock(420+i*30)]))}
        ${range(s,'pace','每公里時間',15,30,' 分鐘')}${range(s,'rest','折返點休息',0,45,' 分鐘',5)}${primary('核對回程')}</section>
        ${live(walk(s),'stack')}</div>`
    },
    issue(s){
      if(backAt(s)>1035){
        const stop=[3,2,1].find(n=>n<s.stop&&backAt({...s,stop:n})<=1035)
        const start=Math.floor((1035-backAt({...s,start:0,stop:1}))/30)*30
        return ['預計在日落以後回到起點。',stop?'改在'+hikes[s.trail][3][stop]+'折返':'改走第一段並提早出發',
          stop?{stop}:{stop:1,start},'stop']
      }
    },
    proof:hikeTable,summary:s=>[['路線',hikes[s.trail][0]],['折返點',hikes[s.trail][3][s.stop]],['折返休息',s.rest+' 分鐘'],
      ['回到起點',clock(backAt(s))],['日落前餘裕',(1035-backAt(s))+' 分鐘'],['路書版式',s.kit?'含高度':'精簡']],
    review:s=>seg(s,'kit',['精簡','含高度'],'路書版式')+'<small>離線練習，無即時路況。</small>',
    export:s=>({fictional:true,stops:schedule(s).map(({place,time,height})=>({place,time:clock(time),...(s.kit?{height}:{})}))})
  }

  const spaces=['公共起居','臥室','餐廚','服務區']
  const functions=s=>spaces.map((_,i)=>s['area'+i])
  const passage=s=>Math.ceil(s.total*s.circulation/100)
  const spaceLeft=s=>s.total-sum(functions(s))-passage(s)
  const program=s=>{
    const rooms=[...functions(s),passage(s)]
    const unit=100/Math.max(s.total,sum(rooms))
    return `<div class="plan-section" aria-hidden="true">${rooms.map((n,i)=>`<div style="width:${unit*n}%"><b>0${i+1}</b></div>`).join('')}</div>
      <div class="program-values">${line([...spaces,'通道'].map((v,i)=>['0'+(i+1)+'　'+v,rooms[i]+' m²']))}
      <div class="row"><span>尚未分配</span><strong class="${spaceLeft(s)<0?'bad':''}">${spaceLeft(s)} m²</strong></div></div>`
  }
  const projects=['海光宅','樹下閱覽室','磚弧烘焙所']
  registry.forma={
    spaces,spaceLeft,passage,
    custom:true,kicker:'FORMA　/　SPACE PROGRAM',icon:'grid',steps:['空間需求','簡報','提案集'],cta:'轉成簡報',commit:'保存空間簡報',
    initial:{total:110,area0:32,area1:26,area2:18,area3:10,circulation:15,priority:0,reference:0,memo:'留一扇看風的窗。'},
    draw(s){
      return `<div class="forma-title">${feature('FORMA　／　PROGRAMME N° 01','空間的分配')}<span>室內需求　·　m²</span></div>
        <div class="forma-program">
        <figure>${photo('forma',s.reference,projects[s.reference])}<figcaption>${select(s,'reference','參考作品',projects)}</figcaption></figure>
        <section class="stack">${num(s,'total','可用面積',3,33055,'m²')}
        ${spaces.map((name,i)=>range(s,'area'+i,name,0,Math.max(55,s.total,s['area'+i]),' m²')).join('')}
        ${range(s,'circulation','通道佔總面積',10,30,'%',5)}
        ${select(s,'priority','若超出，優先縮小',spaces)}</section>
        <section class="stack"><h2>分區比例</h2>${live(program(s))}
        <small>通道面積進位至整平方公尺，圖面僅示意分配比例。</small>${primary('製作簡報')}</section></div>`
    },
    issue(s){
      if(spaceLeft(s)<0){
        const areas=functions(s)
        const index=areas[s.priority]+spaceLeft(s)>=5?s.priority:areas.indexOf(Math.max(...areas))
        const key='area'+index
        return ['分配面積超出 '+(-spaceLeft(s))+' m²。','縮小'+spaces[index],
          {[key]:Math.max(5,s[key]+spaceLeft(s))},key]
      }
    },
    proof:s=>photo('forma',s.reference,projects[s.reference])+program(s),
    summary:s=>[['參考作品',projects[s.reference]],['總面積',s.total+' m²'],['通道',s.circulation+'%'],['保留',spaceLeft(s)+' m²'],['期望',s.memo||'待討論']],
    review:s=>area(s,'memo','最想保留的一件事',140,5)+line([['優先調整',spaces[s.priority]]]),
    export:s=>({rooms:Object.fromEntries(spaces.map((v,i)=>[v,s['area'+i]]))})
  }

  const stories=[['末班船的郵差','林夏',168],['貓的早餐時間','禾安',112],['巷口以南','江早',216]]
  const readingDays=(s,i)=>Math.ceil(((s['part'+i]?32:stories[i][2])-(s.start?.[i]||0))/s.pace)
  const duration=s=>sum(s.bag.map(i=>readingDays(s,i)))
  const readingPlan=s=>{
    let day=1
    return s.bag.map(i=>{
      const start=day
      day+=readingDays(s,i)
      return [stories[i][0]+(s['part'+i]?'・選讀':''),'第 '+start+'–'+(day-1)+' 天']
    })
  }
  const calendar=s=>`<div class="read-days">${Array.from({length:s.days},(_,i)=>{
    const index=s.bag.findIndex((_,j)=>sum(s.bag.slice(0,j+1).map(k=>readingDays(s,k)))>i)
    return `<span class="day-${index}" title="${index<0?'休息':stories[s.bag[index]][0]}">${i+1}${index>=0?' · '+('ABC'[index]):''}</span>`
  }).join('')}</div>`
  const shelf=s=>s.bag.map((i,j)=>`<div class="book-row"><b>${'ABC'[j]}　${stories[i][0]}</b>
    <div class="row">${action('earlier:'+j,'往前一位','','aria-label="將'+stories[i][0]+'往前移" '+(j?'':'disabled'))}
    ${tick(s,'part'+i,'只讀 32 頁')}</div></div>`).join('')
  registry['paper-isle']={
    stories,duration,
    custom:true,kicker:'紙上島　/　讀書小隊',icon:'file',steps:['挑選書袋','閱讀月曆','我的書袋'],cta:'排月曆',commit:'收下月曆',
    initial:{bag:[0,1],days:14,pace:24,part0:false,part1:false,part2:false,name:'海風與貓'},
    draw(s){
      return `<div class="book-header">${feature('PAPER ISLE　 /　 寄 自 海 邊','這星期，你想讀什麼？')}</div>
        <div class="book-shop"><section class="stack"><div class="book-shelf">${stories.map(([name,author,pages],i)=>
          action('book:'+i,photo('paper-isle',i,name)+`<b>${name}</b><small>${author}　${pages} 頁</small>
          <span>${s.bag.includes(i)?'移出書袋':'放進書袋 ＋'}</span>`,'paper-book',`aria-pressed="${s.bag.includes(i)}"`)).join('')}</div>
          ${live(calendar(s)+line(readingPlan(s)),'stack')}
        </section><aside class="bag stack"><h2>我的書袋　·　${s.bag.length}</h2>
          ${shelf(s)||'<p>點一本想讀的書。</p>'}
          ${seg(s,'days',[7,14,21].map(n=>[n,n+' 天']),'閱讀期間')}${range(s,'pace','每天讀幾頁',16,48,' 頁',4)}
          ${live(`<div class="row"><b>預計 ${duration(s)} 天</b>${pill(duration(s)>s.days?'超出天數':'排得下',duration(s)>s.days?'bad':'ok')}</div>`)}
          ${primary('排出月曆')}</aside></div>`
    },
    click(s,cmd,[v]){
      if(cmd==='book')s.bag=toggle(s.bag,+v)
      if(cmd==='earlier')move(s.bag,+v,-1)
    },
    issue(s){
      if(!s.bag.length)return ['還沒有選書。','加入末班船的郵差',{bag:[0]}]
      if(duration(s)>s.days)return ['讀完書袋會超出可用天數。','從最長的一本改為選讀',v=>{
        for(const i of [...v.bag].sort((a,b)=>readingDays(v,b)-readingDays(v,a))){
          v['part'+i]=true
          if(duration(v)<=v.days)break
        }
      }]
    },
    proof:s=>calendar(s)+line(readingPlan(s)),
    summary:s=>[['書袋',s.name],['閱讀順序',s.bag.map(i=>stories[i][0]).join(' → ')],['每日',s.pace+' 頁'],['讀完',duration(s)+' 天'],['休息',s.days-duration(s)+' 天']],
    review:s=>input(s,'name','書袋名字',40)+photo('paper-isle',3,'海邊書店'),
    reviewIssue:s=>s.name.trim()?null:['請填書袋名字。','用第一本書名',{name:stories[s.bag[0]][0]},'name'],
    export:s=>({plan:readingPlan(s)})
  }
})()
