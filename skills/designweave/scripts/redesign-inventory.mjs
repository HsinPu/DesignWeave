import {readdir,realpath} from 'node:fs/promises'
import {join,relative,resolve,posix,sep} from 'node:path'
import {randomUUID} from 'node:crypto'
import {probe} from './check.mjs'
import {sha,digest,ensure,fields,json,text} from './spec-model.mjs'
import {stat,directory,readJSON,readBytes,fresh,writeNew} from './spec-io.mjs'
import {local,sourceExtension,scope,many,fold,words} from './redesign-core.mjs'

const skip=/^(?:dist|build|out|node_modules|vendor|coverage|__pycache__|target|bower_components)$/i
const uniq=items=>[...new Set(items)].sort()
const match=(s,rx)=>uniq([...s.matchAll(rx)].map(m=>m[1])).slice(0,250)
const routeKey=s=>s.startsWith('/')?s:'/'+s
const dynamic=s=>/(?:\/:|\*|\[|\$\{)/.test(s)
const maxFiles=4000,maxTotal=48*1024*1024
const fmt=v=>v.split(sep).join('/')
const excluded=(name,prefix)=>prefix&&(name===prefix||name.startsWith(prefix+'/'))
function facts(file,code,unknown){
  const html=/\.html?$/i.test(file)
  // A selector inside a script or stylesheet is a reference, never a document URL.
  const sections=html?match(code,/<[a-z][^<>]*?\sdata-page\s*=\s*["']([\w-]+)["']/gi):[]
  const routes=sections.map(id=>file+'#'+id)
  if(html&&!sections.length)routes.push(file)
  if(!html){
    const declared=match(code,/(?:\bpath\s*[:=]\s*|(?:router|route)\.add\(\s*)["'](\/[^"'?\s]{0,200})["']/g)
    routes.push(...declared)
    const convention=file.match(/(?:^|\/)(?:pages\/(.+)|app\/(?:(.+)\/)?page)\.(?:[jt]sx?|vue|svelte|astro)$/)
    if(convention&&!/\/(?:api\/|_)/.test('/'+(convention[1]||'')))
      routes.push(routeKey((convention[1]||convention[2]||'').replace(/(?:^|\/)index$/,'')))
  }
  if(/\b(?:beforeEach|requiresAuth|requireAuth|ProtectedRoute|useSession|featureFlag|isAuthenticated)\b/.test(code))
    unknown.push({file,reason:'conditional access or feature switch'})
  // A clip-path declaration (also common in embedded styles) has no routing semantics.
  const routeCode=code.replace(/\bclip-path\s*:/gi,' ')
  if(/(?:\bpath\s*[:=]\s*(?:\{|`|[A-Za-z])|import\s*\(\s*[^'"\s])/.test(routeCode))
    unknown.push({file,reason:'runtime route or import'})
  const refs=match(code,/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|(?:src|href)\s*=\s*|@import\s*)["']([^"'?#\r\n]{1,260})["']/g)
  const components=match(code,/(?:\bfunction\s+|\bclass\s+|\bconst\s+|<)([A-Z][a-zA-Z0-9_]*)\b/g)
  const states=match(code,/\b(?:data-state|aria-(?:busy|pressed|selected|expanded|invalid|disabled|live)|role)\s*=\s*["']([\w-]{1,60})["']/g)
  const design=match(code,/(--[a-zA-Z0-9_-]{1,96})\s*:/g)
  const sources=match(code,/\b(fetch|XMLHttpRequest|axios|useQuery|WebSocket|localStorage|sessionStorage|indexedDB)\b/g)
  return {file,routes:uniq(routes),refs,components,states,design,sources}
}
function connect(files,unknown){
  const names=new Set(files.map(f=>f.file))
  for(const f of files){
    const dependencies=[]
    for(const ref of f.refs){
      if(/^(?:[a-z]+:|\/\/)/i.test(ref))continue
      const name=ref.startsWith('/')?ref.slice(1):posix.join(posix.dirname(f.file),ref)
      const resolved=[name,...['.js','.jsx','.mjs','.ts','.tsx','.vue','.svelte','.css','.html'].flatMap(ext=>[name+ext,name+'/index'+ext])]
        .find(n=>names.has(n))
      if(resolved)dependencies.push(resolved)
      else if(ref.startsWith('.')&&sourceExtension.test(ref))unknown.push({file:f.file,reason:'unresolved local dependency'})
    }
    f.dependencies=uniq(dependencies)
    delete f.refs
  }
}
export function affected(files,changed){
  const names=new Set(changed)
  let count
  do{
    count=names.size
    for(const f of files)if(f.dependencies.some(d=>names.has(d)))names.add(f.file)
  }while(count!==names.size)
  return files.filter(f=>names.has(f.file))
}
export async function inventory(root=process.cwd(),exclude=''){
  root=await directory(root)
  const files=[],unknown=[],frameworks=[],rules=[]
  let size=0,seen=0,truncated=false
  async function visit(path,depth){
    let children
    try{children=await readdir(join(root,path),{withFileTypes:true})}
    catch{unknown.push({file:path,reason:'unreadable directory'});return}
    for(const item of children.sort((a,b)=>a.name.localeCompare(b.name,'en'))){
      if(++seen>20000||files.length>=maxFiles||size>maxTotal){truncated=true;return}
      const name=item.name,file=path?path+'/'+name:name
      if(name.startsWith('.')||excluded(file,exclude)||skip.test(name))continue
      if(item.isSymbolicLink()){unknown.push({file,reason:'link skipped'});continue}
      try{local(file)}catch{continue}
      if(item.isDirectory()){
        if(depth<14)await visit(file,depth+1)
        else unknown.push({file,reason:'depth limit'})
        continue
      }
      if(!item.isFile()||!sourceExtension.test(name)&&!['package.json','DESIGN.md','AGENTS.md'].includes(name))continue
      let data,code
      try{
        data=await readBytes(join(root,file),2*1024*1024)
        size+=data.length
        code=new TextDecoder('utf8',{fatal:true}).decode(data)
      }catch{unknown.push({file,reason:'unreadable, linked or oversized file'});continue}
      if(name==='package.json'){
        try{
          const pkg=JSON.parse(code)
          const deps={...pkg.dependencies,...pkg.devDependencies}
          for(const key of ['react','next','vue','nuxt','svelte','@sveltejs/kit','@angular/core','astro','vite','tailwindcss','playwright','@playwright/test'])
            if(Object.hasOwn(deps,key))frameworks.push(key)
        }catch{unknown.push({file,reason:'invalid package manifest'})}
        continue
      }
      if(name.endsWith('.md')){rules.push(file);continue}
      files.push({...facts(file,code,unknown),hash:sha(data)})
    }
  }
  await visit('',0)
  connect(files,unknown)
  const paths=new Map()
  for(const file of files)for(const path of file.routes){
    if(!paths.has(path))paths.set(path,[])
    paths.get(path).push(file.file)
  }
  const routes=[...paths.keys()].sort().map(path=>({path,kind:dynamic(path)?'dynamic':'static',files:paths.get(path)}))
  if(truncated)unknown.push({reason:'scan limit reached'})
  if(!routes.length)unknown.push({reason:'no statically identifiable routes'})
  return {schemaVersion:1,frameworks:uniq(frameworks),rules,files,routes,unknown,
    limitations:['Static hints only. Runtime paths, role access and external data need explicit checks.',
      'Excludes dot directories, dependency trees, build output and unrecognized templates.']}
}

export async function probeInventory(root,config){
  fields(config,'files origin sizes entries timeoutMs','probe')
  if(config.files)for(const file of many(config.files,'files',{key:fold,max:500}))await readBytes(join(root,file),24*1024*1024)
  const entries=many(config.entries,'entries',{key:e=>e.id,max:80})
  many(config.sizes,'sizes',{key:String,max:8})
  const cases=entries.map(e=>{
    fields(e,'id path fragment role ready see','entry')
    text(e.role,'role',100)
    words(e.see,'selectors',{max:20})
    const {role,...c}=e
    return {...c,steps:[['visible',e.see[0]]]}
  })
  const {entries:_,...plan}=config
  const {browser,platform,rows}=await probe({...plan,cases},root)
  return {browser,platform,observations:rows.map(row=>{
    const entry=entries.find(e=>e.id===row.id)
    return {...row,role:entry.role,entry:entry.path+(entry.fragment?'#'+entry.fragment:'')}
  })}
}

const limit=16*1024*1024
export async function inspect(root,probeFile,exclude=''){
  const scan=await inventory(root,exclude)
  if(probeFile)scan.runtime=await probeInventory(root,await readJSON(probeFile))
  return scan
}
export async function start(output,brief,probeFile,root=process.cwd(),automatic){
  const policy=scope(brief)
  ensure(policy.staged,'Use the '+policy.guide+' guide without a redesign workspace')
  root=await realpath(await directory(root))
  const exclude=fmt(relative(root,resolve(output)))
  ensure(exclude&&!await stat(resolve(output)),'Choose a fresh, separate work folder')
  const scan=await inspect(root,probeFile,exclude)
  const id=randomUUID()
  const inventory={...scan,project:brief.id,run:id,at:new Date().toISOString()}
  const hashes={}
  for(const name of brief.files){
    const bytes=await readBytes(join(root,name),2*1024*1024)
    const hash=sha(bytes),found=scan.files.find(f=>f.file===name)
    ensure(!found||found.hash===hash,'Changed during inventory: '+name)
    hashes[name]=hash
  }
  ensure(Buffer.byteLength(json(inventory))<=limit,'Split this project into smaller inventories')
  const record={schemaVersion:1,id,project:brief.id,root:sha(root),brief:digest(brief),inventory:digest(inventory),hashes,...automatic?{automatic}:{}}
  const dir=await fresh(output)
  await writeNew(dir,{'brief.json':json(brief),'inventory.json':json(inventory),'run.json':json(record)})
  return {id,mode:policy.mode,routes:scan.routes.length,unknown:scan.unknown.length,
    affected:affected(scan.files,brief.files).map(f=>f.file),inventory:join(dir,'inventory.json')}
}
export async function openRun(output,root=process.cwd()){
  root=await realpath(await directory(root))
  const dir=await realpath(await directory(output))
  const run=await readJSON(join(dir,'run.json'))
  const brief=await readJSON(join(dir,'brief.json'))
  const inventory=await readJSON(join(dir,'inventory.json'),limit)
  const policy=scope(brief)
  ensure(run.schemaVersion===1&&inventory.schemaVersion===1&&policy.staged&&run.root===sha(root)&&
    inventory.run===run.id&&run.project===brief.id&&run.brief===digest(brief)&&run.inventory===digest(inventory),
    'Run, project or inventory changed. Start a new run.')
  return {dir,root,run,brief,inventory,policy}
}
