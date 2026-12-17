import {join,resolve,dirname,posix} from 'node:path'
import {realpath,mkdtemp,readdir,statfs} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {digest,sha,ensure} from './spec-model.mjs'
import {directory,fresh,readBytes,stat} from './spec-io.mjs'
import {inventory} from './redesign-inventory.mjs'
import {fold,local} from './redesign-core.mjs'
import {separate} from './qa-plan.mjs'
import {mandate,classify} from './auto-intent.mjs'

const run=promisify(execFile)
export async function implementation(){
  const dir=fileURLToPath(new URL('.',import.meta.url))
  const hashes={}
  for(const name of (await readdir(dir)).sort())if(/^[a-z0-9-]+\.mjs$/.test(name))
    hashes[name]=sha(await readBytes(join(dir,name),2*1024*1024))
  return digest(hashes)
}
export async function capacity(path,minimum){
  const {bavail,bsize}=await statfs(path)
  ensure(bavail*bsize>=minimum,'Insufficient space for verification or recovery')
}
export async function clean(root,files){
  for(let p=root;;p=dirname(p)){
    const path=join(p,'.git'),git=await stat(path)
    // Some restricted workspaces expose an empty placeholder above the project.
    // Never ignore an actual repository, worktree file, link or broken project-local marker.
    if(git&&!(p!==root&&git.isDirectory()&&!git.isSymbolicLink()&&!(await readdir(path)).length)){
      const {stdout}=await run('git',['--no-optional-locks','-c','core.fsmonitor=false','--literal-pathspecs',
        'status','--porcelain','--untracked-files=all','--',...files],{cwd:root,timeout:15000,windowsHide:true})
      ensure(!stdout.trim(),'An editable source has uncommitted work')
      return
    }
    if(p===dirname(p))return
  }
}
export async function readTree(root){
  const scan=await inventory(root)
  ensure(!scan.unknown.length&&scan.routes.length&&scan.routes.every(r=>r.kind==='static'&&/\.html?(?:#|$)/i.test(r.path)),
    'Unresolved routes, access conditions or dependencies. Supply a verified isolated frontend.')
  const entries=scan.files.filter(f=>/(^|\/)index\.html?$/i.test(f.file))
  ensure(entries.length===1&& !entries[0].file.includes('/'),'Select the single website directory containing its index.html')
  const paths=scan.files.map(f=>f.file)
  const sources=new Map()
  let size=0
  for(const file of scan.files){
    const body=await readBytes(join(root,file.file),2*1024*1024)
    ensure(sha(body)===file.hash,'Source changed during discovery')
    sources.set(file.file,body)
    size+=body.length
  }
  for(const file of scan.files.filter(f=>/\.html?$|\.css$/i.test(f.file))){
    const code=sources.get(file.file).toString()
    for(const m of code.matchAll(/(?:\bsrc\s*=\s*["']|url\(\s*["']?)([^"'?()#\s]+?\.(?:svg|png|webp|woff2?|jpe?g))(?=["'?#)])/gi)){
      const f=local(m[1].startsWith('/')?m[1].slice(1):posix.join(posix.dirname(file.file),m[1]))
      if(!sources.has(f)){
        const body=await readBytes(join(root,f),24*1024*1024)
        size+=body.length
        sources.set(f,body)
      }
    }
  }
  ensure(size<100*1024*1024&&sources.size<=450,'Split this large project into verifiable sites')
  ensure(new Set([...sources.keys()].map(fold)).size===sources.size,'Duplicate paths')
  const rules={}
  for(const f of [...scan.rules,'package.json','package-lock.json'])if(await stat(join(root,f)))
    rules[f]=sha(await readBytes(join(root,f),8*1024*1024))
  const hashes=Object.fromEntries([...sources].map(([f,b])=>[f,sha(b)]))
  const id=digest({hashes,rules})
  const compiled=paths.some(f=>/\.(?:tsx?|jsx)$/.test(f))
  ensure(paths.every(f=>/\.(?:html?|css|m?js|jsx|tsx?)$/i.test(f)),'Unsupported source needs a host adapter')
  const pages=scan.files.filter(f=>/\.html?$/.test(f.file))
  // A JSX module can import its stylesheet. Follow the module graph, never anchor links to other pages.
  const modules=new Map(scan.files.filter(f=>/\.[jt]sx?$/.test(f.file)).map(f=>[f.file,f.dependencies]))
  if(compiled)for(const page of pages){
    const seen=new Set(page.dependencies)
    for(const name of seen)for(const ref of modules.get(name)||[])seen.add(ref)
    page.dependencies=[...new Set([...page.dependencies,...[...seen].filter(f=>f.endsWith('.css'))])]
  }
  const linked=pages.flatMap(f=>f.dependencies).filter(f=>f.endsWith('.css'))
  const editable=[...new Set(linked.length?linked:pages.filter(f=>/<style[\s>]/i.test(sources.get(f.file).toString())).map(f=>f.file))]
  ensure(editable.length>0&&editable.length<=20,'No unambiguous editable stylesheet')
  return {scan,sources,hashes,rules,id,compiled,editable,pages}
}
export async function fence(ctx,changes={}){
  const tree=await readTree(ctx.root)
  const expected={...ctx.tree.hashes,...changes}
  ensure(digest(tree.rules)===digest(ctx.tree.rules)&&digest(tree.hashes)===digest(expected),
    'The website, route inventory or project rules changed')
  return tree
}
export async function begin(options){
  const base=await realpath(await directory(options.root||process.cwd()))
  const {site}=classify(options.request,options.source)
  const root=site?await realpath(await directory(join(base,site))):base
  const access=mandate(options,root)
  await access.check('inspect')
  ensure(options.synthetic===true,'Verify local synthetic data before running')
  const tree=await readTree(root)
  await clean(root,tree.editable)
  const driverRoot=await realpath(await directory(options.driverRoot||root))
  const dest=resolve(options.work||tmpdir())
  if(options.work)separate(root,dest)
  else ensure(!dest.startsWith(root+'/')&&!dest.startsWith(root+'\\')&&dest!==root,'Set a private workspace')
  const work=options.work?await fresh(dest):await mkdtemp(join(dest,'designweave-'))
  const runtime=await implementation()
  const bytes=[...tree.sources.values()].reduce((n,b)=>n+b.length,0)
  await capacity(root,Math.max(...tree.editable.map(f=>tree.sources.get(f).length)))
  await capacity(work,bytes*2)
  options.onWorkspace?.(work)
  return {root,tree,access,driverRoot,work,runtime,red:join(work,'redesign'),qa:join(work,'qa'),started:Date.now()}
}
