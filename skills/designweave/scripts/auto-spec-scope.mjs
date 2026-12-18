// Inspect local text. Never import project modules or follow links, even for README files.
import {readdir,lstat,realpath} from 'node:fs/promises'
import {join,resolve,relative,isAbsolute,dirname,basename,extname,parse as parts} from 'node:path'
import {ensure,sha,digest,parse,text,fields,isId} from './spec-model.mjs'
import {directory,readBytes} from './spec-io.mjs'
import {markupEvidence} from './auto-spec-markup.mjs'
import {styleEvidence} from './auto-spec-styles.mjs'
import {intent} from './auto-spec-intent.mjs'

export const policy='auto-spec/1'
const ignored=/^(?:node_modules|vendor|dist|coverage|build|out|target|__pycache__|venv|bower_components|generated|__snapshots__|cache|logs?|tmp|backups?|uploads?|snapshots?|artifacts?|fixtures?|dumps?|archives?|third_party|private|secrets?|credentials?)$/i
const privateName=/(?:^|[._-])(?:id_rsa|id_ed25519|env|secrets?|passwords?|passwd|credentials?|tokens?|cookies?|customers?|personal|pii|users?[-_.]data|production|private|keys?|accounts?|payments?|auth[-_.]data)(?:[._-]|$)/i
const source=/\.(?:[cm]?[jt]sx?|html?|css|vue|svelte|graphql|gql|sql|prisma|md|mdx|feature|txt|py)$/i
const header=/^(?:[\w-]+[._-])?(?:schema|fields|columns|headers?|template|record|register)\.csv$/i
// Only a blank form's field row can be a CSV source. Never treat data rows,
// quoted free text, formulas, or a binary export as project requirements.
function blankForm(source){
  const fields=source.trimEnd().split(',')
  return source.length<=8192&&fields.length>=2&&fields.length<=100&&
    fields.every(f=>/^[\p{L}_][\p{L}\p{N}_ -]{0,79}$/u.test(f.trim())&&!/[\r\n]/.test(f))&&
    new Set(fields.map(f=>f.trim().toLowerCase())).size===fields.length
}
const structured=/^(?:package|cases|scenarios|(?:[\w-]+[._-])?(?:events?|messages?|webhooks?|channels?|topics?)|.*(?:openapi|asyncapi|swagger|schema|contract|routes|spec|api|manifest|config|model).*)\.(?:json|ya?ml)$/i
const backend=/(^|\/)(?:api|server|backend|services?|functions?|routes?|controllers?|handlers?)(\/|[.])/i
const test=/(^|\/|\.)(?:__tests__|tests?|specs?|e2e|integration|cypress|playwright)(\.|\/)/i
const primary=/(?:^|\/)(?:(?:index|main|app|page|entry|client|root)\.[cm]?[jt]sx?|index\.html?)$/i
const secret=/(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk-[\w-]{10,}|gh[pousr]_[\w]{12,}|AKIA[A-Z0-9]{16}|eyJ[\w-]{8,}\.[\w-]+\.[\w-]+)\b|\b(?:bearer|basic)\s+[a-z0-9._~+/=-]{10,}|(?:password|passwd|api[_-]?key|private[_-]?key|client[_-]?secret|access[_-]?token|refresh[_-]?token|secret|token)["']?\s*[:=]\s*["']?[a-z0-9+/._-]{5,}|[a-z]+:\/\/[^\s/]+:[^\s/]+@|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+886[- ]?|0)9\d{2}[- ]?\d{3}[- ]?\d{3}\b)/i
const unsafe=/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>:"|?*\\]|[. ]$|^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i
export const sensitive=value=>secret.test(value)||/^(?:[a-z]:[\\/]|\/(?:home|Users|etc|tmp|var|root)\/)|(?:^|\s)(?:file|javascript|data):|\/\/[^\s/]+\.[a-z]{2,}\b/i.test(value)
export function publicData(obj){
  if(typeof obj==='string')ensure(!sensitive(obj),'Remove private data, local paths or external addresses before continuing')
  if(obj&&typeof obj==='object')for(const [k,v] of Object.entries(obj)){
    ensure(!['__proto__','constructor','prototype'].includes(k)&&!sensitive(k),'Unsafe data field')
    publicData(v)
  }
}
export function local(input){
  ensure(typeof input==='string'&&input.trim()&&!/^[/\\]{2}|^[a-z]+:\/\//i.test(input)&&
    !input.replace(/^[a-z]:[/\\]/i,'').includes(':')&&!/(?:^|[\\/])\.\.(?:[\\/]|$)/.test(input.replace(/^(\.\.[\\/])+/,' ')),
    'Choose a local, unambiguous path')
  const path=resolve(input)
  ensure(path!==parts(path).root&&path.slice(parts(path).root.length).split(/[\\/]/).every(n=>!unsafe.test(n)),'Unsafe local path')
  return path
}
export function within(root,path){
  const rel=relative(root,path)
  return !isAbsolute(rel)&&rel!=='..'&&!/^\.\.[/\\]/.test(rel)
}
export async function projectPath(path){
  const root=await realpath(await directory(local(path)))
  ensure(root!==parts(root).root,'Choose the project directory')
  return root
}
function kind(path){
  if(/^(?:AGENTS|MEMORY)\.md$/i.test(basename(path)))return 'maintenance'
  if(test.test(path)||/(?:^|\/)test_[^/]+\.py$|_test\.py$|(?:^|\/)(?:cases|scenarios)\.json$/i.test(path))return 'test'
  if(backend.test(path))return 'service'
  if(/\.(?:mdx?|txt)$/i.test(path))return 'guide'
  if(/\.(?:json|ya?ml|csv|sql|prisma|graphql|gql)$/i.test(path))return 'contract'
  // Python can also be a client or a batch job. A filename alone is not a server contract.
  if(/\.py$/i.test(path))return 'source'
  return 'client'
}
// Literal decorator syntax only. Reject incomplete method lists and dynamic paths.
// Never import Python, run a project, or infer authentication or response types.
function pythonLine(v,add){
  const match=v.match(/^\s*@[\w.]+\.(route|post|get|put|delete|patch|head|options)\s*\((.*)$/i)
  if(match){
    const path=match[2].match(/^\s*(['"])(\/[\w/{}:.-]*)\1\s*(?=,|\))/)
    const verb=match[1].toUpperCase()
    if(!path){add('dynamic-route');return}
    if(verb!=='ROUTE'){add('http',{method:verb,path:path[2]});return}
    const methods=match[2].match(/,\s*methods\s*=\s*\[([^\]]+)\]/)
    if(!methods){add('dynamic-route');return}
    const verbs=methods[1].split(',').map(s=>s.trim()).filter(Boolean)
      .map(s=>s.match(/^(['"])(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\1$/)?.[2])
    if(!verbs.length||verbs.some(x=>!x)){add('dynamic-route');return}
    for(const method of new Set(verbs))add('http',{method,path:path[2]})
  }else if(/\b(?:requests|httpx)\.(?:post|get|put|delete|patch|head|options|request)\s*\(/.test(v)){
    const path=v.match(/\b(?:requests|httpx)\.(\w+)\s*\(\s*(['"])(\/[\w/{}:.-]*)\2\s*(?=,|\))/)
    if(!path||path[1]==='request')add('unresolved-request')
    else add('caller',{method:path[1].toUpperCase(),path:path[3]})
  }
  if(/^\s*assert\b/.test(v))add('expectation')
  if(/^\s*(?:except|raise)\b/.test(v))add('exception')
}
function hints(source,name){
  const python=/\.py$/i.test(name)
  const items=[]
  const lines=source.split(/\r\n?|\n/)
  const guide=/\.(?:mdx?|txt)$/i.test(name)
  const bases=[]
  if(guide)for(const [i,line] of lines.entries()){
    if(line.length>9000)continue
    const m=line.match(/^\s*(?:[-*#]+\s*)?(?:api\s+)?(?:base\s*(?:path|prefix)|base|路徑前綴|基底路徑|基礎路徑)\s*(?:(?:is|為)\s+|[:：=]\s*|\s+)["'\x60]?(\/[A-Za-z0-9._~/-]+)(?=["'\x60\s,;，。]|$)/i)
    if(m){
      const base=m[1].replace(/[/.]+$/,'')
      if(base&&base.length<180&&!base.split('/').slice(1).some(p=>!p||p==='.'||p==='..'))bases.push({base,line:i+1})
    }
  }
  const base=new Set(bases.map(r=>r.base)).size===1?bases[0]:undefined
  for(let i=0;i<lines.length&&items.length<=120;i++){
    const v=lines[i]
    if(v.length>9000){items.push({kind:'long-line',line:i+1});continue}
    const add=(kind,detail={})=>{
      if(!items.some(h=>h.line===i+1&&h.kind===kind&&h.method===detail.method&&h.path===detail.path))
        items.push({kind,line:i+1,...detail})
    }
    if(python)pythonLine(v,add)
    if(/^README\.md$/i.test(name)&&!/(?:\bnot\s+(?:independent|unrelated)|(?:並非|不是)(?:獨立|不同))/i.test(v)&&/\b(?:no default (?:site|product|application)|neither (?:one )?is (?:the |a )?(?:default|primary)|(?:independent|unrelated) (?:products|applications|sites|websites|(?:site|web) projects))\b|(?:獨立|不同)(?:的)?(?:產品|網站)|沒有預設(?:網站|產品)/i.test(v))
      add('separate-products')
    // An explicit handoff is evidence of communication even in a paper process.
    if(guide&&/\b(?:notify|notifies|notified|notifying|escalate[sd]?\s+to|hand(?:s)?\s+(?:off|over)\s+to|countersign(?:s|ed)?|both signatures|signed off by|contact\s+(?:the|on-call))\b|通知[^。，\s]{1,20}|通報|雙簽|會簽|交接給|交由.{1,16}(?:覆核|確認|簽)/i.test(v)&&
      !/\b(?:do not|never|must not|does not)\s+(?:notify|escalate|contact)|(?:不得|無須|不需|不用)(?:再)?(?:通知|通報|會簽)/i.test(v))
      add('handoff')
    if(guide&&/\benter\b|回車鍵|輸入鍵/i.test(v)&&/\bspace(?:\s*bar)?\b|空白鍵/i.test(v)&&
      /\btoggl(?:e[sd]?|ing)\b|切換|展開.{0,8}收合/i.test(v))add('key-toggle')
    if((!python||!/^\s*@/.test(v))&&/\b(?:fetch|axios|router|app|request|http)\s*[.(]|\b(?:GET|POST|DELETE|PATCH|PUT|OPTIONS|HEAD)\s+\//.test(v)){
      const match=v.match(/(?:\b(?:router|app|http|axios|request)\s*\.\s*(get|post|put|patch|delete|options|head)\s*\(\s*["']|\b(GET|POST|DELETE|PATCH|PUT|OPTIONS|HEAD)\s+)(\/[\w/{}:.-]*)(?=['"`\s,?，：。]|$)/i)
      const call=v.match(/\bfetch\s*\(\s*["'](\/[\w/{}:.-]*)(?=['"?])/)
      if(match){
        // Punctuation in a prose heading is not part of a URL. Do not touch
        // router literals, inline-code paths or :parameters and :actions.
        const tail=v.slice(match.index+match[0].length)
        const prose=match[2]&&guide&&(!tail||/^\s/.test(tail))
        const path=prose?match[3].replace(/[.:]$/,''):match[3]
        const relative=match[2]&&base&&path!==base.base&&!path.startsWith(base.base+'/')
        const route=relative?{path:base.base+path,baseLine:base.line,relative:path}:{path}
        add('http',{method:(match[1]||match[2]).toUpperCase(),...route})
      }
      else if(call)add('caller',{path:call[1]})
      else if(/\b(?:fetch|axios)\s*[.(]/.test(v))add('unresolved-request')
    }
    if(/(?:<button|<form|<input|onclick\b|onchange\b|onkeydown\b|addEventListener\(|onSubmit\b)/i.test(v))add('interaction')
    if(/\b(?:throw|reject|catch|failed|error|timeout|retry|cancel|disabled)\b|拒絕|逾時|過期|重試|失敗|取消/i.test(v))add('exception')
    if(/\b(?:subscribe|publish|emit|consume|redeliver|channel|webhook)\b|重送|訂閱/i.test(v))add('message')
    if(/\b(?:assert|expect|it|test)\s*[.(]/.test(v))add('expectation')
    if(/\b(?:createTable|CREATE TABLE|interface|schema|model)\b/i.test(v))add('model')
    if(/\b(?:useState|setState|transition|disabled|status|state)\b/.test(v))add('state')
    if(/\b(?:import|require)\s*\(\s*[^'"\s]|(?:path|route)\s*[:=]\s*`[^`]*\$\{/.test(v))add('dynamic')
  }
  if(/\[[^/]+\]/.test(name))items.push({kind:'dynamic-route',line:1})
  return {lines:lines.length,hints:items.slice(0,120),truncated:items.length>120}
}
function choose(files,entry,restricted=[]){
  // A protected document cannot supply facts. Its already validated entry
  // path can still prevent a README from silently winning a multiple-site choice.
  const relevant=[...files,...restricted].filter(f=>f.kind==='client'&&!/\.css$/i.test(f.source))
  const pages=relevant.filter(f=>/\.html?$/i.test(f.source))
  const roots=new Map()
  for(const {source} of relevant.filter(f=>primary.test(f.source))){
    const key=dirname(source).replace(/\\/g,'/').replace(/(?:^|\/)(?:public|src|app|pages)(?:\/.*)?$/,'')||'.'
    if(!roots.has(key))roots.set(key,source)
  }
  for(const {source} of pages)if(!primary.test(source)&&!pages.some(f=>primary.test(f.source)))roots.set(source,source)
  if(!roots.size&&files.some(f=>f.hints.some(h=>h.kind==='separate-products'))){
    const folders=files.filter(f=>/^[^/]+\/README\.md$/i.test(f.source))
    if(folders.length>1)for(const f of folders)roots.set(dirname(f.source),f.source)
  }
  const entries=[...new Set(roots.values())].sort()
  const fallback=files.find(f=>!['test','guide','maintenance'].includes(f.kind)&&f.source!=='package.json')||
    files.find(f=>/^(?:README|requirements|spec|brief|runbook|product|guide)\b/i.test(basename(f.source)))
  if(!entries.length&&fallback)entries.push(fallback.source)
  const selected=entry||(entries.length===1&&files.some(f=>f.source===entries[0])?entries[0]:undefined)
  if(selected){
    const [file,suffix='']=selected.split(/(?=[?#])/)
    ensure(selected===file+suffix&&files.some(f=>f.source===file&&f.kind!=='maintenance')&&
      /^(?:#[\w/-]{1,80}|\?(?:case|view|route|state|page)=[\w/-]{1,80})?$/.test(suffix),'Select a verified relative entry and a public case, view, route or state identifier')
  }
  return {entries,entry:selected}
}

export async function inventory(project,request,entry){
  const action=intent(request)
  if(!action.activate)return {status:'inactive',mode:action.mode,reason:action.reason}
  publicData([request,entry])
  const root=await projectPath(project),files=[],skipped={},issues=[],restricted=[]
  let count=0,bytes=0
  const note=(reason,blocking=false)=>{
    skipped[reason]=(skipped[reason]||0)+1
    if(blocking&&!issues.includes(reason))issues.push(reason)
  }
  async function walk(dir){
    let names
    try{names=(await readdir(join(root,dir))).sort()}catch{return note('unreadable',true)}
    for(const name of names){
      if(++count>12000)return note('entry-limit',true)
      const file=dir?dir+'/'+name:name
      if(/^docs\/(?:spec|\.designweave-spec\.lock)$/i.test(file))continue
      if(name.startsWith('.')||ignored.test(name)||/^(?:package-lock|yarn\.lock|pnpm-lock|bun\.lock|npm-shrinkwrap)\b/.test(name)||/\.min\.[cm]?[jt]s$/i.test(name)){
        note('excluded');continue
      }
      if(unsafe.test(name)||privateName.test(name)||sensitive(name)){note('protected');continue}
      try{
        const path=join(root,file),st=await lstat(path)
        if(st.isSymbolicLink()){note('linked',true);continue}
        if(st.isDirectory()){
          if(dir.split('/').length>=18){note('depth-limit',true);continue}
          await directory(path)
          await walk(file)
          continue
        }
        if(!st.isFile()||st.nlink!==1){note('linked',true);continue}
        if(!source.test(name)&&!structured.test(name)&&!header.test(name)){
          const unknown=/\.(?:rb|cs|php|rs|go|java|kt|swift|dart|ex|graphqls)$/i.test(extname(name))
          note(unknown?'other-language':'unsupported',unknown)
          continue
        }
        if(files.length>=1500||st.size>512*1024||bytes+st.size>8*1024*1024){note('size-limit',true);continue}
        const raw=await readBytes(path,512*1024)
        bytes+=raw.length
        const content=new TextDecoder('utf-8',{fatal:true}).decode(raw)
        if(!content.trim()){note('empty');continue}
        if(content.includes('\0')||secret.test(content)){
          if(!content.includes('\0')&&primary.test(file)&&kind(file)==='client')restricted.push({source:file,kind:'client'})
          note('sensitive-or-binary',true);continue
        }
        if(/\.json$/i.test(file))try{parse(raw)}catch{note('invalid-json',true);continue}
        if(header.test(name)&&!blankForm(content)){note('nonempty-or-unsupported-table',true);continue}
        const category=kind(file)
        // Pin assistant instructions to the source fingerprint, never to product claims.
        const signal=category==='maintenance'?{lines:0,hints:[],truncated:false}:hints(content,file)
        if(header.test(name))signal.hints.push({line:1,kind:'columns',count:content.trimEnd().split(',').length})
        if(signal.truncated)note('hint-limit',true)
        const service=signal.hints.some(h=>h.kind==='http')&&(
          category==='client'&&/\b(?:app|router)\.(?:get|post|put|delete|patch|head|options)\s*\(/i.test(content)||
          category==='source'&&/^\s*@[\w.]+\.(?:route|get|post|put|delete|patch|head|options)\s*\(/im.test(content))
        const visual=category==='client'&&!service?styleEvidence(content,file,sensitive):{}
        const markup=category==='client'&&!service?markupEvidence(content,file):{}
        if(markup.markupLimited)note('markup-limit',true)
        files.push({source:file,kind:service?'service':category,hash:sha(raw),size:raw.length,...signal,...visual,...markup})
      }catch{note('unreadable',true)}
    }
  }
  await walk('')
  const target=choose(files,entry,restricted)
  if(entry&&target.entries.length>1){
    const selected=entry.split(/[?#]/)[0]
    for(const other of target.entries.filter(name=>name!==selected)){
      const dir=other.slice(0,other.lastIndexOf('/')+1)
      for(let i=files.length-1;i>=0;i--){
        if(files[i].source===other||dir&&!selected.startsWith(dir)&&files[i].source.startsWith(dir)){
          files.splice(i,1)
          note('other-entry')
        }
      }
    }
    ensure(files.some(f=>f.source===selected),'Select one of the available entries')
  }
  const status=target.entry?'ready':target.entries.length>1?'choose-entry':'need-requirements'
  const projectId=sha(process.platform==='win32'?root.toLowerCase():root)
  const hash=digest({projectId,files,skipped,issues,target})
  const input=digest({policy,hash,request})
  return {policy,status,projectId,hash,input,action,...target,files,issues,skipped}
}

export function bindFacts(scope,facts){
  ensure(Array.isArray(facts)&&facts.length>0&&facts.length<=1000,'Supply the independent fact inventory')
  publicData(facts)
  const ids=new Set(),groups=new Map(),questions=[],conflicts=[]
  const bound=facts.map(f=>{
    fields(f,'id source line end symbol claim type visual attributes counterexample independent subject value when action effect retain question','fact')
    ensure(isId(f.id)&&!ids.has(f.id),'Duplicate or invalid fact identifier')
    ids.add(f.id)
    text(f.claim,f.id,1600)
    const type=f.type||'current'
    if(f.visual!==undefined){
      ensure(type==='current','Visual annotations must describe current declarations')
      text(f.visual,f.id+'.visual',1400)
    }
    ensure(['current','request','proposal','unknown'].includes(type),'Unknown assertion type')
    const requested=f.source==='@request'
    const record=scope.files.find(row=>row.source===f.source)
    if(requested){
      ensure(type!=='current'&&scope.action.limits.some(s=>s.includes(f.claim)),'A requested fact needs an explicit requirement')
    }else{
      ensure(record&&record.kind!=='maintenance'&&Number.isInteger(f.line)&&f.line>=1&&f.line<=record.lines,'Unverified location for '+f.id)
      if(f.end!==undefined)ensure(Number.isInteger(f.end)&&f.end>=f.line&&f.end<=record.lines,'Invalid source span')
      if(type==='request')ensure(record.kind==='guide','Use the user request or an explicit requirements document')
    }
    for(const k of ['symbol','independent','subject','value','when','action','effect','retain','question'])if(f[k]!==undefined)text(f[k],f.id+'.'+k,600)
    if(type==='unknown')text(f.question,f.id+'.question')
    if(f.question)questions.push({id:f.id,question:f.question})
    if(f.counterexample){
      fields(f.counterexample,'input when then','counterexample')
      for(const k of ['input','when','then'])text(f.counterexample[k],f.id+' counterexample')
    }
    if(f.attributes!==undefined){
      ensure(f.attributes&&typeof f.attributes==='object'&&!Array.isArray(f.attributes),'Attributes must be a record')
      for(const [k,v] of Object.entries(f.attributes))text(v,f.id+'.'+k,1800)
    }
    if(f.subject!==undefined||f.value!==undefined){
      text(f.subject,'subject');text(f.value,'value')
      if(type==='current'){
        const key=digest([f.subject,f.when||''])
        if(!groups.has(key))groups.set(key,[])
        groups.get(key).push({id:f.id,value:f.value})
      }
    }
    return {...f,type,kind:record?.kind||'user',hash:record?.hash||sha(scope.action.request),line:requested?1:f.line}
  })
  for(const group of groups.values())if(new Set(group.map(x=>x.value)).size>1)conflicts.push(group.map(x=>x.id))
  return {facts:bound,questions,conflicts}
}
