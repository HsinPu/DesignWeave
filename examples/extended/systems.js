(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,range,area,pill,facts,meter,line,live,
    pad,table,svg,panel,split,sum,round,clamp,esc}=studio
  const trend=(values,w=160,h=34,limit=100)=>{
    const points=values.map((value,index)=>[round(index*w/(values.length-1)),round(h-value*h/limit)])
    return points.map(pair=>pair.join(',')).join(' ')
  }
  const spark=values=>svg(160,38,'最近 12 筆 '+values.join('、'),
    `<polyline points="${trend(values,160,38)}" stroke="currentColor" fill="none" stroke-width="3" stroke-linejoin="round"/>`,'spark')
  const nodes=[
    // Server, region, role, recent CPU samples, memory, network round trip.
    ['jobs-khh-02','高雄','排程',[42,56,52,47,64,71,59,82,74,88,91,93],54,36],
    ['db-tpe-01','台北','資料庫',[53,50,62,58,55,71,72,68,62,67,69,74],91,21],
    ['nas-khh-01','高雄','儲存',[19,25,23,33,19,18,39,30,35,24,23,null],null,null],
    ['api-tpe-01','台北','API',[22,24,40,39,41,41,28,33,31,42,37,34],64,12],
    ['ml-tyo-01','東京','運算',[26,43,71,41,37,29,72,77,68,53,42,59],67,43],
    ['web-khh-01','高雄','網站',[33,20,30,24,22,36,31,18,21,31,20,23],41,16],
    ['cdn-tyo-01','東京','快取',[25,18,22,24,32,28,17,19,16,26,21,19],35,52],
    ['cache-tpe-03','台北','快取',[32,26,25,19,17,32,39,20,23,28,33,26],72,18],
    ['api-tyo-02','東京','API',[18,29,31,37,29,35,23,36,32,28,39,40],42,47]
  ]
  // The eleven preceding samples stay fixed when the missing reading arrives.
  const storageHistory=[59,56,55,59,55,59,61,59,60,55,56]
  function sample(s,i=s.node){
    const [host,region,role,series,ram,latency]=nodes[i]
    const current=s.fleet?.readings[host]
    if(current){
      const status=current.state===2?1:0
      return {host,region,role,cpu:current.cpu,mem:current.memory.at(-1),ms:latency,memory:current.memory,
        status,label:status?'警告':'正常',tone:status?'warn':'ok',reason:current.reason}
    }
    const recovered=ram===null && s.fresh
    const cpu=[...series]
    if(recovered)cpu[11]=38
    const mem=recovered?58:ram,ms=recovered?31:latency
    const status=ms===null?2:mem>=(s.fleet?.limits[1]??85)||cpu.at(-1)>=(s.fleet?.limits[0]??85)?1:0
    const memory=ram===null?[...storageHistory,mem]:
      [1,-2,-3,1,-3,1,3,1,2,-3,-2,0].map(delta=>clamp(mem+delta,0,100))
    return {host,region,role,cpu,mem,ms,memory,status,label:['正常','警告','缺少讀值'][status],tone:['ok','warn','bad'][status]}
  }
  function chart(s){
    const item=sample(s)
    const series=s.scale?item.memory:item.cpu
    const limit=s.fleet?.limits[s.scale]??85
    const valid=series.filter(v=>v!==null)
    const x=idx=>round(39+idx*55)
    const y=v=>round(207-v*1.88)
    const points=valid.map((v,i)=>x(i)+','+y(v)).join(' ')
    return svg(666,239,item.host+' '+(s.scale?'記憶體':'CPU')+' 百分比 '+series.map(v=>v??'缺樣').join('、'),
      `<defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".32"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".02"/></linearGradient></defs>
      ${[0,25,50,75,100].map(v=>`<path d="M39 ${y(v)}H644" stroke="var(--line)"/><text x="30" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}
      <line x1="39" x2="644" y1="${y(limit)}" y2="${y(limit)}" stroke="var(--warn)" stroke-dasharray="5 6"/>
      <polygon points="39,207 ${points} ${x(valid.length-1)},207" fill="url(#fill)"/>
      <polyline points="${points}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>
      ${series.map((v,i)=>v===null?`<text x="${x(i)}" y="120" text-anchor="middle" style="fill:var(--bad)">—</text>`:
        `<circle cx="${x(i)}" cy="${y(v)}" r="${i===11?6:3}" fill="${v>=limit?'var(--warn)':'var(--accent)'}"/>`).join('')}
      ${[0,3,6,9,11].map(i=>`<text x="${x(i)}" y="232" text-anchor="middle">${s.fleet.ticks[[0,3,6,9,11].indexOf(i)]}</text>`).join('')}`,'ops-chart')
  }
  const responders=['南區值班組','資料庫小組','基礎設施組']
  registry.beacon={
    sample,nodes,
    icon:'pulse',dark:true,kicker:'NORTH LAB  /  OPERATIONS',
    steps:['主機比較','交班內容','交班紀錄'],cta:'整理交班單',commit:'確認交班',
    initial:{node:0,filter:0,scale:0,fresh:false,team:0,note:'請比對下一個觀測時段，確認負載是否回落。'},
    enter(s,from){
      const snapshot=beaconSnapshot()
      if(s.fleet?.time!==snapshot.time)s.fresh=false
      s.fleet=snapshot
      if(from==='#node'){
        const host=document.getElementById('host').selectedOptions[0]?.textContent
        const i=nodes.findIndex(row=>row[0]===host)
        if(i>=0){s.node=i;s.filter=0}
      }
    },
    draw(s){
      const h=sample(s),all=nodes.map((_,i)=>sample(s,i))
      const hosts=all.map((v,i)=>s.filter && s.filter!==v.status?'':choice('node',i,s.node,
        `<span><b>${v.host}</b><small>${v.region} · ${v.role}</small></span>${v.ms!==null?spark(v.cpu):'<span class="no-sample">—</span>'}
          <span class="${v.tone}">${v.ms===null?'缺樣':v.cpu.at(-1)+'%'}</span>`,'host')).join('')
      const counts=[0,1,2].map(t=>all.filter(v=>v.status===t).length)
      return `<div class="fleet">
        ${panel('監控範圍',`<div class="fleet-counts">${facts(['主機總數',all.length],['正常',counts[0],'','ok'],['資源警告',counts[1],'','warn'],['缺少樣本',counts[2],'','bad'])}</div>`,pill('3 個機房'))}
        ${panel('異常清單',seg(s,'filter',['全部','警告','缺樣'],'狀態篩選')+
          `<div class="host-list scroll">${hosts || '<p>目前沒有缺樣，切回全部主機查看最新讀值。</p>'}</div>`,
          '<small>近一小時 · CPU</small>','host-panel')}
        ${panel(h.host,`<div class="row"><span class="sub">${h.region}機房　/　${h.role}</span>
          ${seg(s,'scale',['CPU','記憶體'],'圖表指標')}</div>
          ${facts(['處理器',h.ms===null?'—':h.cpu.at(-1)+'%','目前負載'],['記憶體',h.ms===null?'—':h.mem+'%','使用率'],['往返延遲',h.ms===null?'—':h.ms+' ms','區域探測'])}
          ${chart(s)}
          <div class="row"><small>每 5 分鐘取樣 · 警告線 ${s.fleet.limits[s.scale]}%</small>${h.ms===null?action('sample','重新取樣'):pill((s.fresh&&h.host==='nas-khh-01'?'復測於 ':'更新於 ')+s.fleet.time)}</div>`,pill(h.label,h.tone),'host-detail')}
        ${panel('值班時間軸',`<div class="timeline">
          ${[s.fresh&&[s.fleet.time,'nas-khh-01 本次復測取得讀值'],['17:10','jobs-khh-02 持續高負載'],['17:05','db-tpe-01 記憶體達 88%'],['17:00','接手晚班 · 3 個機房']].filter(Boolean).map(([at,what])=>`<div><time>${at}</time>${what}</div>`).join('')}</div>`,icon('clock'))}
      </div>`
    },
    change(s,key){
      if(key==='filter' && s.filter){
        const found=nodes.findIndex((_,i)=>sample(s,i).status===s.filter)
        if(found!==-1)s.node=found
      }
    },
    click(s,cmd){if(cmd==='sample'){s.fresh=true;s.filter=0;return '儲存主機恢復取樣'}},
    issue:s=>sample(s).ms===null?['儲存主機缺少最後一筆讀值，不能以 0% 交班。','重新取樣',{fresh:true,filter:0},'node']:null,
    summary(s){
      const h=sample(s)
      return [['主機',h.host],['機房',h.region],['觀測時間',s.fleet.time],['觀測狀態',h.label],['CPU / 記憶體',h.cpu.at(-1)+'% / '+h.mem+'%'],
        ['往返延遲',h.ms+' ms'],['交給',responders[s.team]],['交班說明',s.note]]
    },
    proof:chart,checkTitle:'接手班組',
    review:s=>select(s,'team','指定班組',responders)+area(s,'note','交班說明')+
      '<p class="hint">交班只記錄接手資訊。資源警告會保留到指標恢復後。</p>',
    reviewIssue:s=>!s.note.trim()?['補上下一班要檢查的指標。','填入交班說明',null,'note']:null,
    export:s=>({sample:sample(s),observed:s.fleet.time})
  }

  const pool=[['app-01',52,35],['app-02',43,57],['db-01',76,74],['db-02',58,25],['edge-01',38,22],['lab-03',null,null],['store-01',54,17],['web-02',31,39]]
  const gb=idx=>round(pool[idx][1]*.64,2)
  const projection=s=>pool[s.to][1]===null?null:round(pool[s.to][1]+s.amount/64*100)
  const capacity=s=>{
    const projected=projection(s),a=gb(s.from),b=gb(s.to)
    return `<div class="stack">${[[s.from,a,a-s.amount],[s.to,b,b+s.amount]].map(([idx,start,end],n)=>
      `<div class="stack tight"><div class="row"><b>${pool[idx][0]}</b><small>${n?'目的地':'來源'} · 64 GB</small></div>
      <div class="capacity">${pool[idx][1]!==null?`<i style="width:${clamp(Math.min(start,end)/64*100,0,100)}%"></i><i class="delta" style="width:${s.amount/64*100}%"></i>`:''}</div>
      <div class="row"><small>目前 ${pool[idx][1]??'—'}%</small><strong>預估 ${n?projected===null?'—':projected+'%':round(end/64*100)+'%'}</strong></div></div>`
    ).join('')}</div>`
  }
  const times=['當班離峰 23:00','次日清晨 04:00','下一次維護窗口']
  registry.hostline={
    pool,gb,
    icon:'server',kicker:'HOSTLINE   /   CAPACITY LAB',steps:['試算表','移轉計畫','計畫紀錄'],
    cta:'核對容量',initial:{from:2,to:0,amount:12,at:0},commit:'保存計畫',
    draw(s){
      const next=projection(s)
      return split(panel('主機集區',table(['主機','CPU','記憶體','來源','目的地'],pool.map(([name,mem,cpu],i)=>[
        name,mem===null?'—':cpu+'%',mem===null?'未回報':`<div class="mem-bar">${meter(mem)}${mem}%</div>`,
        choice('from',i,s.from,'來源','',`aria-label="${name} 作為來源" ${mem===null?'disabled':''}`),
        choice('to',i,s.to,'目的地','',`aria-label="${name} 作為目的地"`)]),'八台主機的目前讀值'),
        pill('每台 64 GB'))+panel('容量原則','<p>記憶體至少保留 15% 餘裕。藍色實心為保留用量，斜紋表示本次移轉，直線為 85% 上限。</p>'),
        panel('移轉模擬',range(s,'amount','工作負載',1,40,' GB')+live(capacity(s)+
          `<hr>${facts(['目的地餘量',next===null?'—':round(64-gb(s.to)-s.amount)+' GB','扣除移轉量'],['預估使用率',next===null?'—':next+'%','上限 85%',next>85?'bad':'ok'])}`,'stack'),icon('layers')))
    },
    issue(s){
      if(s.from===s.to)return ['來源和目的地相同。','選用另一台',{to:s.from===7?4:7},'to']
      if(projection(s)===null)return ['目的地主機未回報用量。','改選在線主機',{to:s.from===7?4:7},'to']
      if(s.amount>gb(s.from))return ['移轉量大於來源主機已用量。','以來源用量為限',{amount:Math.floor(gb(s.from))},'amount']
      if(gb(s.to)+s.amount>54.4)return ['預估使用率會超過 85%。','降到可用餘量',{amount:Math.floor(54.4-gb(s.to))},'amount']
    },
    summary:s=>[['主機',pool[s.from][0]+' → '+pool[s.to][0]],['移轉量',s.amount+' GB'],['移轉後來源',round((gb(s.from)-s.amount)/.64)+'%'],['移轉後目的地',projection(s)+'%'],['排定時間',times[s.at]]],
    proof:capacity,review:s=>select(s,'at','執行時段',times)+'<p class="hint">試算以相同規格的記憶體池為準。未包含網路和儲存資源。</p>'
  }

  const units=[[1,2,'A03-S1',276],[5,6,'A03-S2',301],[10,10,'SW-03',92],[14,15,'A03-S3',290]]
  const equipment=[['邊緣計算節點',1,180],['雙路應用主機',2,340],['儲存陣列',3,450],['運算加速機',4,650]]
  const occupied=u=>units.find(([lo,hi])=>lo<=u && hi>=u)
  const load=s=>sum(units.map(v=>v[3]))+equipment[s.model][2]
  const free=(s,u)=>u+equipment[s.model][1]<=17 && !Array.from({length:equipment[s.model][1]},(_,i)=>occupied(u+i)).some(Boolean)
  const rack=s=>`<div class="cabinet">${Array.from({length:16},(_,i)=>{
    const u=16-i,device=occupied(u),chosen=u>=s.start && u<s.start+equipment[s.model][1]
    return choice('start',u,s.start,`<span>${pad(u)}U</span><b>${chosen?device?'重疊 · '+device[2]:equipment[s.model][0]:device?.[2] || '可用'}</b><span>${device?'● ▪ ▪':chosen?'定位':'＋'}</span>`,
      (chosen?device?'clash':'proposed':device?'used':'available'))
  }).join('')}</div>`
  const techs=['維運一組','協力機房組']
  registry.rackbay={
    equipment,units,load,free,
    icon:'server',kicker:'RACK   /   A03     •     16U',steps:['機位配置','施工工單','上架紀錄'],
    cta:'核對機位',commit:'建立工單',initial:{model:1,start:7,tech:0},
    draw(s){
      const e=equipment[s.model]
      return `<div class="rack-planner">${panel('A03 · 正面立面',rack(s),pill('由下往上'))}
        <div class="stack">${panel('準備安裝',equipment.map(([name,h,w],i)=>
          choice('model',i,s.model,`${icon('server',26)}<b>${name}</b><span>${h}U　${w} W</span>`,'equipment')).join(''))}
          ${panel('配位校驗',facts(['起始',s.start+'U'],['結束',s.start+e[1]-1+'U'],['總負載',load(s)+' W'])+
            meter(load(s)/15,load(s)>1500?'bad':'ok')+line([['機櫃功率上限','1,500 W'],['可用電力',1500-load(s)+' W'],['連續空間',free(s,s.start)?'符合要求':'有重疊或超出邊界']])+
            action('locate','尋找連續機位 '+icon('next')),pill(free(s,s.start)&&load(s)<=1500?'可安裝':'需調整',free(s,s.start)&&load(s)<=1500?'ok':'bad'))}
        </div></div>`
    },
    click(s,cmd){
      if(cmd==='locate'){
        const next=Array.from({length:16},(_,i)=>(s.start+i)%16+1).find(u=>free(s,u))
        if(next)s.start=next
        return next?'已移到 '+next+'U':'這款設備沒有連續空間，請更換型號。'
      }
    },
    issue(s){
      if(load(s)>1500)return ['總耗電超過 1,500 W。','改為雙路主機',{model:1},'model']
      if(!free(s,s.start)){
        const start=Array.from({length:16},(_,i)=>i+1).find(u=>free(s,u))
        return ['選取的高度與設備重疊或超出 16U。','移到 '+start+'U',{start},'start']
      }
    },
    summary:s=>[['機櫃與機位','A03 · '+s.start+'–'+(s.start+equipment[s.model][1]-1)+'U'],['型號',equipment[s.model][0]],['新增負載',equipment[s.model][2]+' W'],['總用電',load(s)+' W'],['負責人',techs[s.tech]]],
    review:s=>select(s,'tech','指派班組',techs)+'<p>現場核對機櫃編號、設備電源與相鄰空格後，才進行實際安裝。</p>',
    proof:s=>`<div class="u-proof">${Array.from({length:16},(_,i)=>`<span class="${occupied(i+1)?'used':i+1>=s.start && i<s.start+equipment[s.model][1]?'proposed':''}">${i+1}</span>`).join('')}</div>`
  }

  const cities=[['台北','TPE',286,147],['東京','TYO',478,78],['首爾','SEL',302,43],['香港','HKG',109,151],['新加坡','SIN',101,288]]
  const links=[[0,4,138,0],[0,3,39,850],[3,4,43,660],[0,1,43,900],[1,4,78,480],[0,2,52,520],[2,3,58,740]]
  const paths=[[0],[1,2],[3,4],[5,6,2]]
  const routeName=i=>['直連','經香港','經東京','經首爾、香港'][i]
  const hops=s=>paths[s.route].map(idx=>links[idx])
  const rtt=s=>sum(hops(s).map(v=>v[2]))
  const bandwidth=s=>Math.min(...hops(s).map(v=>v[3]))
  const topology=s=>svg(566,348,'區域網路，台北至新加坡'+routeName(s.route),
    `<defs><pattern id="dots" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1.2" fill="var(--control)" opacity=".32"/></pattern></defs>
    <rect width="566" height="348" fill="url(#dots)"/>
    ${links.map(([a,b,delay,cap],idx)=>{
      const [,,x1,y1]=cities[a],[,,x2,y2]=cities[b]
      const selected=paths[s.route].includes(idx)
      return `<path d="M${x1} ${y1} L${x2} ${y2}" fill="none" stroke="${!cap?'var(--bad)':selected?'var(--accent)':'var(--control)'}"
         stroke-width="${selected?5:1.8}" stroke-dasharray="${!cap?'7 6':'none'}"/>
         <text x="${(x1+x2)/2}" y="${(y1+y2)/2-8}" text-anchor="middle" style="font-weight:700;paint-order:stroke;stroke:var(--panel);stroke-width:5px">${cap?delay+' ms':'中斷'}</text>`
    }).join('')}
    ${cities.map(([name,code,x,y],i)=>`<g transform="translate(${x} ${y})"><circle r="12" fill="var(--panel)" stroke="var(--accent)" stroke-width="4"/><circle r="4" fill="var(--accent)"/><text y="${i===2?-20:34}" text-anchor="middle" style="font-size:17px;font-weight:650;paint-order:stroke;stroke:var(--panel);stroke-width:5px">${name} · ${code}</text></g>`).join('')}`)
  registry.meshview={
    hops,routeName,cities,paths,links,
    icon:'layers',kicker:'MESHVIEW  /  APAC CORE',steps:['連線地圖','繞路確認','路由紀錄'],cta:'檢查路由',
    initial:{route:1,demand:420,minutes:1},commit:'儲存演練',
    draw(s){
      return split(panel('台北 → 新加坡',topology(s)+
          `<div class="row"><small>實線為可用線路，粗線為本次選取</small>${pill('直連中斷','bad')}</div>`,pill('5 個區域'))+
          panel('逐段量測',table(['起點','終點','往返','可用頻寬'],hops(s).map(([a,b,delay,cap])=>[
            cities[a][0],cities[b][0],cap?delay+' ms':'—',cap?cap+' Mbps':'中斷']),'路段測量')),
        panel('備援路徑',paths.map((_,i)=>choice('route',i,s.route,`<b>${routeName(i)}</b>${i===0?'中斷':rtt({route:i})+' ms'}`,'route')).join('')+
          range(s,'demand','所需頻寬',100,800,' Mbps',20)+live(facts(['路徑延遲',s.route?rtt(s)+' ms':'—'],['最窄頻寬',bandwidth(s)+' Mbps','',s.demand>bandwidth(s)?'bad':'ok'])+meter(s.demand/Math.max(1,bandwidth(s))*100,s.demand>bandwidth(s)?'bad':'ok'),'stack')))
    },
    issue(s){
      if(!s.route)return ['直連目前中斷，請從可用路徑繞行。','改經香港',{route:1},'route']
      if(s.demand>bandwidth(s))return ['需求超過最窄路段的可用頻寬。','降低至 '+bandwidth(s)+' Mbps',{demand:bandwidth(s)},'demand']
    },
    proof:topology,
    summary:s=>[['選擇路徑','台北 → '+routeName(s.route)+' → 新加坡'],['路徑延遲',rtt(s)+' ms'],['最窄頻寬',bandwidth(s)+' Mbps'],['需求',s.demand+' Mbps'],['保留時間',[5,15,30][s.minutes]+' 分鐘']],
    review:s=>seg(s,'minutes',['5 分鐘','15 分鐘','30 分鐘'],'保留時間')+'<p>時間到後重新量測原路徑。中斷時維持備援，避免切回故障路段。</p>',
    export:s=>({segments:hops(s).map(([a,b,ms,mbps])=>({from:cities[a][1],to:cities[b][1],ms,mbps}))})
  }

  const cards=[['a01',94,21,78,3],['a02',71,18,64,1],['a03',46,12,55,0],['a04',92,20,76,2],
    ['b01',32,8,48,0],['b02',85,16,72,1],['b03',null,null,null,0],['b04',61,15,59,0]]
  const models=[['Atlas · 7B',5.5,1.25],['Sage · 3B',3,.75],['Ember · 12B',9.5,1.5]]
  const required=s=>models[s.model][1]+models[s.model][2]*s.batch
  const available=s=>cards[s.gpu][2]===null?null:24-cards[s.gpu][2]
  const workload=s=>`<div class="stack tight">
      ${facts(['模型與批次',required(s)+' GB'],['可用顯存',available(s)===null?'—':available(s)+' GB','',available(s)<required(s)?'warn':'ok'])}
      <div class="vram">${Array.from({length:24},(_,i)=>`<i class="${available(s)===null?'dead':i<cards[s.gpu][2]?'busy':i<cards[s.gpu][2]+required(s)?'request':''}"></i>`).join('')}</div>
      <small>每格 1 GB · 實心已用，斜線為本次需求（向上取整）</small>
      <div class="terminal">£ ${models[s.model][0].split(' ')[0].toLowerCase()} --batch ${s.batch} --node gpu-${cards[s.gpu][0]}<br>
      &gt; ${available(s)===null?'OFFLINE':available(s)<required(s)?'SHORT BY '+(required(s)-available(s))+' GB':'FIT  /  '+(available(s)-required(s))+' GB FREE'}</div></div>`
  registry.greenbar={
    cards,models,required,available,
    icon:'server',dark:true,kicker:'GB::LOCAL  /  CUDA POOL    [ 08 ]',steps:['工作配置','派工檢查','佇列紀錄'],
    cta:'檢查資源',commit:'加入示範佇列',initial:{gpu:4,model:0,batch:4,priority:0},
    draw(s){
      const wall=`<div class="gpu-wall">${cards.map(([id,load,used,temp,jobs],i)=>choice('gpu',i,s.gpu,
        `<span class="row"><b>gpu-${id}</b><small>${load===null?'離線':temp+'°C'}</small></span>
        ${meter(used/24*100,used>=20?'warn':'ok')}
        <span class="row"><span>${used===null?'—':used+' / 24 GB'}</span><small>${jobs} 等待</small></span>
        <span class="row"><small>GPU</small><b>${load===null?'—':load+'%'}</b></span>`,'gpu')).join('')}</div>`
      return split(panel('叢集節點',wall,pill('7 / 8 在線','ok'))+
          panel('工作日誌','<div class="terminal">15:07:40　<span class="warn">OFFLINE</span>　gpu-b03 未回報<br>15:06:25　LOAD　gpu-a01 使用率 94%<br>15:04:08　QUEUE　gpu-a04 等待 2 項</div>'),
        panel('新工作',select(s,'model','模型',models.map(v=>v[0]))+range(s,'batch','批次大小',1,10,' 筆')+
          live(workload(s)),icon('pulse')))
    },
    issue(s){
      if(available(s)===null)return ['gpu-b03 未回報，不能派工。','改用 gpu-b01',{gpu:4},'gpu']
      if(required(s)>available(s)){
        const fit=Math.floor((available(s)-models[s.model][1])/models[s.model][2])
        if(fit>0)return ['本批工作超出顯存。','降到 '+fit+' 筆',{batch:fit},'batch']
        return ['節點放不下目前的模型。','切換到 gpu-b01 並縮小批次',{gpu:4,batch:Math.min(s.batch,4)},'gpu']
      }
    },
    proof:workload,
    summary:s=>[['目標節點','gpu-'+cards[s.gpu][0]],['模型',models[s.model][0]],['批次大小',s.batch],['預估需求',required(s)+' GB'],['前方工作',cards[s.gpu][4]+' 項'],['優先級',['一般','背景'][s.priority]]],
    review:s=>seg(s,'priority',['一般','背景'],'工作優先級')+'<p>按照範例資源表估算。此處不會啟動模型或變更機器。</p>'
  }
})()
