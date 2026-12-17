import {createRequire} from 'node:module'
import {join,posix} from 'node:path'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {digest,sha,ensure} from './spec-model.mjs'
import {local} from './redesign-core.mjs'

// Only the host's trusted compiler and React packages. No project commands or config plugins.
async function bundle(ctx,files,entry){
  const require=createRequire(join(ctx.toolchain,'package.json'))
  const {build}=require('esbuild')
  const result=await build({
    entryPoints:['./'+entry],bundle:true,write:false,logLevel:'silent',platform:'browser',
    minify:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
    plugins:[{name:'snapshot',setup(api){
      api.onResolve({filter:/.*/},args=>{
        if(args.namespace==='file')return
        if(/^react(?:\/jsx(?:-dev)?-runtime)?$|^react-dom(?:\/client)?$/.test(args.path))
          return {path:require.resolve(args.path)}
        ensure(args.path.startsWith('.'),'Unsupported module in local build')
        const base=local(posix.join(posix.dirname(args.importer||'.'),args.path))
        const path=[base,...['jsx','tsx','js','ts'].map(ext=>base+'.'+ext)].find(p=>files.has(p))
        ensure(path&&/\.[jt]sx?$/.test(path),'Unsupported local dependency')
        return {path,namespace:'snapshot'}
      })
      api.onLoad({filter:/.*/,namespace:'snapshot'},({path})=>({
        contents:files.get(path),loader:posix.extname(path).slice(1)
      }))
    }}]
  })
  ensure(result.outputFiles.length===1,'Expected one local browser bundle')
  return Buffer.from(result.outputFiles[0].contents)
}
export async function render(ctx,sources){
  if(!ctx.tree.compiled)return {assets:sources}
  const assets=new Map(sources),build={}
  const set=(url,data)=>{
    const key='dist/'+local(url)
    ensure(!assets.has(key),'Duplicate build path')
    build['/'+url]=key
    assets.set(key,data)
  }
  let compiled=0
  for(const [file,body] of sources){
    if(/\.html?$/.test(file)){
      let html=body.toString()
      for(const match of html.matchAll(/<script\b[^>]*?\bsrc=["']([^"']+\.(?:jsx|tsx?|js))["'][^>]*>\s*<\/script>/gi)){
        const entry=local(posix.join(posix.dirname(file),match[1]))
        ensure(sources.has(entry),'Missing entry')
        const name='dw-app-'+(compiled++)+'.js'
        set(name,await bundle(ctx,sources,entry))
        html=html.replace(match[0],match[0].replace(match[1],'/'+name))
      }
      set(file,Buffer.from(html))
    }else if(!/\.[jt]sx?$/.test(file))set(file,body)
  }
  ensure(compiled>0,'Missing compiled entry')
  return {assets,build}
}
export const buildId=view=>digest(Object.fromEntries(Object.entries(view.build||{}).map(([k,v])=>[k,sha(view.assets.get(v))])))
export async function serve(ctx,view,port=0){
  if(!view.build)return
  const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png',webp:'image/webp',woff2:'font/woff2'}
  let current=view
  const server=createServer((req,res)=>{
    const name=current.build[req.url.split('?')[0]]
    const data=current.assets.get(name)
    if(!data||!['GET','HEAD'].includes(req.method))return res.writeHead(404).end()
    res.writeHead(200,{'content-type':types[name.split('.').at(-1)]||'application/octet-stream','cache-control':'no-store'})
    res.end(data)
  })
  server.listen(port,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  const service={origin,replace(next){ensure(digest(next.build)===digest(view.build),'Changed build map');current=next},
    close(){server.closeAllConnections();return new Promise(done=>server.close(done))}}
  ctx.servers.push(service)
  return service
}
export async function dispose(ctx){
  ctx.access.close()
  await Promise.all(ctx.servers.splice(0).map(s=>s.close()))
}
