import {join,posix,relative,isAbsolute} from 'node:path'
import {realpath} from 'node:fs/promises'
import {sha,ensure,digest} from './spec-model.mjs'
import {directory,readBytes,stat} from './spec-io.mjs'
import {affected,inventory} from './redesign-inventory.mjs'
import {fold,local} from './redesign-core.mjs'
import {parsers,syntax} from './sr-syntax.mjs'

export async function trustedHost(root,path){
  ensure(path,'Supply a trusted host directory outside the site')
  const host=await realpath(await directory(path))
  const rel=relative(root,host)
  ensure(isAbsolute(rel)||/^\.\.(?:[\\/]|$)/.test(rel),'Tools must come from outside the site')
  return host
}

const unique=items=>[...new Set(items)].sort()
const supported=/\.(?:html?|m?js|jsx|ts|tsx|css)$/i
const media=/\.(?:png|svg|jpe?g|gif|webp|woff2?|ico)$/i
const specFiles=/(?:^|\/)(?:tests?|__tests__|spec|benchmarks?|stories)(?:\/|$)|\.(?:spec|test|stories)\.[^.]+$/
const subpath=(path,from)=>{
  const base=path.split(/[?#]/,1)[0]
  if(!base)return from
  return local(base.startsWith('/')?base.slice(1):posix.join(posix.dirname(from),base))
}
function dep(file,spec,known){
  const prefix=subpath(spec,file)
  const options=[prefix,...['js','jsx','ts','tsx','mjs','css','html'].flatMap(ext=>[prefix+'.'+ext,prefix+'/index.'+ext])]
  return options.find(path=>known.has(path))||prefix
}
export function impact(graph,files){
  const nodes=affected(graph.files,files)
  const reached=new Set(nodes.map(i=>i.file))
  return {files:[...reached].sort(),routes:graph.routes.filter(r=>r.files.some(f=>reached.has(f))).map(r=>r.path)}
}
const probe=/^(?:data:|https?:|\/\/|mailto:|tel:|javascript:|blob:)/i
const dynamic=path=>/\/:|[*[\]{}]/.test(path)
function factList(doc){
  const out=[]
  const add=(kind,name,at,owner)=>out.push({kind,name,at,owner})
  for(const kind of ['events','effects','states','guards','symbols','uses','risks','frames']){
    for(const e of doc[kind]){
      const label=e.name||e.reason||kind
      add(kind,label,e.at,e.owner)
      if(e.handler)out.at(-1).handler=e.handler
      if(e.ids)out.at(-1).ids=e.ids
      if(e.method)out.at(-1).method=e.method
      if(e.url)out.at(-1).endpoint=sha(e.url)
    }
  }
  for(const el of doc.elements)if(/^(?:main|nav|section|header|aside|article|footer|form|table|dialog|button|input|select|textarea|a|h[1-6])$/.test(el.tag))
    add('element',el.tag,el.start,el.owner)
  return out.sort((a,b)=>a.at-b.at).map((e,i)=>({...e,id:'S-'+sha(doc.file+'@'+e.at+'#'+i).slice(0,16)}))
}
export async function structuralTree(input,options={}){
  const root=await realpath(await directory(input))
  const scan=await inventory(root)
  const sources=new Map(),docs=new Map(),unknown=[],files=[],paths=new Map(),rules=new Map()
  const entries=[],checked=new Set()
  const note=(file,reason,at)=>unknown.push({file,reason,...Number.isInteger(at)?{at}:{}})
  let tools
  const location=options.parserRoot||options.driverRoot
  try{tools=await parsers(await trustedHost(root,location))}
  catch{note('','Missing trusted parse5 8.0.1 and TypeScript 6.0.3 host tools')}
  let size=0
  async function load(file,hash,max){
    const data=await readBytes(join(root,local(file)),max)
    if(hash)ensure(sha(data)===hash,'Source changed during scan')
    size+=data.length
    ensure(size<=100*1024*1024&&sources.size<450,'Snapshot budget exceeded')
    return data
  }
  function route(path,file,kind){
    if(!path)return note(file,'Unknown runtime route')
    const item=paths.get(path)??{path,kind:dynamic(path)?'dynamic':kind,files:[]}
    if(!item.files.includes(file))item.files.push(file)
    paths.set(path,item)
  }
  for(const i of scan.unknown)note(i.file||'',i.reason)
  for(const r of scan.routes)for(const file of r.files)if(!specFiles.test(file))route(r.path,file,r.kind)
  const known=new Set(scan.files.map(f=>f.file))
  const extra=new Set()
  for(const f of scan.files){
    const {file}=f
    const kind=specFiles.test(file)?'test':/\.config\.|\.d\.ts$/.test(file)?'config':'app'
    const data=await load(file,f.hash,2*1024*1024)
    if(kind!=='app'){
      rules.set(file,sha(data))
      files.push({file,hash:f.hash,dependencies:f.dependencies,kind,facts:[],consumers:[]})
      continue
    }
    sources.set(file,data)
    const code=new TextDecoder('utf8',{fatal:true,ignoreBOM:true}).decode(data)
    if(file.match(/\.html?$/i))entries.push(file)
    if(!supported.test(file))note(file,'No writable adapter')
    if(/(?:^|\/)(?:pages|app)\/.*\.[jt]sx?$/.test(file)&&/^(?:['"]use server['"]|export (?:async )?function (?:loader|getServerSideProps))/m.test(code))
      note(file,'Server code is outside the frontend')
    let doc
    if(tools&&supported.test(file)){
      try{doc=syntax(tools,file,code);docs.set(file,doc)}
      catch(err){note(file,'Cannot parse source: '+err.message.slice(0,140))}
    }
    const dependencies=new Set(f.dependencies)
    const refs=doc?[...doc.imports]:[]
    if(/\.(?:css|html?)$/.test(file))for(const m of code.matchAll(/(?:url\(\s*["']?|@import\s*["'])([^"'()\s]+)/gi)){
      if(!m[1].startsWith('#')&&!m[1].startsWith('data:'))refs.push({spec:m[1],at:m.index})
    }
    for(const {spec,at} of refs){
      if(!spec){note(file,'Dynamic import',at);continue}
      if(probe.test(spec)){if(!/^data:image\//i.test(spec))note(file,'External resource',at);continue}
      if(!/\.html?$|\.css$/i.test(file)&&!spec.startsWith('.')){
        if(!/^react(?:-dom)?(?:\/client)?$/.test(spec))note(file,'Unresolved package import',at)
        continue
      }
      try{
        const path=dep(file,spec,known)
        if(!known.has(path)){
          if(media.test(path))extra.add(path)
          else note(file,'Missing dependency',at)
        }
        dependencies.add(path)
      }catch{note(file,'Invalid local dependency',at)}
    }
    if(doc){
      for(const x of doc.errors)note(file,x.reason,x.at)
      for(const x of doc.guards)note(file,'Conditional access',x.at)
      for(const x of doc.risks)if(x.reason!=='open shadow')note(file,x.reason,x.at)
      for(const x of doc.routes)route(x.path?.startsWith('#')?file+x.path:x.path,file,x.kind)
      for(const x of doc.links){
        if(!x.path||x.path==='{expression}'){note(file,'Dynamic link',x.at);continue}
        if(probe.test(x.path))continue
        try{
          // JSX links resolve against the document URL, not the module folder.
          const linked=subpath(x.path,/\.html?$/.test(file)?file:'index.html')
          if(known.has(linked)){
            if(linked!==file)dependencies.add(linked)
            if(x.path.includes('#')&&/\.html?$/.test(linked))route(linked+'#'+x.path.split('#').at(-1),linked,'fragment')
          }else if(!media.test(linked))note(file,'Unknown link destination',x.at)
        }catch{note(file,'Invalid link destination',x.at)}
      }
    }
    files.push({file,hash:f.hash,dependencies:unique(dependencies),kind,consumers:[],
      facts:doc?factList(doc):[],fields:doc?.fields??[],roles:doc?.roles??[],variables:f.design})
  }
  for(const name of extra){
    try{sources.set(name,await load(name,null,24*1024*1024))}catch{note(name,'Missing or unsafe media')}
  }
  const ruleNames=unique([...scan.rules,'README.md','package.json','package-lock.json','tsconfig.json','jsconfig.json','yarn.lock','pnpm-lock.yaml'])
  for(const name of ruleNames)if(await stat(join(root,name)))rules.set(name,sha(await load(name,null,8*1024*1024)))
  for(const file of [...sources.keys(),...rules.keys()]){
    const key=fold(file)
    ensure(!checked.has(key),'Ambiguous file names')
    checked.add(key)
  }
  const byName=new Map(files.map(f=>[f.file,f]))
  for(const f of files)for(const dep of f.dependencies)byName.get(dep)?.consumers.push(f.file)
  const hashes=Object.fromEntries([...sources].map(([name,body])=>[name,sha(body)]))
  const contracts=Object.fromEntries(rules)
  const compiled=[...sources.keys()].some(f=>/\.(?:jsx|tsx?)$/.test(f))
  const routes=[...paths.values()].sort((a,b)=>a.path.localeCompare(b.path,'en'))
  for(const r of routes)if(r.kind==='dynamic'||r.path.startsWith('/'))note(r.files[0],'Unbound route '+r.path)
  const starts=entries.filter(s=>/(?:^|\/)index\.html?$/i.test(s))
  if(starts.length!==1||starts[0].includes('/'))note('','Select a single site with a root index.html')
  if(scan.frameworks.some(s=>['vue','nuxt','next','svelte','@angular/core','astro'].includes(s)))note('','Unverified framework runtime')
  const id=digest({hashes,contracts,tools:tools?.versions})
  const graph={schemaVersion:1,root:starts[0]||null,entries,source:id,tools:tools?.versions,contracts,
    framework:compiled?'compiled':'static',routes,files,unknown}
  graph.identity=digest(graph)
  return {root,id,graph,sources,hashes,rules:contracts,compiled,docs,tools,scan}
}

export async function mapSite(root,options={}){
  return (await structuralTree(root,options)).graph
}
