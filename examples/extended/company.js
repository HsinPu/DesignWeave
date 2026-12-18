(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,num,range,input,tick,pill,facts,meter,line,live,
    money,pad,clock,svg,panel,split,sum,round,toggle,move,clamp,feature,photo,cover,esc}=window.Studio
  const next=text=>action('review',text+icon('next'),'primary')
  const project=(k,h,p,illustration,settings,style='')=>`<div class="project ${style}">
    <section>${feature(k,h,p)}${illustration}</section><aside class="stack">${settings}</aside></div>`
  const fieldwork=[
    ['石岸文化中心','公共建築','新北 · 6,400 m²',0,'外牆工程',['市集廣場','戶外梯','二樓展廳'],1,18],
    ['南城轉運站','軌道工程','台中 · 12,800 m²',2,'月台移轉',['北站前廳','連通廊','南月台'],2,12],
    ['南堤散步道','水岸景觀','台北 · 1.8 km',3,'邊坡養護',['河岸步道','觀景看台','草坡'],2,24]
  ]
  const itinerary=s=>s.stops.map(i=>fieldwork[s.site][5][i])
  registry.strataworks={
    icon:'layers',custom:true,kicker:'STRATA / FIELD VISITS',steps:['參訪路線','行前核對','參訪紀錄'],
    initial:{site:0,stops:[0,2],people:6,slot:0},cta:'核對參訪',commit:'製作路線單',
    draw(s){
      const [name,type,location,image,phase,areas,closed,cap]=fieldwork[s.site]
      return `<div class="site-tour"><div class="tour-title">${feature('STRATA　/　OPEN SITE　0'+(s.site+1),'走進施工現場。','從入口到工區邊界，沿著開放動線，看一座公共建築逐步成形。')}
        ${seg(s,'site',fieldwork.map(v=>v[1]),'工程類型')}</div>
        <div class="tour-layout"><figure>${photo('strataworks',image,name)}<figcaption><small>${type}　/　${location}</small><strong>${name}</strong></figcaption></figure>
          <section class="stack"><div class="row"><h2>參觀動線</h2>${pill(phase,'warn')}</div>
          ${areas.map((a,i)=>action('area:'+i,`<span class="mono">0${i+1}</span><b>${a}</b><small>${closed===i?'暫時封閉':'開放'}</small>
            ${icon(s.stops.includes(i)?'check':'plus')}`,'gate',`aria-pressed="${s.stops.includes(i)}"`)).join('')}
          ${range(s,'people','參觀人數',1,30,' 人')}
          ${live(line([['單團上限',cap+' 人'],['預計停留',s.stops.length*20+' 分鐘'],['需要導覽員',Math.ceil(s.people/8)+' 位']]))}
          ${next('核對參訪')}</section></div></div>`
    },
    change(s,key){if(key==='site')s.stops=[0,1,2].filter(i=>i!==fieldwork[s.site][6])},
    click(s,cmd,[i]){if(cmd==='area')s.stops=toggle(s.stops,+i).sort()},
    issue(s){
      const [,,,,,areas,closed,cap]=fieldwork[s.site]
      if(!s.stops.length||s.stops.includes(closed))return [s.stops.length?areas[closed]+'暫時封閉。':'請至少選擇一個開放區域。','改走開放動線',{stops:[0,1,2].filter(i=>i!==closed)}]
      if(s.people>cap)return ['超過本期開放人數。','改為 '+cap+' 人',{people:cap},'people']
    },
    summary:s=>[['工地',fieldwork[s.site][0]],['動線',itinerary(s).join(' → ')],['人數',s.people+' 人'],['集合時間',s.slot?'14:00':'09:30']],
    proof:s=>photo('strataworks',fieldwork[s.site][3],fieldwork[s.site][0]),
    review:s=>seg(s,'slot',['09:30','14:00'],'集合時間')+line(itinerary(s).map((v,i)=>[clock((s.slot?840:570)+i*20),v]))+
      '<p>此處僅排練示範動線，沒有預約真實工地。</p>'
  }

  const lenses=[8,16,35]
  const width=s=>round(s.dist*s.sensor/lenses[s.lens])
  const scene=s=>{
    const spread=clamp(width(s)/s.target*67,20,132),x=clamp(160+s.dist*.28,220,525)
    return svg(700,340,'俯視光路，水平視野 '+width(s)+' mm，目標 '+s.target+' mm',
      `<defs><pattern id="mesh" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 24V0h24" fill="none" stroke="var(--line)"/></pattern>
      <linearGradient id="cone"><stop stop-color="var(--accent)" stop-opacity=".62"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".12"/></linearGradient></defs>
      <rect width="700" height="340" fill="url(#mesh)"/>
      <path d="M146 167L${x} ${167-spread}V${167+spread}Z" fill="url(#cone)" stroke="var(--accent)"/>
      <path d="M40 167H644" stroke="var(--muted)" stroke-dasharray="6 5"/>
      <rect x="46" y="114" width="42" height="106" rx="5" fill="var(--soft)" stroke="var(--accent)"/>
      ${[102,117,143].map((n,i)=>`<ellipse cx="${n}" cy="167" rx="${6+i*2}" ry="${54-i*4}" fill="var(--tint)" stroke="var(--accent)" stroke-width="2"/>`).join('')}
      <path d="M${x} 100h16V234H${x}" stroke="var(--warn)" stroke-width="4" fill="none"/>
      <path d="M146 313H${x}M146 307v12M${x} 307v12" stroke="var(--muted)" stroke-width="2"/>
      <text x="${(x+146)/2}" y="302" text-anchor="middle">${s.dist} mm</text>
      <text x="${x+27}" y="173" style="fill:var(--warn);font-weight:bold">${s.target} mm</text>
      <text x="37" y="78">SENSOR</text><text x="88" y="252">L-${pad(lenses[s.lens])}</text>`)
  }
  registry.lenslab={
    dark:true,custom:true,icon:'eye',kicker:'LENS LAB / OPTICS',steps:['光路試算','選型核對','選型紀錄'],
    initial:{sensor:12.8,lens:1,dist:600,target:420,amount:2},cta:'核對視野',commit:'保存選型表',
    draw(s){
      return project('OPTICS　/　01　·　FIELD OF VIEW','一個鏡頭，能看多寬？','設定感測器與工作距離，試算不同焦段能覆蓋的水平範圍。',
        live(scene(s)+facts(['水平視野',width(s)+' mm'],['保留寬度',round(width(s)-s.target)+' mm','兩側合計',width(s)<s.target?'bad':'ok']),'optics'),
        '<h2>選擇鏡頭</h2>'+lenses.map((v,i)=>choice('lens',i,s.lens,
          `<span class="glass"></span><b>L-${pad(v)}</b><small>${v} mm</small>`,'opt')).join('')+
          select(s,'sensor','感測器寬度',[[8.8,'8.8 mm'],[12.8,'12.8 mm'],[16,'16 mm']])+
          range(s,'dist','工作距離',200,1300,' mm',10)+num(s,'target','要完整入鏡的寬度',50,1300,'mm')+next('核對視野')+
          '<small>近似水平視野 ＝ 距離 × 感測器寬 ÷ 焦距。示意圖省略鏡頭畸變與近攝修正。</small>')
    },
    issue(s){
      if(width(s)<s.target){
        const dist=Math.ceil(s.target*lenses[s.lens]/s.sensor/10)*10
        if(dist<=1300)return ['目前視野不足，無法涵蓋目標。','加大工作距離',{dist},'dist']
        return ['此焦距超出可用距離。','改用 8 mm 廣角',{lens:0,dist:1300},'lens']
      }
    },
    proof:scene,summary:s=>[['鏡頭','L-'+pad(lenses[s.lens])],['感測器',s.sensor+' mm'],['工作距離',s.dist+' mm'],['水平視野',width(s)+' mm'],['試用數量',s.amount+' 組']],
    review:s=>num(s,'amount','樣品組數',1,10,'組')+'<p>選型表保留焦距和估算條件。實際選型還需要量測樣品。</p>',
    export:s=>({targetMm:s.target})
  }

  const materials=[['青檸碎石','瓶蓋與輕質包裝',32],['杏桃汽泡','回收餐盤與色片',22],['藍調積木','工廠邊料與籃框',45]]
  const kilos=s=>round(s.area*4*s.ratio/100,2)
  const formula=s=>`<div class="stack tight">
      ${facts(['再生料',kilos(s)+' kg','現有 '+materials[s.mix][2]+' kg',kilos(s)>materials[s.mix][2]?'bad':'ok'],
      ['基底材料',round(s.area*4-kilos(s),2)+' kg'])}
      <div class="composition"><span style="width:${s.ratio}%"></span></div><small>每平方公尺示範用料為 4 kg</small>
    </div>`
  registry.loopmill={
    custom:true,icon:'reset',kicker:'MATERIAL LAB',steps:['調配樣板','配方核對','樣板紀錄'],
    initial:{mix:0,area:8,ratio:70,finish:0},cta:'試算用料',commit:'保存配方',
    draw(s){
      return `<div class="material-spread">
        <section class="blends">${feature('LOOPMILL　/　再生材料實驗室','把碎片拼回日常。')}
          ${materials.map(([name,source],i)=>choice('mix',i,s.mix,
            `${photo('loopmill',i,name)}<span><b>${name}</b><small>${source}</small></span>${icon(i===s.mix?'check':'next')}`,'blend')).join('')}</section>
        <figure class="sample-disc">${photo('loopmill',s.mix,materials[s.mix][0])}<figcaption>No. 0${s.mix+1}</figcaption></figure>
        <aside class="stack"><small>FORMULA / 0${s.mix+1}</small><h2>${materials[s.mix][0]}</h2>
          ${range(s,'ratio','再生料比例',10,95,'%',5)}${num(s,'area','預計面積',1,30,'m²')}
          ${live(formula(s))}${next('試算用料')}</aside></div>`
    },
    issue(s){
      if(kilos(s)>materials[s.mix][2]){
        const area=Math.floor(materials[s.mix][2]*100/(4*s.ratio))
        return ['再生料存量不足，無法製作整批。','縮至 '+area+' m²',{area},'area']
      }
    },
    proof:s=>photo('loopmill',s.mix,materials[s.mix][0]),
    summary:s=>[['材質',materials[s.mix][0]],['面積',s.area+' m²'],['再生比例',s.ratio+'%'],['再生料',kilos(s)+' kg'],['表面',s.finish?'細磨面':'原粒面']],
    review:s=>seg(s,'finish',['原粒面','細磨面'],'表面處理')+formula(s)
  }

  function elevation(s){
    const x=52+s.position*5
    return svg(704,360,'橋跨示意，左跨 '+s.position+' m，右跨 '+(120-s.position)+' m',
      `<defs><pattern id="draft" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 20V0h20" fill="none" stroke="currentColor" opacity=".17"/></pattern>
      <pattern id="restricted" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect width="4" height="12" fill="var(--warn)" opacity=".6"/></pattern></defs>
      <rect width="704" height="360" fill="url(#draft)"/>
      <rect x="302" y="201" width="100" height="97" fill="url(#restricted)"/>
      <g stroke="currentColor" fill="none" stroke-width="2">
      <path d="M24 180H680V200H24ZM52 200v90h-22v-90m622 0v90h22v-90M52 180Q${(52+x)/2} 15 ${x} 180Q${(x+652)/2} 15 652 180"/>
      ${[[52,x],[x,652]].map(([lo,hi])=>Array.from({length:9},(_,n)=>{
        const t=(n+1)/10
        return `<path d="M${lo+(hi-lo)*t} 180v${-330*t*(1-t)}"/>`
      }).join('')).join('')}
      <path d="M52 50H652M52 43v14M${x} 43v14M652 43v14M${x} 56V290" stroke-dasharray="4 3"/></g>
      <rect x="${x-9}" y="198" width="18" height="92" fill="var(--warn)"/>
      <path d="M10 290h684M10 296h684" stroke="currentColor"/>
      <g text-anchor="middle" style="font-weight:700"><text x="${(52+x)/2}" y="38">${s.position} m</text><text x="${(x+652)/2}" y="38">${120-s.position} m</text>
      <text x="352" y="330">通航帶 50–70 m</text></g>`)
  }
  registry.arcspan={
    custom:true,icon:'layers',dark:true,kicker:'ARC / SPAN　・　FIG 03',steps:['側視研究','圖說核對','圖說紀錄'],
    initial:{position:42,treatment:0},cta:'核對橋跨',commit:'保存示意圖',format:'SVG',
    draw(s){
      return `<div class="blueprint">${feature('ARC / SPAN　　DRAWING NO. 03','河面上的兩段弧線','用滑桿或方向鍵移動中墩。先在圖上留出通航帶，再核對左右跨距。')}
      <div class="bridge-board"><figure>${live(elevation(s))}<figcaption>01　/　立面研究　　總長 120 m　　示意圖，非施工圖</figcaption></figure>
      <section class="stack"><h2>中墩定位</h2>${range(s,'position','距左岸',25,95,' m')}
      ${live(line([['左跨',s.position+' m'],['右跨',(120-s.position)+' m'],['通航帶',noPier(s)?'墩位重疊':'已避開']]))}
      ${next('核對橋跨')}</section></div></div>`
    },
    issue:s=>noPier(s)?['中墩落入通航帶，請調整位置。','移至最近的岸側',{position:s.position<=60?47:73},'position']:null,
    proof:elevation,summary:s=>[['跨距',s.position+' + '+(120-s.position)+' m'],['全長','120 m'],['輸出版本',s.treatment?'黑白圖說':'藍圖']],
    review:s=>seg(s,'treatment',['藍圖','黑白圖說'],'輸出版本')+'<p>此圖只用來比較位置，不包含結構分析，也不適用於工程決策。</p>',
    file:s=>({ext:'svg',type:'image/svg+xml',body:elevation(s).replace('class="diagram ','width="704" height="360" style="background:'+(s.treatment?'white;color:black':'#123c8e;color:white')+'" class="diagram ').replaceAll('var(--warn)',s.treatment?'black':'#ffc951').replace('<defs>','<style>text{fill:currentColor;font-family:sans-serif}</style><defs>')})
  }
  const noPier=s=>s.position>=49&&s.position<=71

  const blends=['晨霧','街燈','黑夜']
  const bags=s=>Math.ceil(s.cups*7*s.grams/500)
  const loads=s=>Array.from({length:s.days},(_,i)=>Math.floor(bags(s)/s.days)+(i<bags(s)%s.days?1:0))
  const batch=s=>line(loads(s).map((n,i)=>['週'+['一','三','五'][i],n+' 包 · '+n/2+' kg']))
  registry.roastery={
    custom:true,dark:true,icon:'clock',kicker:'EMBER & CO.　/　WHOLESALE',steps:['每週用量','分批明細','供豆紀錄'],
    initial:{blend:1,cups:62,grams:18,days:2,roast:0},cta:'核對供豆',commit:'保存供豆計畫',
    draw(s){
      return `<div class="roast"><div class="stack">
        ${feature('EMBER & CO.　 •　 ROASTED WEEKLY','下一週，烘多少？','每一包 500 克。從店裡的一杯開始，估算七天的咖啡用量。')}
        ${seg(s,'blend',blends,'配方')}
        <div class="two">${num(s,'cups','每日杯數',10,120,'杯')}${num(s,'grams','每杯用豆',12,22,'克')}</div>
        ${seg(s,'days',[[1,'每週一批'],[2,'每週兩批'],[3,'每週三批']],'配送頻率')}</div>
        <figure>${photo('roastery',s.blend,blends[s.blend])}<figcaption>0${s.blend+1}　·　${blends[s.blend]}　/　${['杏桃與蜂蜜','榛果與牛奶巧克力','黑糖與烤堅果'][s.blend]}</figcaption></figure>
        <aside class="stack"><small>WEEKLY ORDER　/　7 DAYS</small>${live(facts(['需求量',round(s.cups*7*s.grams/1000,2)+' kg'],['整包訂購',bags(s)+' 包'])+
          batch(s)+'<small>每批最多 14 包 · 全週剩餘 '+(bags(s)*500-s.cups*7*s.grams)+' 克</small>','stack')}${next('核對供豆')}</aside></div>`
    },
    issue:s=>Math.max(...loads(s))>14?['單批配送超過 14 包的容量。','增加配送頻率',{days:Math.ceil(bags(s)/14)},'days']:null,
    summary:s=>[['配方',blends[s.blend]],['每週用量',s.cups*7*s.grams+' g'],['訂購',bags(s)+' 包'],['分批',loads(s).join(' + ')+' 包'],['包裝',s.roast?'研磨':'整豆']],
    proof:batch,review:s=>seg(s,'roast',['整豆','研磨'],'包裝方式')+'<p>以完整包數出貨，各批至多差一包。這是估算，沒有向供應商送出訂單。</p>'
  }

  const farms=[['澄海離岸風場',8,96,42],['青丘陸域風場',4,48,31]]
  const mw=s=>farms[s.site][1]*s.units
  const year=(size,factor)=>round(size*8760*factor/100000,2)
  const wind=s=>{
    const [name,,max,base]=farms[s.site]
    const model=year(mw(s),s.factor),current=year(max,base)
    return `<div class="stack">
      ${facts(['裝置容量',mw(s)+' MW','併網上限 '+max+' MW',mw(s)>max?'bad':'ok'],['年發電量',model+' GWh','情境估算'])}
      ${[[name+' · 基準',current],[name+' · 本案',model]].map(([k,v])=>
        `<div class="stack tight"><div class="row"><span>${k}</span><b>${v} GWh</b></div>${meter(v/Math.max(model,current)*100,k.includes('基準')?'chart':'')}</div>`).join('')}
      ${line([['相較基準',round(model-current,2)+' GWh / 年']])}</div>`
  }
  registry.aerfield={
    custom:true,icon:'pulse',kicker:'AERFIELD　 /　 ENERGY LAB',steps:['風場情境','發電比較','情境紀錄'],initial:{site:0,units:9,factor:38,period:1},
    cta:'比對發電量',commit:'保存情境',
    draw(s){
      return `<figure class="wind-field">${cover('aerfield','沿岸風場')}
          ${feature('AERFIELD   /   ENERGY SCENARIOS','風，換算成一年的電。','用機組數與容量因數，和同一座風場的基準比較。')}</figure>
        <div class="power-grid"><div class="stack">${seg(s,'site',farms.map(v=>v[0]),'選擇風場')}
          ${range(s,'units','機組數 · 每台 '+farms[s.site][1]+' MW',2,18,' 台')}${range(s,'factor','容量因數',20,55,'%')}
          <small>以一年 8,760 小時計算。使用模擬資料，未計入電網限制與損失。</small></div>
        <section class="stack">${live(wind(s))}${next('比對發電量')}</section></div>`
    },
    issue:s=>mw(s)>farms[s.site][2]?['裝置容量高於本案併網上限。','改為 12 台',{units:12},'units']:null,
    proof:wind,summary:s=>[['風場',farms[s.site][0]],['機組',s.units+' 台'],['容量因數',s.factor+'%'],['年發電量',year(mw(s),s.factor)+' GWh'],['比較期間',s.period+' 年'],['期間合計',round(year(mw(s),s.factor)*s.period,2)+' GWh']],
    review:s=>seg(s,'period',[[1,'1 年'],[3,'3 年'],[5,'5 年']],'比較期間')+'<p>期間合計為各年採相同參數的情境推算，未考慮逐年衰減。</p>'
  }

  const pods=[['Solo',108,110,1,88000],['Duo',192,135,2,138000],['Team',238,182,4,198000]]
  function plan(s){
    const [,a,b]=pods[s.type],w=s.turn?b:a,d=s.turn?a:b
    return {w,d,margin:s.width-s.n*w,aisle:s.depth-d}
  }
  const floor=s=>{
    const {w,d,margin,aisle}=plan(s)
    const scale=550/s.width
    const y=s.depth*scale
    return svg(650,y+90,'辦公艙平面圖，入口右側保留 90 cm，前方走道 '+aisle+' cm',
      `<rect x="50" y="28" width="550" height="${y}" fill="var(--soft)" stroke="var(--ink)" stroke-width="3"/>
      <rect x="${600-90*scale}" y="28" width="${90*scale}" height="${y}" fill="var(--tint)"/>
      ${Array.from({length:s.n},(_,i)=>{
        const x=50+i*w*scale,a=Math.min(w*scale,600-x)
        if(a<5)return ''
        return `<rect x="${x+2}" y="31" width="${a-4}" height="${Math.min(y,d*scale)-4}" fill="var(--panel)" stroke="${x+w*scale>600-90*scale?'var(--bad)':'var(--accent)'}" stroke-width="3"/>
          <text x="${x+a/2}" y="${28+Math.min(y,d*scale)/2}" text-anchor="middle">${pods[s.type][0]} ${i+1}</text>`
      }).join('')}
      <text x="325" y="${y+61}" text-anchor="middle">${s.width} × ${s.depth} cm</text>
      <text x="${600-45*scale}" y="${y+8}" text-anchor="middle">入口</text>
      <text x="260" y="${y+6}" style="fill:${aisle<90?'var(--bad)':'var(--muted)'}">前方 ${aisle} cm</text>`) +
      line([['右側留白',margin+' cm'],['前方走道',aisle+' cm']])
  }
  registry.hushform={
    custom:true,icon:'grid',kicker:'HUSHFORM　/　SPACE',steps:['空間安排','型號核對','配置紀錄'],cta:'核對配置',commit:'保存配置',
    initial:{type:1,n:2,turn:0,width:600,depth:300,finish:0},
    draw(s){
      const [name,w,d,seats]=pods[s.type]
      return `<div class="pod-layout">
        <section class="stack">${feature('HUSHFORM　 /　 SPACE PLANNER','讓安靜有個位置。')}
        ${seg(s,'type',pods.map(v=>v[0]),'選擇型號')}
        <div class="pod-detail">${photo('hushform',s.type,name)}<div><h2>${name}　·　${seats} 人</h2><small>${w} × ${d} cm</small></div></div>
        <div class="two keep">${num(s,'width','空間寬',360,960,'cm')+num(s,'depth','空間深',210,440,'cm')}</div>
        ${range(s,'n','並排數量',1,4,' 座')+seg(s,'turn',['正向','旋轉 90°'],'朝向')}</section>
        <aside class="stack"><h2>俯視配置</h2>${live(floor(s))}
          <p>示範空間的右側入口與前方走道各留 90 cm。此圖僅供初步比較。</p>${next('核對配置')}</aside></div>`
    },
    issue(s){
      const ok=v=>plan(v).margin>=90 && plan(v).aisle>=90
      if(ok(s))return
      const turned={...s,turn:1-s.turn}
      if(ok(turned))return ['入口或走道剩餘空間不足。','轉向 90°',{turn:turned.turn},'turn']
      const n=Math.floor((s.width-90)/plan(s).w)
      if(n>=1&&plan(s).aisle>=90)return ['並排數量會擋住入口。','減為 '+n+' 座',{n},'n']
      return ['空間放不下這個型號。','改為一座 Solo',{type:0,n:1,turn:0},'type']
    },
    proof:floor,
    summary:s=>[['型號',pods[s.type][0]+' × '+s.n],['可用座席',pods[s.type][3]*s.n+' 人'],['空間',s.width+' × '+s.depth+' cm'],['朝向',s.turn?'旋轉 90°':'正向'],['面板',s.finish?'燕麥':'紅陶'],['小計',money(pods[s.type][4]*s.n)]],
    review:s=>seg(s,'finish',['紅陶','燕麥'],'選擇面板')+'<p>小計使用型錄單價，未計施工、運費或客製調整。</p>'
  }

  const freight=[['20 呎標準櫃',28,18000],['40 呎高櫃',63,24000]]
  const goods=[['箱裝器皿',.45,110],['金屬零件',.32,365],['紙品托盤',1.45,120]]
  const limit=s=>Math.floor(Math.min(freight[s.box][1]/goods[s.item][1],freight[s.box][2]/goods[s.item][2]))
  const distribution=s=>Array.from({length:s.containers},(_,i)=>Math.floor(s.qty/s.containers)+(i<s.qty%s.containers?1:0))
  const packing=s=>`<div class="stack">
    ${distribution(s).map((count,i)=>{
      const ratio=count/limit(s)
      return `<div class="cargo"><div class="row"><b>CONT. ${pad(i+1)}　/　${count} 件</b>${pill(ratio>1?'超載':round(ratio*100)+'%',ratio>1?'bad':'ok')}</div>
        <div class="container-unit"><span style="width:${clamp(ratio*100,0,100)}%"></span></div>
        <div class="row"><span>${round(count*goods[s.item][1],2)} m³</span><span>${count*goods[s.item][2]} kg</span></div></div>`
    }).join('')}</div>`
  registry.portlane={
    custom:true,icon:'layers',kicker:'PORTLANE　 /　 BOOKING',steps:['配載計畫','櫃單核對','裝櫃紀錄'],cta:'檢查配載',commit:'保存櫃單',
    initial:{box:0,item:0,qty:52,containers:1,port:0},
    draw(s){
      const [,vol,kg]=freight[s.box]
      return `<header class="freight-brand">${feature('PORTLANE　/　KAOHSIUNG → YOKOHAMA','這一批，需要幾個櫃？','先比較體積和重量限制，再確認各櫃件數。')}${cover('portlane','貨櫃碼頭')}</header>`+
        split(panel('預估裝載',live(packing(s))+line([['每櫃可用容積',vol+' m³'],['載重上限',kg+' kg'],['單櫃件數上限',limit(s)+' 件']]),pill('截關 12/18 · 15:00')),
          panel('貨物資料',select(s,'box','櫃型',freight.map(v=>v[0]))+select(s,'item','貨種',goods.map(([label,volume,mass])=>label+' · '+volume+' m³ / '+mass+' kg'))+
            num(s,'qty','貨物件數',1,120,'件')+range(s,'containers','分配櫃數',1,7,' 櫃')+
            '<small>本案按可用容積與載重試算，不含實際堆疊或船期預訂。</small>'+next('檢查配載')))
    },
    issue(s){
      if(s.containers>s.qty||Math.max(...distribution(s))>limit(s)){
        const containers=Math.ceil(s.qty/limit(s))
        return ['櫃數不符需求，單櫃上限 '+limit(s)+' 件。','改用 '+containers+' 櫃',{containers},'containers']
      }
    },
    proof:packing,
    summary:s=>[['櫃型',freight[s.box][0]],['貨種',goods[s.item][0]],['分櫃件數',distribution(s).join(' + ')],['總件數',s.qty+' 件'],['裝貨港',s.port?'基隆':'高雄'],['卸貨港','橫濱']],
    review:s=>seg(s,'port',['高雄','基隆'],'裝貨港')+'<p>截關前請核對箱型與每櫃明細。這份練習表不會建立實際託運單。</p>',
    export:s=>({loads:distribution(s).map(n=>({pieces:n,m3:round(n*goods[s.item][1],2),kg:n*goods[s.item][2]}))})
  }

  const subjects=[
    ['早市商行','下班後的十分鐘，他們在找什麼？','把買菜的人走過的三條路疊在一起，哪些貨架值得靠近一點？',['回看購買路徑','整理訪談問題','擬定觀察清單']],
    ['北巷織造','樣衣多走的那段路，可以省下來嗎？','一件樣衣經過三張桌子，下一位接手的人需要哪些資訊？',['排列交接流程','試寫修改卡','討論試行方式']],
    ['木下旅店','旅客進門時，想先聽什麼？','把早餐和退房時間放回說明前段，再試演一次。',['挑選接待情境','試演兩種說明','安排現場試作']]
  ]
  const agenda=s=>{
    let time=840
    return subjects[s.subject][3].map((title,i)=>{
      const from=time
      time+=s['time'+i]
      return [clock(from)+' — '+clock(time),title]
    })
  }
  const meeting=s=>s.time0+s.time1+s.time2
  registry.margin={
    custom:true,icon:'file',kicker:'MARGIN　/　WORKSHOP',steps:['討論設計','議程核對','工作坊紀錄'],cta:'核對議程',commit:'整理提案',
    initial:{subject:0,time0:15,time1:30,time2:15,budget:60,facilitator:0},
    draw(s){
      const [name,title,sub,topics]=subjects[s.subject]
      return `<div class="journal"><section class="stack">
        <div class="row"><small>餘白策略　·　實作誌</small><span class="mono">NO. 0${s.subject+1}</span></div>
        ${photo('margin',s.subject,name)}
        ${feature('FIELD NOTES　/　'+name,title,sub)}
        ${seg(s,'subject',subjects.map(v=>v[0]),'專題')}</section>
        <aside class="stack"><div class="row"><h2>排一場工作坊</h2><small>下午 2 點開始</small></div>
        ${seg(s,'budget',[[45,'45 分'],[60,'60 分'],[90,'90 分']],'總時間')}
        ${topics.map((name,i)=>range(s,'time'+i,pad(i+1)+'　'+name,10,40,' 分',5)).join('')}
        ${live(meter(meeting(s)/s.budget*100,meeting(s)>s.budget?'bad':'ok')+line(agenda(s)),'stack tight')}
        ${next('核對議程')}</aside></div>`
    },
    issue(s){
      if(meeting(s)>s.budget)return ['議程長度超過場次時間。','依序縮短最長輪次',v=>{
        while(meeting(v)>v.budget){
          const k=[0,1,2].sort((a,b)=>v['time'+b]-v['time'+a])[0]
          v['time'+k]-=5
        }
      },'time0']
    },
    summary:s=>[['專題',subjects[s.subject][0]],['討論長度',meeting(s)+' 分鐘'],['預留時間',(s.budget-meeting(s))+' 分鐘'],['帶領者',s.facilitator?'專案團隊':'顧問']],
    proof:s=>line(agenda(s)),review:s=>seg(s,'facilitator',['顧問','專案團隊'],'帶領者')+'<p>議程時間已扣除尚未安排的空檔。下載包含三輪討論的順序和時段。</p>',
    export:s=>({agenda:agenda(s)})
  }
})()
