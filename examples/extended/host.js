// The site's task page uses its existing URL, navigation, artwork and live session.
function mountSite(entries) {
  const here = new URL('.', location.href).pathname.split('/').at(-2)
  const site = entries.find(item => item.id === here)
  const main = document.querySelector('main')
  const home = document.querySelector('[data-page="home"]')
  if (!site || !main || !home) return
  const html = document.documentElement
  const nav = document.querySelector('header [data-nav]') || home.querySelector('nav')
  const button = document.createElement('a')
  button.href = '#workbench'
  button.dataset.workLink = ''
  button.textContent = site.task
  nav.append(button)
  const host = document.createElement('dw-workbench')
  host.id = 'workbench'
  host.setAttribute('role','region')
  host.setAttribute('aria-label',site.task)
  host.tabIndex = -1
  host.hidden = true
  main.after(host)
  const scope = host.attachShadow({mode:'open'})
  scope.innerHTML = '<style></style><div class="dw-theme"><div class="dw-body">' +
    '<div id="shell"></div><main id="workspace" tabindex="-1"></main><div id="foot"></div>' +
    '<p class="sr" id="speaker" role="status"></p></div></div>'
  // Keep native editor hotkeys (notably Enter for camera cuts) out of task controls.
  for (const event of ['keydown','keyup','keypress','click','input','change'])
    scope.addEventListener(event,e=>e.stopPropagation())

  const outside = document.createElement('style')
  outside.textContent = `
    dw-workbench{display:block;grid-column:1/-1;min-width:0;width:100%;text-align:start;letter-spacing:normal;isolation:isolate}
    dw-workbench:focus{outline:none}
    [data-work-open] body>main{display:none!important}
    header [data-nav] [data-work-link]{white-space:nowrap}
    @media(min-width:761px){
      [data-site=stockroom] dw-workbench{margin-left:var(--sidebar);width:auto}
      header:has([data-work-link]) [data-nav]{column-gap:clamp(8px,1.4vw,30px);flex-wrap:wrap;row-gap:0}
      header:has([data-work-link]) [data-nav] a{white-space:nowrap}
    }
    @media print{
      html[data-work-open] body> :not(dw-workbench){display:none!important}
      dw-next{display:none!important}
    }`
  document.head.append(outside)
  return {site, host, scope, html, button, nav}
}

// Place the action beside the content it belongs to, before a dense work area or after a hero.
function mountAction(site, icon, edit) {
  const home=document.querySelector('[data-page="home"]')
  const bar=document.createElement('dw-next')
  const shadow=bar.attachShadow({mode:'open'})
  const compact=['systems','tools','media','admin'].includes(site.family)
  const login=site.family==='access'
  const where={
    beacon:'#totals',hostline:'#health',greenbar:'#counters',stockroom:'#metrics',pulsegrid:'#metrics',
    filters:'nav',strataworks:'.hero',stillwood:'.spread',forma:'.cover',folio:'.works',
    sprout:'.sheet',sunzip:'.ticker',tavola:'.checkered', 'paper-isle':'.wave',moonmail:'.tape',
    parade:'.paper',kite:'.strip',drift:'.specs',aerfield:'.metrics',foldform:'.strip',
    ledgerly:'.strip',portlane:'.dock',sonata:'.row',pedal:'.summary'
  }
  const after=where[site.id] && home.querySelector(where[site.id])
  const form=login && (home.querySelector('form,.glass,.ticket') || home)
  if(form) form.append(bar)
  else if (after) after.after(bar)
  else if (['cutline','counter','cartograph','inbox','file-desk','assistant','team-setup'].includes(site.id))
    home.prepend(bar)
  else home.firstElementChild.after(bar)

  // Choose two of this site's own swatches. Keep even the smallest type readable.
  const swatches=site.swatches.map(x=>'#'+x)
  const light=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0)
  const ratio=(a,b)=>(Math.max(light(a),light(b))+.05)/(Math.min(light(a),light(b))+.05)
  const base=swatches[0]
  const ink=swatches.slice(1).find(c=>ratio(base,c)>=4.6) || (light(base)>.179?'#000000':'#ffffff')
  const mode=compact?'compact':login?'login':'feature'
  bar.dataset.layout=mode
  shadow.innerHTML=`<style>
    :host{display:block;min-width:0;grid-column:1/-1;line-height:1.45;font-size:15px;letter-spacing:normal;text-align:start}
    *,*::before,*::after{box-sizing:border-box}
    .dw-inner,.dw-task,.dw-saved{display:flex;align-items:center;gap:14px}
    .dw-inner{justify-content:space-between}
    a{text-decoration:none;font:inherit;min-height:44px;overflow-wrap:anywhere}
    .dw-task{flex:1;min-width:0;justify-content:space-between;color:inherit}
    .dw-task b{font-size:1em;display:flex;gap:9px;align-items:center}
    .dw-task span{flex:1;font-size:.92em}
    svg{width:20px;height:20px;flex-shrink:0}
    .dw-task:hover b,.dw-saved:hover{text-decoration:underline;text-underline-offset:4px}
    a:focus-visible{outline:3px solid currentColor;outline-offset:3px}
    .dw-saved{font-weight:bold;justify-content:center;gap:6px;min-height:44px;padding-inline:10px;border-radius:6px;color:inherit;border:1px solid currentColor}
    [hidden]{display:none!important}
    :host([data-layout=compact]){margin:14px 0;padding:4px 16px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:9px;background:color-mix(in srgb,currentColor 4%,transparent)}
    .dw-compact .dw-task b{color:inherit}
    :host([data-layout=login]){margin-top:16px;padding-top:8px;border-top:1px solid color-mix(in srgb,currentColor 20%,transparent)}
    .dw-login .dw-task span{display:none}
    .dw-login .dw-task b{font-size:.95em}
    .dw-feature{color:${ink};background:${base};padding:clamp(16px,2.1vw,32px) max(6vw,(100% - 1300px)/2)}
    .dw-feature .dw-task{gap:clamp(16px,3vw,52px)}
    .dw-feature .dw-task b{font-size:clamp(1.12em,1.7vw,1.6em)}
    .dw-feature .dw-task b svg{display:none}
    .dw-feature .dw-task span{font-size:1em}
    .dw-feature .dw-task>svg{width:42px;height:42px;border:1px solid currentColor;border-radius:50%;padding:10px}
    @media(max-width:690px){
      .dw-inner{gap:8px;flex-wrap:wrap}
      .dw-task,.dw-feature .dw-task{display:grid;gap:2px 10px;grid-template-columns:minmax(0,1fr) auto;padding:7px 0;min-width:min(225px,100%)}
      .dw-task>svg{grid-column:2;grid-row:1/3;align-self:center}
      .dw-task b{font-size:1em}.dw-task span,.dw-feature .dw-task span{font-size:.87em}
      .dw-task b svg{display:none}.dw-saved{font-size:.9em}
      .dw-feature .dw-task>svg{width:34px;height:34px;padding:7px}
      :host([data-layout=compact]){padding:5px 12px;margin:10px 0}
    }
    :host-context([data-dw-theme]) .dw-inner{color:var(--dw-text-body);background:var(--dw-surface-panel)}
    :host-context([data-dw-theme]) .dw-feature{color:var(--dw-action-on-fill);background:var(--dw-action-fill)}
    :host-context([data-dw-theme]) .dw-login{padding-inline:8px}
    .dw-inner{container-type:inline-size;flex-wrap:wrap}
    .dw-field,.dw-choice{display:flex;align-items:center;gap:8px}
    .dw-choice{min-width:0;max-width:100%}
    .dw-field{min-width:0;font:600 14px/1.35 system-ui,sans-serif;letter-spacing:normal;flex-wrap:wrap}
    .dw-field>span,.dw-field>output{font-variant-numeric:tabular-nums}
    .dw-field select,.dw-field input{margin:0;min-width:0;min-height:44px;max-width:100%;font:inherit;cursor:pointer}
    .dw-field select{padding-inline:10px;max-width:min(225px,100%);color:inherit;background:transparent;border:1px solid color-mix(in srgb,currentColor 66%,transparent);border-radius:6px}
    .dw-field option{background:Canvas;color:CanvasText}
    .dw-stores{display:flex;align-items:center;flex-wrap:wrap;gap:6px;justify-content:flex-end}
    .dw-stores button{min-width:44px;min-height:44px;border:1px solid transparent;color:inherit;padding:0 8px;border-radius:6px;background:transparent;font:inherit;cursor:pointer}
    .dw-stores button:hover{background:color-mix(in srgb,currentColor 7%,transparent)}
    .dw-stores [aria-pressed=true]{background:color-mix(in srgb,currentColor 10%,transparent);border-color:currentColor}
    @container (max-width:400px){.dw-stores{width:100%;justify-content:space-between;gap:3px}.dw-stores button{padding:0 5px}}
    .dw-field input{accent-color:currentColor;width:138px}
    .dw-field :focus-visible{outline:3px solid currentColor;outline-offset:2px}
    .dw-login{gap:4px}
    .dw-login .dw-task{flex:1 0 100%}
    .dw-login .dw-choice{flex:1}
    .dw-login .dw-field{width:100%;justify-content:space-between;gap:4px}
    .dw-login .dw-field select{flex:auto;max-width:70%}
    .dw-login .dw-saved{margin-top:4px}
    .dw-feature .dw-field select{background:color-mix(in srgb,currentColor 5%,transparent);border-radius:0}
    .dw-feature .dw-field{font-size:1rem;font-family:inherit}
    @container (max-width:760px){
      .dw-task{flex-basis:100%;min-width:0}
      .dw-choice{flex:1 0 100%}
      .dw-field{width:100%;gap:6px 10px;justify-content:space-between}
      .dw-field select{flex:1}
      .dw-field input{flex:1;min-width:96px}
    }
    @container (max-width:440px){
      .dw-task{min-width:0}
      .dw-field select{max-width:68%}
    }
  </style><div class="dw-inner dw-${mode}">
    <a href="#workbench" class="dw-task" data-open-work><b>${icon('layers')}<strong></strong></b><span></span>${icon('next')}</a>
    <a href="#workbench-records" hidden class="dw-saved"></a></div>`
  const area=document.createElement('div')
  area.className='dw-choice'
  shadow.querySelector('.dw-saved').before(area)
  const refresh=homeEditor(site,area,edit)
  for(const type of ['input','click','change','keydown'])
    shadow.addEventListener(type,e=>e.stopPropagation())
  const title=shadow.querySelector('strong')
  const detail=shadow.querySelector('.dw-task span')
  const saved=shadow.querySelector('.dw-saved')
  title.textContent=site.task
  detail.textContent=site.action
  function status(count,summary){
    saved.hidden=!count
    saved.textContent=count ? site.result+' · '+count : ''
    detail.textContent=count && summary && !login ? summary : site.action
  }
  return {refresh,status}
}

// Snapshot only the currently shown simulation. The saved record owns its copy.
// Beacon defines these data functions in its local, classic script before site.js.
function beaconSnapshot() {
  replay(false)
  const readings = Object.fromEntries(hosts.map(([name],i)=>{
    const {state,reason,metrics} = reading(i)
    const history = axis => Array.from({length:12},(_,j)=>sample(i,axis,tick+j-11))
    return [name,metrics.length?{cpu:history(0),memory:history(1),state,reason}:null]
  }))
  return {time:clock(tick),ticks:[0,3,6,9,11].map(i=>clock(tick+i-11)),
    limits:limits.slice(),readings}
}

// A homepage edits the same draft as its detail page. These keys reference
// existing fields so values, limits and dependent calculations stay in sync.
const homeFields = {
  'beacon':['node','交班主機'],
  'hostline':['amount','工作負載'],
  'rackbay':['model','機型'],
  'meshview':['demand','所需頻寬'],
  'greenbar':['model','運算模型'],
  'cove':['device','登入裝置'],
  'keyring':['mode','復原方式'],
  'daypost':['address','收件別名'],
  'portal':['role','登入身分'],
  'hearth':['duration','閱讀時間'],
  'chroma':['ref','參考鏡頭'],
  'subtext':['lang','字幕語言'],
  'aircut':['budget','節目長度'],
  'lumos':['scene','燈光場景'],
  'renderbay':['worker','運算節點'],
  'cuecast':['method','切換方式'],
  'cutline':['at','播放頭'],
  'takebook':['hour','開拍小時'],
  'mixroom':['master','主輸出'],
  'claims':['proof','費用憑單'],
  'dispatch':['truck','派送車輛'],
  'counter':['reason','退貨原因'],
  'shiftbook':['cover','代班人員'],
  'remit':['pay','入帳款項'],
  'stockroom':['product','調撥品項'],
  'daymark':['room','空間'],
  'gatehouse':['hours','授權時數'],
  'pulsegrid':['service','維護服務'],
  'strataworks':['site','參訪工地'],
  'lenslab':['lens','鏡頭焦距'],
  'loopmill':['mix','材料'],
  'arcspan':['position','距離左岸'],
  'roastery':['blend','咖啡配方'],
  'aerfield':['site','風場'],
  'hushform':['type','空間規格'],
  'portlane':['box','貨櫃尺寸'],
  'margin':['subject','參考客戶'],
  'dealroom':['quarter','預測季度'],
  'slotty':['length','會議時間'],
  'ledgerly':['new','新增帳號'],
  'polyglot':['lang','翻譯語言'],
  'flowkit':['yes','大額分支'],
  'relay':['who0','首項負責人'],
  'signal':['segment','使用者分群'],
  'sunday':['agent','接手人員'],
  'foldform':['row','條件欄位'],
  'tea-day':['tea','茶款'],
  'stillwood':['size','餐桌尺寸'],
  'clayroom':['body','陶土'],
  'pedal':['route','選擇路線'],
  'sonata':['night','演出日期'],
  'tavola':['guests','用餐人數'],
  'wild-coast':['trail','步道'],
  'forma':['reference','參考作品'],
  'paper-isle':['days','閱讀天數'],
  'brine':['course','課程程度'],
  'aurora':['scene','取景方向'],
  'parfum':['scent0','前調'],
  'drift':['allowance','預留空間'],
  'orbital':['trim','總增益'],
  'mist-lodge':['room','客房'],
  'sunzip':['size','箱裝規格'],
  'night-wave':['fade','交疊秒數'],
  'kite':['paint','風箏配色'],
  'parade':['stamp','紀念印章'],
  'soundcheck':['walk','步行時間'],
  'sprout':['light','日照條件'],
  'moonmail':['zone','收件星區'],
  'exhibition':['start','開始時間'],
  'folio':['paper','畫芯尺寸'],
  'studio':['main','主花'],
  'market-cart':['box','禮盒'],
  'noteboard':['col0','首張主題'],
  'diffdesk':['row','差異段落'],
  'habitbox':['budget','每日時間'],
  'cartograph':['closed','封閉路段'],
  'inbox':['by','比對欄位'],
  'file-desk':['sep','檔名分隔'],
  'assistant':['row','引文'],
  'filters':['shop','取貨門市'],
  'team-setup':['batch','每批項目']
}

function homeEditor(site, container, edit){
  const [key,label]=homeFields[site.id]
  const field=document.createElement(site.id==='filters'?'div':'label')
  field.className='dw-field'
  const name=document.createElement('span')
  name.textContent=label
  const readout=document.createElement('output')
  field.append(name)
  let input=null,unit=''
  container.append(field)
  // Native select and button choices are read from an inert template. Don't
  // import markup, handlers, or free text from a completed record.
  const view=document.createElement('template')
  return (product,draft)=>{
    if(site.id==='daypost'){
      // The original page already has a recipient picker, never display the full address twice.
      readout.textContent=product.alias(draft)
      field.replaceChildren(name,readout)
      return
    }
    const sample=structuredClone(draft)
    if(site.id==='beacon')sample.filter=0
    view.innerHTML=product.draw(sample)
    const source=view.content.querySelector('[data-field="'+key+'"]')
    const options=source?.options || view.content.querySelectorAll('[data-pick="'+key+'"]')
    const range=source?.type==='range'
    field.hidden=!range&&!options.length
    if(field.hidden)return
    // Store shortcuts sit beside the native order-status dropdown. Preserve
    // that form and expose all four store choices without a second dropdown.
    if(site.id==='filters'){
      const group=document.createElement('div')
      group.className='dw-stores'
      group.setAttribute('role','group')
      group.setAttribute('aria-label',label)
      for(const el of options){
        const button=document.createElement('button')
        button.type='button'
        button.dataset.homeField=key
        button.value=el.dataset.value
        button.textContent=el.textContent
        button.setAttribute('aria-pressed',el.getAttribute('aria-pressed'))
        button.onclick=()=>{
          edit(key,JSON.parse(button.value))
          for(const b of group.children)b.setAttribute('aria-pressed',String(b===button))
        }
        group.append(button)
      }
      field.replaceChildren(name,group)
      view.content.replaceChildren()
      return
    }
    input=document.createElement(range?'input':'select')
    field.htmlFor=input.id='quick-'+key
    input.dataset.homeField=key
    input.setAttribute('aria-label',label)
    if(range){
      input.type='range'
      for(const attr of ['min','max','step'])input[attr]=source[attr]
      unit=source.closest('label').querySelector('output').dataset.unit
      input.value=draft[key]
      readout.textContent=input.value+unit
      field.replaceChildren(name,readout,input)
    }else{
      for(const el of options){
        const value=el.dataset.value ?? el.value
        const title=(el.querySelector('b,strong')||el).textContent.trim().replace(/\s+/g,' ')
        const option=new Option(title,value)
        option.disabled=el.disabled
        input.add(option)
      }
      input.value=JSON.stringify(draft[key])
      field.replaceChildren(name,input)
    }
    view.content.replaceChildren()
    input.addEventListener(range?'input':'change',()=>{
      if(range)readout.textContent=input.value+unit
      edit(key,range?input.valueAsNumber:JSON.parse(input.value))
    })
  }
}
