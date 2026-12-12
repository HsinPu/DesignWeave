import { createHash, randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { readFile,lstat,rename,unlink,writeFile } from 'node:fs/promises'
import { resolve, basename, dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const digest=text=>createHash('sha256').update(text).digest('hex')
function requireSafe(condition,message) {
  if (!condition) throw Error(message+'。只提供建議，不改寫原檔。')
}

function validateHeader(text,root) {
  requireSafe(!/^\s*(?:```|~~~)ya?ml\b/im.test(text),'含內嵌 YAML')
  if(!/^---[ \t]*(?:\r?\n|$)/.test(text)) return
  const match=text.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)
  requireSafe(match,'檔首沒有完整結尾')
  const require=createRequire(join(root,'package.json'))
  let yaml
  try { yaml=require('yaml') } catch { throw Error('讀取 YAML 檔首需要專案提供 yaml 2.x，未寫入') }
  const doc=yaml.parseDocument(match[1],{uniqueKeys:true,schema:'core'})
  requireSafe(!doc.errors.length&&!doc.warnings.length,'無法安全解析 YAML')
  const data=doc.toJS({maxAliasCount:0})
  requireSafe(data?.version==='alpha','未辨認的版本')
  const known=['colors','typography','rounded','spacing','components']
  const all=new Map()
  function add(key,value) {
    requireSafe(!all.has(key),'衝突名稱 '+key)
    all.set(key,value)
    if (value && typeof value==='object') {
      requireSafe(!Array.isArray(value),'不支援清單型變數')
      for (const [k,v] of Object.entries(value)) add(key+'.'+k,v)
    }
  }
  for(const key of known) if(Object.hasOwn(data,key)) add(key,data[key])
  const seen=new Set()
  function follow(key,path) {
    requireSafe(all.has(key),'缺少引用 '+key)
    requireSafe(!path.has(key),'引用循環 '+key)
    if (seen.has(key)) return
    const value=all.get(key)
    if (typeof value==='string' && /[{}]/.test(value)) {
      const ref=value.match(/^\{([^{}]+)\}$/)
      requireSafe(ref,'不支援混合引用')
      follow(ref[1],new Set([...path,key]))
    }
    seen.add(key)
  }
  for(const key of all.keys()) follow(key,new Set())
}

async function readTarget(file) {
  let stat
  try {stat=await lstat(file)} catch(e){if(e.code==='ENOENT') return null; throw e}
  requireSafe(stat.isFile() && !stat.isSymbolicLink() && stat.nlink===1,'請使用獨立的普通檔案')
  const raw=await readFile(file)
  const before=raw.toString('utf8')
  requireSafe(Buffer.from(before).equals(raw)&&!before.includes('\0'),'只接受 UTF-8 文字')
  return {before,mode:stat.mode}
}

export async function update(file,rule,approval) {
  file=resolve(file)
  requireSafe(basename(file)==='DESIGN.md','目標須為 DESIGN.md')
  const fields=['id','scope','rule','source','exceptions']
  requireSafe(rule && typeof rule==='object' && fields.every(k=>typeof rule[k]==='string' &&
    rule[k].trim() && !/[\r\n<>\x00-\x1f]/.test(rule[k])) && Object.keys(rule).length===fields.length &&
    /^[a-z][a-z0-9-]{0,47}$/.test(rule.id),'規則需要唯一 id、範圍、依據及例外')
  const target=await readTarget(file)
  const before=target?.before??''
  const nl=before.includes('\r\n')?'\r\n':'\n'
  validateHeader(before.replace(/^\uFEFF/,''),dirname(file))
  const content=['### '+rule.scope,'',rule.rule,'','- 依據　'+rule.source,'- 例外　'+rule.exceptions].join(nl)
  const start='<!-- designweave:'+rule.id+':'
  const end='<!-- /designweave:'+rule.id+' -->'
  const block=[start+digest(content)+' -->',content,end].join(nl)
  const pos=before.indexOf(start)
  let proposed
  if(pos===-1) {
    requireSafe(!before.includes(end),'找不到起始標記')
    proposed=(before||'# 設計規則')+nl+nl+block+nl
  } else {
    const stop=before.indexOf(end)
    requireSafe(stop>pos&&stop===before.lastIndexOf(end)&&pos===before.lastIndexOf(start),'區塊重複或不完整')
    const [marker,...lines]=before.slice(pos,stop).split(nl)
    const original=lines.slice(0,-1).join(nl)
    requireSafe(marker===start+digest(original)+' -->'&&lines.at(-1)===''&&
      (pos===0||before[pos-1]==='\n') && ['', '\n','\r'].includes(before[stop+end.length]||''),'區塊有人工修改')
    proposed=before.slice(0,pos)+block+before.slice(stop+end.length)
  }
  const token=digest(JSON.stringify([file,target!==null,before,proposed]))
  if (proposed===before) return {status:'unchanged'}
  if (!approval) return {status:'preview',block,token}
  requireSafe(approval===token,'來源或輸入已變更，請重新預覽')
  if (!target) await writeFile(file,proposed,{flag:'wx'})
  else {
    const temp=file+'.'+randomUUID()+'.tmp'
    await writeFile(temp,proposed,{mode:target.mode,flag:'wx'})
    try {
      requireSafe((await readTarget(file))?.before===before,'原檔已變更')
      await rename(temp,file)
    } finally {await unlink(temp).catch(e=>{if(e.code!=='ENOENT') throw e})}
  }
  return {status:'updated',hash:digest(proposed)}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const [file,input,flag,token,...rest]=process.argv.slice(2)
    if(!file||!input||rest.length||(flag!==undefined&&(flag!=='--apply'||!token)))
      throw Error('Usage: node design.mjs DESIGN.md rule.json [--apply preview-id]')
    const rule=JSON.parse((await readFile(input,'utf8')).replace(/^\uFEFF/,''))
    const result=await update(file,rule,token)
    console.log(result.status)
    if(result.block) console.log(result.block,'\n--apply',result.token)
  } catch(e) {console.error(e.message);process.exitCode=2}
}
