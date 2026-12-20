// Trusted host tools only. Parse inert strings without importing the site, its plugins or its config.
import {createRequire} from 'node:module'
import {join,relative,isAbsolute} from 'node:path'
import {realpath} from 'node:fs/promises'
import {ensure,sha} from './spec-model.mjs'
import {directory,readBytes} from './spec-io.mjs'

export async function parsers(root){
  ensure(root,'Specify a trusted parser installation')
  const base=await realpath(await directory(root))
  const names={parse5:'8.0.1',typescript:'6.0.3'}
  const require=createRequire(join(base,'package.json'))
  const tools={},versions={}
  for(const [name,version] of Object.entries(names)){
    const folder=join(base,'node_modules',name)
    const meta=JSON.parse(await readBytes(join(folder,'package.json')))
    const target=await realpath(require.resolve(name))
    const path=relative(folder,target)
    ensure(path&&!isAbsolute(path)&&!path.startsWith('..')&&meta.name===name&&meta.version===version,
      'Use pinned '+name+' '+version+' from the trusted tool directory')
    versions[name]={version,entry:sha(await readBytes(target,16*1024*1024))}
    tools[name]=require(target)
  }
  return {...tools,versions}
}
const key=/^(?:id|class(?:name)?|role|type|name|href|src|for|htmlfor|form|method|action|disabled|hidden|tabindex|key|path|to|aria-[\w-]+|data-[\w-]+|on[\w-]+)$/i
const field=/^(?:key|id|sku|uid|time|timestamp|price|total|amount|quantity|count|state|status|role|unit|health|name|value|.*(?:Id|ID|Key|At|_id))$/
const named=s=>typeof s==='string'&&/^[\p{L}_$][\p{L}\p{N}_$.-]{0,79}$/u.test(s)
const cleanPath=s=>s?.split(/[?#]/,1)[0]?.slice(0,180)
const uniq=a=>[...new Set(a)].sort()
function node(doc,source,tag,attrs,parent,start,openEnd,closeStart,end,kind,owner){
  ensure(doc.elements.length<12000,'Element budget exceeded')
  const index=doc.elements.length
  const entry={index,parent,tag,kind,owner,start,openEnd,closeStart,end,attrs,children:[],hash:sha(source.slice(start,end))}
  if(parent!=null)doc.elements[parent].children.push(index)
  doc.elements.push(entry)
  const at={at:start,element:index,owner}
  if(attrs.role)doc.roles.push(attrs.role)
  if(attrs['data-page'])doc.routes.push({...at,path:'#'+attrs['data-page'],kind:'panel'})
  if(tag==='Route'||tag==='route')doc.routes.push({...at,path:attrs.path||null,kind:'route'})
  if(tag==='form')doc.effects.push({...at,name:'form',method:(attrs.method||'get').toUpperCase(),url:cleanPath(attrs.action)})
  if(tag==='input'&&['file','password'].includes(attrs.type))doc.risks.push({...at,reason:'private control'})
  if(tag==='iframe')doc.frames.push({...at,src:attrs.src})
  if(['a','area','Link','NavLink'].includes(tag))doc.links.push({...at,path:attrs.href||attrs.to||null})
  if(/^[A-Z]/.test(tag))doc.uses.push({...at,name:tag})
  for(const [name,value] of Object.entries(attrs)){
    if(/^on/i.test(name))doc.events.push({...at,name:name.slice(2).toLowerCase(),handler:named(value)?value:null})
    if(name==='key'||name.startsWith('data-'))doc.fields.push(name)
    if(name==='name'&&named(value)&&/^(input|select|textarea)$/.test(tag))doc.fields.push(value)
    if(/^aria-/.test(name))doc.states.push({...at,name})
  }
  return entry
}
function javascript(doc,tools,source,code,offset,lang){
  const t=tools.typescript
  const file=t.createSourceFile('snapshot.'+lang,code,t.ScriptTarget.Latest,true,
    ({jsx:t.ScriptKind.JSX,tsx:t.ScriptKind.TSX,ts:t.ScriptKind.TS,js:t.ScriptKind.JS})[lang]??t.ScriptKind.JS)
  for(const d of file.parseDiagnostics)doc.errors.push({reason:'syntax '+d.code,at:offset+d.start})
  const text=n=>n?.getText(file)
  const literal=n=>n&&t.isStringLiteralLike(n)?n.text:undefined
  const symbol=n=>named(text(n))?text(n):undefined
  const ref=(n,at)=>doc.imports.push({spec:literal(n)??null,at})
  let visited=0
  function visit(n,parent=null,owner='document',depth=0){
    ensure(++visited<=120000&&depth<400,'Syntax budget exceeded')
    const at=offset+n.getStart(file)
    if(t.isImportDeclaration(n)||t.isExportDeclaration(n)&&n.moduleSpecifier)ref(n.moduleSpecifier,at)
    if(t.isFunctionLike(n)||t.isClassDeclaration(n)){
      const name=symbol(n.name)||symbol(n.parent?.name)
      if(name){
        owner=name
        doc.symbols.push({name,at,end:offset+n.end,kind:/^[A-Z]/.test(name)?'component':'handler'})
      }
    }
    if(t.isPropertyAccessExpression(n)||t.isPropertyAssignment(n)||t.isPropertySignature(n)||t.isShorthandPropertyAssignment(n)){
      const name=symbol(n.name)||literal(n.name)
      if(named(name)&&(field.test(name)||!t.isPropertyAccessExpression(n)||n.expression?.name?.text==='dataset')&&
        !(t.isCallExpression(n.parent)&&n.parent.expression===n))doc.fields.push(name)
      if(name==='path'&&t.isPropertyAssignment(n))doc.routes.push({at,kind:'route',path:literal(n.initializer)||null,owner})
      if(['requiresAuth','isAuthenticated','permission','permissions','role'].includes(name))doc.guards.push({name,at,owner})
    }
    if(t.isCallExpression(n)||t.isNewExpression(n)){
      const fn=text(n.expression),name=fn?.split('.').at(-1),args=n.arguments||[]
      if(fn==='import'||fn==='require')ref(args[0],at)
      if(name==='addEventListener')doc.events.push({at,name:literal(args[0])||'dynamic',handler:symbol(args[1])||null,owner})
      if(name==='attachShadow')doc.risks.push({at,owner,reason:/\bmode\s*:\s*['"]open['"]/.test(text(args[0])||'')?'open shadow':'unknown shadow'})
      if(/^use(?:State|Reducer|Effect|LayoutEffect|Context|Ref)$/.test(name)){
        const names=n.parent?.name
        const ids=names&&t.isArrayBindingPattern(names)?names.elements.map(e=>symbol(e.name)).filter(Boolean):[symbol(names)].filter(Boolean)
        doc.states.push({at,owner,name,ids})
      }
      if(/^(?:useSession|requiresAuth|requireAuth|usePermissions|isAuthenticated)$/.test(name))doc.guards.push({at,owner,name})
      if(/^(?:navigate|pushState|replaceState)$/.test(name))
        doc.routes.push({at,kind:'navigation',path:literal(args[name==='navigate'?0:2])||null,owner})
      if(name==='fetch'||/^(?:axios(\.|$)|navigator\.sendBeacon|XMLHttpRequest|WebSocket|EventSource|.*Storage\.|indexedDB\.)/.test(fn)){
        const method=/\bmethod\s*:\s*['"](\w+)['"]/i.exec(text(args[1])||'')?.[1]
        doc.effects.push({at,name,owner,method:method?.toUpperCase()||(!args[1]&&name==='fetch'?'GET':'unknown'),url:cleanPath(literal(args[0]))})
      }
    }
    if(t.isBinaryExpression(n)&&n.operatorToken.kind===t.SyntaxKind.EqualsToken){
      const name=symbol(n.left.name)
      if(/^on/.test(name))doc.events.push({at,name:name.slice(2),owner,handler:symbol(n.right)||null})
      if(['innerHTML','outerHTML','textContent','disabled','value','hidden'].includes(name))
        doc.states.push({at,name,owner})
    }
    if(t.isJsxElement(n)||t.isJsxSelfClosingElement(n)){
      const open=n.openingElement||n,attrs=Object.create(null)
      for(const a of open.attributes.properties){
        if(t.isJsxSpreadAttribute(a)){attrs.spread=true;continue}
        const name=text(a.name)
        if(!key.test(name))continue
        const v=a.initializer
        attrs[name.toLowerCase()]=!v?'':literal(v)??literal(v.expression)??symbol(v.expression)??'{expression}'
      }
      const entry=node(doc,source,text(open.tagName),attrs,parent,at,offset+open.end,
        n.closingElement?offset+n.closingElement.getStart(file):null,offset+n.end,'jsx',owner)
      entry.direct=!!n.openingElement
      entry.parts=[]
      for(const child of n.children||[]){
        if(!t.isJsxText(child)||child.text.trim()){
          const direct=t.isJsxElement(child)||t.isJsxSelfClosingElement(child)
          entry.parts.push({start:offset+child.getStart(file),end:offset+child.end,
            tag:direct?text((child.openingElement||child).tagName):null,expression:t.isJsxExpression(child)})
        }
        if(!t.isJsxElement(child)&&!t.isJsxSelfClosingElement(child)&&(!t.isJsxText(child)||child.text.trim()))entry.direct=false
        visit(child,entry.index,owner,depth+1)
      }
      t.forEachChild(open.attributes,k=>visit(k,entry.index,owner,depth+1))
      return
    }
    t.forEachChild(n,c=>visit(c,parent,owner,depth+1))
  }
  visit(file)
}
export function syntax(tools,file,source){
  const doc={file,hash:sha(source),elements:[],links:[],imports:[],symbols:[],uses:[],events:[],fields:[],
    effects:[],roles:[],routes:[],states:[],frames:[],risks:[],guards:[],errors:[]}
  if(/\.html?$/i.test(file)){
    const tree=tools.parse5.parse(source,{sourceCodeLocationInfo:true,onParseError:e=>{
      if(!['missing-doctype','non-conforming-doctype'].includes(e.code))doc.errors.push({at:e.startOffset,reason:e.code})
    }})
    function walk(n,parent=null,depth=0){
      ensure(depth<400,'HTML depth limit')
      const loc=n.sourceCodeLocation,tag=n.tagName
      if(tag&&loc?.startTag){
        const attrs=Object.fromEntries(n.attrs.filter(a=>key.test(a.name)).map(a=>[a.name,a.value]))
        const entry=node(doc,source,tag,attrs,parent,loc.startOffset,loc.startTag.endOffset,
          loc.endTag?.startOffset??null,loc.endOffset,'html','document')
        entry.direct=!!loc.endTag&&n.childNodes.every(c=>c.tagName||c.nodeName==='#text'&&!c.value.trim())
        parent=entry.index
        if(['script','link','img','source','iframe'].includes(tag)){
          const spec=tag==='link'?attrs.href:attrs.src
          if(spec)doc.imports.push({spec,at:loc.startOffset})
        }
        if(tag==='script'&&!attrs.src&&(!attrs.type||/^(?:module|(?:application|text)\/javascript)$/i.test(attrs.type)))
          javascript(doc,tools,source,source.slice(entry.openEnd,entry.closeStart??entry.end),entry.openEnd,'js')
        if(tag==='template'||n.attrs.some(a=>a.name==='shadowrootmode'&&a.value==='closed'))
          doc.risks.push({at:entry.start,reason:'inert or encapsulated content'})
      }
      for(const c of n.childNodes||[])walk(c,parent,depth+1)
    }
    walk(tree)
  }else if(/\.[cm]?[jt]sx?$/i.test(file))javascript(doc,tools,source,source,0,file.split('.').at(-1).replace(/^[mc]/,''))
  doc.fields=uniq(doc.fields)
  doc.roles=uniq(doc.roles)
  return doc
}
