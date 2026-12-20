// Compiler input is a virtual tree. Never read project configuration, plugins, module caches or ambient types.
import {join,dirname,relative} from 'node:path'
import {readdir} from 'node:fs/promises'
import {ensure,digest,sha} from './spec-model.mjs'
import {directory,readBytes} from './spec-io.mjs'

async function types(ctx){
  if(ctx.standardLibrary)return ctx.standardLibrary
  const ts=ctx.tree.tools.typescript
  const files=new Map()
  for(const [module,version] of [['@types/react','19.3.0'],['@types/react-dom','19.3.0'],['csstype',null],['typescript',ts.version]]){
    const base=join(ctx.options.parserRoot||ctx.driverRoot,'node_modules',module)
    const info=await readBytes(join(base,'package.json'))
    const pkg=JSON.parse(info)
    ensure(pkg.name===module&&(!version||pkg.version===version),'Missing trusted type library '+module)
    const lib=module==='typescript'
    const folder=await directory(lib?join(base,'lib'):base)
    if(lib)ensure(relative(dirname(ts.getDefaultLibFilePath({})),folder)==='','TypeScript lib path mismatch')
    const prefix=lib?'/compiler/':'/source/node_modules/'+module+'/'
    if(!lib)files.set(prefix+'package.json',info.toString())
    for(const f of (await readdir(folder)).sort()){
      if(!(lib?/^lib\.[a-z0-9.]+\.d\.ts$/:/^[a-z0-9-]+\.d\.ts$/).test(f))continue
      const contents=await readBytes(join(folder,f),5*1024*1024)
      files.set(prefix+f,contents.toString())
    }
  }
  const hash=digest([...files].map(([key,body])=>[key,sha(body)]))
  return ctx.standardLibrary={files,hash}
}
export async function checkTypes(ctx,sources){
  if(![...sources.keys()].some(f=>/\.tsx?$/.test(f)))return {status:'not-applicable'}
  const ts=ctx.tree.tools.typescript
  const library=await types(ctx)
  const data=new Map(library.files)
  const roots=[]
  for(const [key,body] of sources){
    if(!/\.[jt]sx?$/.test(key))continue
    const name='/source/'+key
    if(/\.tsx?$/.test(key))roots.push(name)
    data.set(name,body.toString())
  }
  const options={target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
    jsx:ts.JsxEmit.ReactJSX,lib:['lib.es2023.d.ts','lib.dom.d.ts','lib.dom.iterable.d.ts'],noEmit:true,
    skipLibCheck:true,types:[],strict:true,allowJs:true,noUncheckedSideEffectImports:false}
  const host={
    readFile:file=>data.get(file),
    fileExists:file=>data.has(file),
    getCanonicalFileName:s=>s,
    getDefaultLibFileName:()=>'/compiler/lib.es2023.d.ts',
    getDefaultLibLocation:()=>'/compiler',
    getCurrentDirectory:()=>'/source',
    useCaseSensitiveFileNames:()=>true,
    getNewLine:()=>'\n',
    getSourceFile:(name,target)=>data.has(name)?ts.createSourceFile(name,data.get(name),target,true):undefined,
    writeFile:()=>{throw Error('Unexpected compiler write')}
  }
  const program=ts.createProgram(roots,options,host)
  const errors=ts.getPreEmitDiagnostics(program).filter(d=>d.category===ts.DiagnosticCategory.Error)
  ensure(!errors.length,'Host type check failed '+errors.slice(0,6).map(d=>
    (d.file?.fileName||'')+'@'+(d.start??0)+' TS'+d.code).join(', '))
  return {status:'checked',roots:roots.length,types:library.hash,version:ts.version}
}
