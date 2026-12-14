// Portable sRGB model. No DOM, filesystem, global preferences or remote providers.
export const engineVersion='1.0.0'
export const modes=Object.freeze(['light','dark'])
export const states=Object.freeze(['info','success','warning','danger','offline'])
const names=(prefix,keys)=>keys.split(' ').map(k=>prefix+'.'+k)
export const roles=Object.freeze([
  ...names('surface','page panel raised selected'),
  ...names('text','body muted link on-selected'),
  ...names('border','subtle control'),...names('focus','inner outer'),
  ...names('action','fill hover pressed on-fill disabled on-disabled'),
  ...states.flatMap(k=>names('status.'+k,'bg fg mark')),
  ...names('chart.cat','1 2 3 4 5 6'),...names('chart.seq','1 2 3 4 5'),...names('chart.div','1 2 3 4 5')
])
export const failUnless=(condition,field)=>{
  if(!condition)throw new Error('invalid '+field)
}
export const record=obj=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)
export function fields(obj,required,allowed=required,path='object'){
  failUnless(record(obj),path)
  for(const k of required)failUnless(Object.hasOwn(obj,k),path+'.'+k)
  for(const k of Object.keys(obj))failUnless(allowed.includes(k),path+'.field')
}
export const canonical=value=>typeof value==='string'&&/^#[A-F0-9]{6}$/.test(value)
export const slug=value=>typeof value==='string'&&value.length<=64&&/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value)
export const version=value=>typeof value==='string'&&/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/.test(value)
export function strictJSON(text){
  // JSON.parse handles syntax. Independently reject repeated (also escaped) keys.
  failUnless(typeof text==='string','json')
  let value
  try {value=JSON.parse(text)} catch {throw Error('invalid json')}
  const stack=[]
  for(const part of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/g)){
    const v=part[0]
    if(v==='{'||v==='['){
      failUnless(stack.length<24,'depth')
      stack.push(v==='{'?new Set():null)
    }else if(v==='}'||v===']')stack.pop()
    else if(/^\s*:/.test(text.slice(part.index+v.length))){
      const key=JSON.parse(v), seen=stack.at(-1)
      failUnless(seen&&!seen.has(key)&&!['__proto__','prototype','constructor'].includes(key),'duplicate or unsafe key')
      seen.add(key)
    }
  }
  return value
}
export function hex(value){
  failUnless(typeof value==='string'&&/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value),'hex')
  return (value.length===4?'#'+[...value.slice(1)].map(n=>n+n).join(''):value).toUpperCase()
}
export function rgb(value){
  return hex(value).slice(1).match(/../g).map(s=>parseInt(s,16)/255)
}
const clamp=n=>Math.max(0,Math.min(n,1))
const linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4
const gamma=c=>c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055
const bytes=channels=>'#'+channels.map(x=>Math.round(255*clamp(x)).toString(16).padStart(2,'0')).join('').toUpperCase()
export function luminance(value){
  const [r,g,b]=rgb(value).map(linear)
  return .2126*r+.7152*g+.0722*b
}
export function contrast(a,b){
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
export function lab(value){
  const [r,g,b]=rgb(value).map(linear)
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
  return [.2104542553*l+.793617785*m-.0040720468*s,
    1.9779984951*l-2.428592205*m+.4505937099*s,
    .0259040371*l+.7827717662*m-.808675766*s]
}
export function lch(value){
  const [L,a,b]=lab(value),C=Math.hypot(a,b)
  return C<.001?[L,0,0]:[L,C,(Math.atan2(b,a)*180/Math.PI+360)%360]
}
export function distance(left,right){
  const [l,a,b]=lab(left),[t,u,v]=lab(right)
  return Math.hypot(l-t,a-u,b-v)
}
export function tone(L,C,H){
  failUnless([L,C,H].every(Number.isFinite)&&L>=0&&L<=1&&C>=0&&C<=1,'oklch')
  const theta=(H%360)*Math.PI/180
  function toRGB(c){
    const a=c*Math.cos(theta),b=c*Math.sin(theta)
    const x=(L+.3963377774*a+.2158037573*b)**3
    const y=(L-.1055613458*a-.0638541728*b)**3
    const z=(L-.0894841775*a-1.291485548*b)**3
    return [4.0767416621*x-3.3077115913*y+.2309699292*z,
      -1.2684380046*x+2.6097574011*y-.3413193965*z,
      -.0041960863*x-.7034186147*y+1.707614701*z]
  }
  const valid=rgb=>rgb.every(n=>n>=-1e-7&&n<=1+1e-7)
  let lo=0,hi=C,channels=toRGB(C)
  if(!valid(channels)){
    for(let i=0;i<20;i++){
      const mid=(lo+hi)/2
      if(valid(toRGB(mid)))lo=mid
      else hi=mid
    }
    channels=toRGB(lo)
  }
  return bytes(channels.map(gamma))
}
export function validateMode(v){
  fields(v,roles,roles,'roles')
  for(const key of roles)failUnless(canonical(v[key]),key)
  return v
}
export function resolveMode(v){
  fields(v,['base','roles'])
  failUnless(record(v.base)&&Object.keys(v.base).length<=roles.length,'base')
  for(const [k,value] of Object.entries(v.base))failUnless(slug(k)&&canonical(value),'base.'+k)
  fields(v.roles,roles,roles,'roles')
  const resolved={}
  for(const role of roles){
    const ref=v.roles[role]
    failUnless(slug(ref)&&Object.hasOwn(v.base,ref),'roles.'+role)
    resolved[role]=v.base[ref]
  }
  return resolved
}
const surfaces=names('surface','page panel raised')
export function measure(v){
  validateMode(v)
  const pairs=[]
  function pair(fg,bg,min=4.5){
    const actual=contrast(v[fg],v[bg])
    pairs.push({fg,bg,min,actual,pass:actual>=min})
  }
  for(const bg of surfaces){
    for(const t of ['text.body','text.muted','text.link'])pair(t,bg)
    for(const t of ['border.control','focus.outer'])pair(t,bg,3)
  }
  pair('text.on-selected','surface.selected')
  pair('action.on-disabled','action.disabled')
  for(const bg of names('action','fill hover pressed')){
    pair('action.on-fill',bg)
    pair('focus.inner',bg,3)
    for(const sheet of surfaces)pair(bg,sheet,3)
  }
  for(const state of states){
    const s='status.'+state
    pair(s+'.fg',s+'.bg')
    pair(s+'.mark',s+'.bg',3)
    for(const sheet of surfaces){
      pair(s+'.fg',sheet)
      pair(s+'.mark',sheet,3)
    }
  }
  for(const role of roles.filter(k=>k.startsWith('chart.')))pair(role,'surface.panel',3)
  const step=prefix=>Array.from({length:5},(_,n)=>luminance(v['chart.'+prefix+'.'+(n+1)]))
  const [s,t,u,w,x]=step('seq'),[a,b,c,d,e]=step('div')
  const increasing=luminance(v['surface.panel'])<.4
  const less=(a,b)=>increasing?a<b:a>b
  const issues=[]
  if(!(less(s,t)&&less(t,u)&&less(u,w)&&less(w,x)))issues.push('chart.seq')
  if(!(less(c,b)&&less(b,a)&&less(c,d)&&less(d,e)))issues.push('chart.div')
  if(new Set(names('chart.cat','1 2 3 4 5 6').map(k=>v[k])).size!==6)issues.push('chart.cat')
  if(new Set(names('action','fill hover pressed').map(k=>v[k])).size!==3)issues.push('action.states')
  return {pass:!issues.length&&pairs.every(p=>p.pass),issues,pairs}
}

export const series=Object.freeze(['neutral','business','tech','studio','neon','forest','earth','luxury','pastel','pop','retro','quiet'])
export const safeText=(s,max=64)=>typeof s==='string'&&s.length>0&&s.length<=max&&s===s.trim()&&
  s===s.normalize('NFC')&&!/[\p{C}<>\\]/u.test(s)
function labels(items,field){
  failUnless(Array.isArray(items)&&items.length>=1&&items.length<=16&&items.every(v=>safeText(v,40))&&
    new Set(items.map(k=>k.normalize('NFKC').toLowerCase())).size===items.length,field)
}
export function validatePalette(item){
  fields(item,['schemaVersion','id','version','series','name','aliases','tags','seed','engineVersion','source','review','modes'])
  failUnless(item.schemaVersion===1&&item.engineVersion===engineVersion,'schema or engine')
  failUnless(slug(item.id)&&version(item.version)&&series.includes(item.series),'id, version or series')
  failUnless(safeText(item.name,36)&&canonical(item.seed),'name or seed')
  labels(item.aliases,'aliases')
  labels(item.tags,'tags')
  const {source,review}=item
  fields(source,['origin','author','license','purpose','original'])
  failUnless(source.origin==='original'&&source.license==='MIT'&&safeText(source.author)&&
    safeText(source.purpose,160)&&source.original===item.seed,'source')
  fields(review,['status','date','evidence','release'])
  const day=Date.parse(review.date)
  failUnless(['draft','review','approved','withdrawn'].includes(review.status)&&
    typeof review.date==='string'&&Number.isFinite(day)&&new Date(day).toISOString().slice(0,10)===review.date&&
    safeText(review.evidence,200)&&version(review.release),'review')
  fields(item.modes,modes)
  const resolved={}
  for(const mode of modes){
    try{
      resolved[mode]=resolveMode(item.modes[mode])
      failUnless((luminance(resolved[mode]['surface.panel'])<.4)===(mode==='dark'),'surface.panel polarity')
    }catch(e){throw Error(item.id+'.'+mode+' '+e.message)}
  }
  return resolved
}
export function requirePairs(values){
  for(const mode of modes){
    const {pairs,issues}=measure(values[mode])
    const bad=pairs.find(p=>!p.pass)
    if(bad)throw Error(mode+' '+bad.fg+' / '+bad.bg+' '+bad.actual+' < '+bad.min)
    if(issues.length)throw Error(mode+' '+issues.join(', '))
  }
}
const unique=xs=>[...new Set(xs)]
const compare=(a,b)=>a<b?-1:a>b?1:0
export function scale(seed){
  const [,c,h]=lch(seed)
  return unique([hex(seed),...Array.from({length:97},(_,i)=>tone((i+2)/100,c,h))])
}
// Search across feasible foregrounds. For each, a 3-element subset assignment
// finds the least-change distinct fills without enumerating 98^3 triples.
function adjust(base,seed,locks){
  const keys=['action.fill','action.hover','action.pressed'],on='action.on-fill'
  const original={...base,'action.fill':seed,...locks},steps=scale(seed)
  const sheets=surfaces.map(key=>original[key])
  const exposure=new Map(), get=x=>{
    if(!exposure.has(x))exposure.set(x,luminance(x))
    return exposure.get(x)
  }
  function fits(a,b,min){
    const l=get(a),r=get(b)
    return Math.max(l,r)+.05>=min*(Math.min(l,r)+.05)
  }
  const canUse=v=>sheets.every(s=>fits(v,s,3))
  const candidates=unique([...keys.map(k=>original[k]),...steps]).filter(canUse)
  const texts=locks[on]?[locks[on]]:unique([original[on],'#000000','#FFFFFF',...steps])
  const options=candidates.map(v=>({v, costs:keys.map(k=>({
    changed:Number(original[k]!==v),delta:distance(original[k],v)
  }))}))
  function rank(a,b){
    return a.fixed-b.fixed||a.changed-b.changed||a.delta-b.delta||compare(a.values.join(''),b.values.join(''))
  }
  let best
  for(const fg of texts){
    const inner=locks['focus.inner']||fg
    const states=[{fixed:0,changed:Number(fg!==original[on])+Number(inner!==original['focus.inner']),
      delta:distance(fg,original[on])+distance(inner,original['focus.inner']),values:['','','',fg,inner]}]
    for(const {v,costs} of options){
      if(!fits(fg,v,4.5)||!fits(inner,v,3))continue
      for(let mask=6;mask>=0;mask--){
        const prior=states[mask]
        if(!prior)continue
        for(let j=0;j<3;j++){
          const flag=1<<j, key=keys[j]
          if((mask&flag)||(locks[key]&&locks[key]!==v))continue
          const slot=mask|flag,values=prior.values.slice()
          values[j]=v
          const option={fixed:j===0?costs[j].changed:prior.fixed,
            changed:prior.changed+costs[j].changed,delta:prior.delta+costs[j].delta,values}
          if(!states[slot]||rank(option,states[slot])<0)states[slot]=option
        }
      }
    }
    if(states[7]&&(!best||rank(states[7],best)<0))best=states[7]
  }
  if(!best)return original
  return {...original,...Object.fromEntries([...keys,on,'focus.inner'].map((k,i)=>[k,best.values[i]]))}
}
export function generate(seed,base,locks={}){
  seed=hex(seed)
  fields(base,modes)
  fields(locks,[],modes,'locks')
  const values={},pinned={},conflicts=[],changes=[]
  for(const mode of modes){
    validateMode(base[mode])
    const fixed=Object.hasOwn(locks,mode)?locks[mode]:{}
    fields(fixed,[],roles,'locks.'+mode)
    pinned[mode]=Object.fromEntries(roles.filter(k=>Object.hasOwn(fixed,k)).map(k=>[k,hex(fixed[k])]))
    const v=values[mode]=adjust(base[mode],seed,pinned[mode])
    const {pairs,issues}=measure(v)
    for(const p of pairs.filter(p=>!p.pass))conflicts.push({mode,...p,
      adjustable:[p.fg,p.bg].filter(k=>!Object.hasOwn(fixed,k))})
    for(const key of issues)conflicts.push({mode,issue:key,adjustable:roles.filter(k=>
      k.startsWith(key.split('.')[0]+'.')&&!Object.hasOwn(fixed,k))})
    for(const key of roles){
      const before=key==='action.fill'?seed:base[mode][key]
      if(before!==v[key])changes.push({mode,role:key,before,after:v[key],
        reason:fixed[key]?'locked':key==='action.fill'?'contrast with text or surface':'paired state or focus'})
    }
  }
  return {status:conflicts.length?'conflict':'draft',seed,locks:pinned,values,changes,conflicts}
}
