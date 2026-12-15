// Executed in Chromium. This independent audit measures the rendered DOM after
// quantization. Unknown backgrounds are returned as manual, never counted as passes.
export function auditBatch({entries,state,protect,tier,inject,profile,target}){
  const root=document.documentElement, api=window.dwPreview, key=root.dataset.dwSite
  const elements=s=>[...document.querySelectorAll(s)]
  const visible=e=>!!(e.getClientRects().length&&getComputedStyle(e).visibility==='visible')
  const rgb=s=>s.match(/[\d.]+/g)?.map(Number)
  const css=x=>'rgb('+x.slice(1).match(/../g).map(y=>parseInt(y,16)).join(', ')+')'
  const lum=channels=>channels.slice(0,3).reduce((sum,byte,i)=>{
    const x=byte/255
    return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4))
  },0)
  function contrast(fg,bg){
    const a=lum(fg),b=lum(bg)
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
  }
  function blend(front,back){
    const alpha=front[3]??1
    return front.slice(0,3).map((c,i)=>c*alpha+back[i]*(1-alpha))
  }
  function background(el){
    const layers=[]
    for(let e=el;e;e=e.parentElement){
      const style=getComputedStyle(e)
      if(style.opacity!=='1'||style.mixBlendMode!=='normal'||style.filter!=='none'||
        style.maskImage!=='none'||style.backgroundImage!=='none')return null
      const channels=rgb(style.backgroundColor)
      if(!channels||!style.backgroundColor.startsWith('rgb'))return null
      if(channels.length===3||channels[3]===1)return layers.reverse().reduce((bg,v)=>blend(v,bg),channels)
      if(channels[3]>0)layers.push(channels)
    }
    return null
  }
  const selector=e=>e.id?'#'+e.id:e.tagName.toLowerCase()+[...e.classList].map(c=>'.'+c).join('')
  const controls=elements('input,select,textarea,video,audio,[aria-pressed],[aria-checked],dialog')
  const media=elements('img,picture,video,svg polyline,svg polygon,canvas,.plate')
  const snapshot=()=>JSON.stringify([location.href,scrollX,scrollY,document.body.textContent,
    controls.filter(e=>!(key==='filters'&&e.id==='theme')).map(e=>[e.value,e.checked,e.disabled,e.open,e.getAttribute('aria-pressed'),e.getAttribute('aria-checked'),e.currentTime]),
    media.map(e=>[e.getAttribute('src'),e.getAttribute('points'),getComputedStyle(e).filter,getComputedStyle(e,'::before').backgroundImage]),
    elements('[data-page]').map(e=>[e.hidden,e.scrollTop])])
  const protectedStyle=()=>JSON.stringify(protect.flatMap(sel=>elements(sel).map(e=>{
    const s=getComputedStyle(e)
    return [s.filter,s.opacity,s.backgroundImage,s.objectPosition,s.objectFit,e.getAttribute('src'),e.getAttribute('points')]
  })))
  const original=()=>JSON.stringify([getComputedStyle(document.body).color,getComputedStyle(document.body).backgroundColor,
    elements('button,input,select').filter(visible).map(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color])])
  api.clear()
  const before=snapshot(),focus=document.activeElement,was=original(),protectedBefore=protectedStyle()
  const text=elements('body *').filter(el=>!el.closest('script,style,noscript,svg,template,select option')&&
    (el.matches('input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea')||
      [...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))&&visible(el))
  const areas=tier==='partial'?window.dwBinding.areas.join(','):null
  const targets=profile?profile.checks.filter(c=>c.when==='always'||c.when===target)
    .map(rule=>[rule,elements(rule.selector).filter(visible)]):[]
  const layout=profile?elements('header,main,nav,footer,[data-page],dialog,button,input,textarea,select,svg,img,.plate').filter(visible):[]
  const geometry=()=>layout.map(e=>{
    const r=e.getBoundingClientRect()
    return [r.x,r.y,r.width,r.height,e.scrollLeft,e.scrollTop].join(',')
  }).join(';')
  const baseGeometry=geometry()
  const direct=profile&&profile.phase!=='regression'
  const paintNodes=direct?elements('body,header,nav,aside,footer,main,[data-page],section,article,dialog,button,a,input,textarea,select,[role=alert],[role=status],label,th,td').filter(el=>visible(el)&&!protect.some(s=>el.closest(s))):[]
  if(profile){
    if(!targets.length||!document.querySelector('[data-page]:not([hidden])'))throw Error('Missing coverage conditions')
    if(text.some(el=>el.matches('button,input,select,textarea')&&protect.some(s=>el.closest(s))))throw Error('Control incorrectly protected')
  }
  const protectedPixels=profile?elements('img,video,canvas,.plate,'+(protect.length?protect.join(','):'[data-dw-asset]')).filter(visible):[]
  const appearance=()=>JSON.stringify(protectedPixels.map(e=>{
    const s=getComputedStyle(e)
    return [e.getAttribute('src'),s.filter,s.opacity,s.transform,s.clipPath,s.backgroundImage,s.backgroundPosition,s.backgroundSize,s.objectFit,s.objectPosition,
      getComputedStyle(e,'::before').backgroundImage,e.getAttribute('style')]
  }))
  // A form author owns the paper and its printed ink. Still audit contrast
  // and every interactive control. Never silently accept a different value.
  const authored=new Map([...(profile?.effects['author-ink']||[]),...(profile?.effects.paper||[])].flatMap(sel=>
    elements(sel).filter(visible).map(e=>{
      // The native pressed style masks the current swatch with the UI accent.
      // Match the editor's actual paper value, including the selected swatch.
      const paint=getComputedStyle(e)
      const paper=key==='noteboard'&&e.matches('[data-hue]')?
        css(e.style.getPropertyValue('--paper').trim()):paint.backgroundColor
      return [e,[paper,paint.color]]
    })))
  const swatches=new Map((profile?.effects.swatch||[]).flatMap(sel=>
    elements(sel).filter(visible).map(e=>[e,getComputedStyle(e).backgroundColor])))
  // The path, the plotted region and the data value must stay in sync.
  // Test actual marks on their backing surfaces, independently of text.
  const wave=profile?.phase==='F6'&&['aircut','mixroom','night-wave'].includes(key)
  const chart=profile?.phase==='F5'||wave
  const marks=chart?({
    aircut:[['#tape button:not(.muted) i','backgroundColor','surface.panel'],
      ['#tape button.muted i','backgroundColor','surface.page'],
      ['#tape button:hover i,#tape button:focus i','backgroundColor','surface.raised']],
    mixroom:[['.trace path,#masterScope path,#wave path','stroke','surface.panel']],
    'night-wave':[['#bars i','backgroundColor','surface.page']],
    renderbay:[['.progress i,#pixels .ok','backgroundColor','surface.page']],
    dispatch:[['#lines polyline','stroke','surface.page'],['#lines polyline','stroke','surface.raised']],
    shiftbook:[['.stat em','backgroundColor','surface.page']],
    daymark:[['.event','borderLeftColor','surface.raised']],
    arcspan:[['.drawing svg>g,#detail>g','stroke','surface.page'],['#annotations text','fill','surface.page',4.5]],
    slotty:[['.clock g','stroke','surface.panel']],
    ledgerly:[['#bars a','backgroundColor','surface.raised'],['#bars a','backgroundColor','border.subtle']],
    pedal:[['#profile','fill','surface.panel']],
    'wild-coast':[['.profile polyline','stroke','surface.selected'],['.profile polyline','stroke','surface.page']],
    brine:[['#curve','fill','surface.raised']],
    habitbox:[['#bars i','backgroundColor','surface.page']],
    cartograph:[['#trail','stroke','surface.page'],['#trail','stroke','surface.panel']]
  }[key]||[]).map(([sel,property,bg,min=3])=>[elements(sel).filter(visible),property,bg,min]):[]
  const dataNodes=wave?elements('#tape button i,.trace path,#masterScope path,#wave path,#bars i'):chart?elements('svg [d],svg [transform],svg [cx],svg [x],.progress i,.stat em,.event,#bars a,#bars i,.marker,.pin,.truck,#circle'):[]
  const dataShape=()=>dataNodes.map(e=>[...['d','transform','cx','cy','x','y'].map(k=>e.getAttribute(k)),
    e.style.width,e.style.height,e.style.left,e.style.top,e.style.getPropertyValue('--pct'),
    e.style.getPropertyValue('--level')].join('|')).join(';')
  // The clip strips are translucent. Their original backing color is part
  // of the rendered footage, even when the underlying image has not changed.
  const workSelector={
    cutline:'#clips button,#clips .strip',
    lumos:'.stage [data-lamp],.swatch i,#fixtures i',
    subtext:'.caption',
    moonmail:'.desk svg *,[data-ink] i',
    parfum:'[data-band] i',
    'night-wave':'figure img'
  }[key]
  const sourcePaint=workSelector?elements(workSelector).filter(visible):[]
  const workColors=()=>sourcePaint.map(el=>{
    const s=getComputedStyle(el)
    return [s.backgroundColor,s.backgroundImage,s.fill,s.stroke,s.opacity,s.filter,s.mixBlendMode,
      el.matches('.caption')?s.color:'',el.getAttribute('d')].join('|')
  }).join(';')
  const originalWork=workColors(),shape=dataShape(),beforeArt=appearance()
  function cell({id,values:v,mode}){
    const failures=new Set(),manual=new Set(),ignore=new Set()
    let pairs=0,minText=Infinity,minUI=Infinity
    const native=root.dataset.theme
    const result=api.apply({mode,values:v,preserveNative:key==='filters'&&state==='dark'})
    if(key==='filters'){
      if(root.dataset.theme!==result.mode||
        document.querySelector('#theme').getAttribute('aria-pressed')!==String(result.mode==='dark'))failures.add('native')
      if(result.blocked){
        api.clear()
        if(root.dataset.theme!==native||snapshot()!==before)failures.add('native restore')
        return {id,mode,actual:result.mode,pairs:0,minText:null,minUI:null,failures:[...failures],
          manual:['native dark state excludes forced light'],protected:[]}
      }
    }
    if(!result.ok)failures.add('binding')
    if(inject==='white')document.querySelector('#sign .primary').style.setProperty('color','white','important')
    if(snapshot()!==before||focus!==document.activeElement)failures.add('state')
    if(protectedBefore!==protectedStyle())failures.add('protected')
    if(root.scrollWidth>innerWidth+1)failures.add('overflow')
    const actual=result.mode
    if(actual!==mode)manual.add('native mode '+actual)
    const expected=(sel,prop,role)=>{
      for(const el of elements(sel).filter(visible)){
        if(getComputedStyle(el)[prop]!==css(v[role]))failures.add(sel+' '+prop+' != '+role)
      }
    }
    if(profile){
      if(inject==='leak')document.body.style.setProperty('background-color','#FE01AB','important')
      if(inject==='art'&&protectedPixels.length)protectedPixels[0].style.filter='invert(1)'
      if(inject==='focus')document.querySelector('a,button')?.focus()
      if(focus!==document.activeElement||baseGeometry!==geometry())failures.add('geometry or focus')
      if(beforeArt!==appearance()||originalWork!==workColors())failures.add('protected pixels')
      const palette=new Set(Object.values(v).map(css))
      for(const [rule,els] of targets){
        if(!els.length||rule.count!=='positive'&&els.length!==rule.count)failures.add(rule.selector+' expected '+rule.count+' visible')
        for(const el of els)if(!visible(el)||getComputedStyle(el)[rule.property]!==css(v[rule.role])){
          failures.add(rule.selector+' '+rule.property+' != '+rule.role)
        }
      }
      for(const [el,[paper,ink]] of authored){
        const s=getComputedStyle(el)
        if(s.backgroundColor!==paper||s.color!==ink)failures.add(selector(el)+' changed authored ink or paper')
      }
      for(const el of paintNodes){
        if(swatches.has(el)){
          if(getComputedStyle(el).backgroundColor!==swatches.get(el)||!el.getAttribute('aria-label'))failures.add('changed color sample or missing name')
          continue
        }
        if(authored.has(el))continue
        const s=getComputedStyle(el)
        if(s.backgroundColor!=='rgba(0, 0, 0, 0)'&&!palette.has(s.backgroundColor))failures.add(selector(el)+' unmapped background '+s.backgroundColor)
      }
      if(direct)for(const el of text){
        if(!authored.has(el)&&!protect.some(sel=>el.closest(sel))&&!palette.has(getComputedStyle(el).color)){
          failures.add(selector(el)+' unmapped text '+getComputedStyle(el).color)
        }
      }
    }
    if(tier==='full')expected('body','backgroundColor','surface.page')
    const pair=(el,property,fg,bg,min)=>{
      if(!bg||!fg.startsWith('rgb')){manual.add(selector(el)+' '+property+' complex background');return}
      const value=contrast(blend(rgb(fg),bg),bg)
      if(value<min)failures.add(selector(el)+' '+property+' '+value.toFixed(3)+' < '+min)
      if(min===4.5)minText=Math.min(minText,value)
      else minUI=Math.min(minUI,value)
      pairs++
    }
    for(const el of text){
      if(!visible(el)){failures.add('hidden content '+selector(el));continue}
      if(protect.some(sel=>el.closest(sel))){ignore.add(selector(el));continue}
      if(areas&&!el.closest(areas))continue
      const s=getComputedStyle(el),bg=background(el)
      pair(el,'text',s.color,bg,4.5)
      if(el.placeholder)pair(el,'placeholder',getComputedStyle(el,'::placeholder').color,bg,4.5)
      if(el.matches('input,select,textarea')&&parseFloat(s.borderTopWidth)>0){
        pair(el,'edge',s.borderTopColor,areas?bg:background(el.parentElement),3)
      }
    }
    if(profile){
      // Outline sits on the 3px page-colored ring from base.css.
      for(const el of elements('a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible').filter(visible)){
        const s=getComputedStyle(el)
        if(s.outlineStyle==='none'||parseFloat(s.outlineWidth)<2||s.outlineColor!==css(v['focus.outer']))failures.add('focus outline')
        pair(el,'focus',s.outlineColor,rgb(css(v['surface.page'])),3)
      }
      if(chart&&shape!==dataShape())failures.add('changed chart or schedule data')
      for(const [nodes,prop,bg,min] of marks){
        for(const el of nodes)pair(el,'mark '+prop,getComputedStyle(el)[prop],rgb(css(v[bg])),min)
      }
      if(key==='signal'){
        for(const el of elements('.track div').filter(visible))pair(el,'bar',getComputedStyle(el).backgroundColor,background(el.parentElement),3)
        for(const el of elements('.graph polyline').filter(visible)){
          const bg=background(el.closest('.graph').parentElement)
          pair(el,'trend',getComputedStyle(el).stroke,bg,3)
        }
      }
      for(const el of elements('button:enabled,a[href]').filter(visible)){
        if(el.textContent.trim()||!el.querySelector('svg')||protect.some(sel=>el.closest(sel)))continue
        const icon=el.querySelector('svg')
        if(!visible(icon))continue
        const shade=getComputedStyle(icon)
        const current=shade.stroke==='none'?shade.fill:shade.stroke
        if(current!=='none')pair(el,'icon',current,background(el),3)
      }
    }
    if(areas){
      for(const button of elements(areas).filter(visible)){
        const style=getComputedStyle(button)
        if(button.querySelector('svg')&&!button.textContent.trim())pair(button,'icon',style.color,background(button),3)
      }
    }
    if(key==='cutline'){
      expected('#needle','backgroundColor','status.danger.mark')
      expected('#split','color','text.on-selected')
      expected('#clips button[aria-pressed=true] > span','backgroundColor','surface.selected')
      expected('#clips button[aria-pressed=false] > span','backgroundColor','surface.raised')
    }
    if(key==='gatehouse')expected('#roles [aria-pressed=true]','color','text.on-selected')
    if(key==='mist-lodge')expected('#booking','backgroundColor','surface.panel')
    if(key==='cove'){
      expected('.primary','color','action.on-fill')
      expected('.primary:not(:hover)','backgroundColor','action.fill')
      expected('.error','color','status.danger.fg')
    }
    if(key==='beacon'){
      expected('#auto[aria-pressed=false]:not(:hover)','backgroundColor','action.fill')
      expected('#auto[aria-pressed=true]','backgroundColor','surface.selected')
      for(const [j,status] of ['info','success','warning','offline'].entries()){
        expected('.totals [data-state="'+j+'"] .state','color','status.'+status+'.fg')
      }
      for(const chart of elements('svg.chart').filter(visible)){
        pair(chart,'line',getComputedStyle(chart.querySelector('polyline')).stroke,background(chart),3)
      }
      for(const bar of elements('.bar').filter(visible)){
        const style=getComputedStyle(bar)
        const role=bar.getAttribute('style').includes('#ffbd65')?'status.warning.mark':'chart.cat.1'
        if(!style.backgroundImage.includes(css(v[role])))failures.add('bar '+role)
      }
      for(const el of elements('.node')){
        if(el.querySelector('.state').textContent==='離線'&&
          ([...el.querySelectorAll('.metrics b')].some(e=>e.textContent!=='—')||el.querySelector('.chart')))failures.add('unknown reading')
      }
      if(state==='host-ack'&&!document.querySelector('#alerts [data-ack]:disabled'))failures.add('lost acknowledgement')
    }
    if(focus?.matches(':focus-visible')&&focus!==document.body&&focus.matches('button,a,input,select,textarea')){
      const style=getComputedStyle(focus)
      if(style.outlineStyle==='none'||parseFloat(style.outlineWidth)<2)failures.add('focus outline')
    }
    api.clear()
    if(profile&&(beforeArt!==appearance()||originalWork!==workColors()||geometry()!==baseGeometry||root.hasAttribute('data-dw-theme')))failures.add('restore geometry or artwork')
    if(root.dataset.theme!==native)failures.add('native restore')
    if(was!==original()||snapshot()!==before||focus!==document.activeElement)failures.add('restore')
    if(tier==='partial')manual.add(pairs?'partial binding':'no target in this state')
    if(!pairs&&!manual.size)failures.add('no measurements')
    return {id,mode,actual,regions:targets.length,pairs,minText:Number.isFinite(minText)?minText:null,minUI:Number.isFinite(minUI)?minUI:null,
      failures:[...failures],manual:[...manual],protected:[...ignore]}
  }
  return entries.map(cell)
}
