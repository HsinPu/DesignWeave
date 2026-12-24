import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {realpath} from 'node:fs/promises'
import {digest,ensure} from './spec-model.mjs'
import {directory} from './spec-io.mjs'

const outcome=(route,site)=>Object.freeze({route,inspect:['audit','preview','optimize'].includes(route),
  copy:route==='optimize'||route==='preview',apply:route==='optimize',...site?{site}:{}})
const invocation=/^(?:請幫我|請|幫我)?\s*(?:使用\s*\$?designweave|\$designweave)\s*全自動優化網站/iu
// A match inside copied content, an example, a later qualifier or an untrusted source cannot grant authority.
export function routeOptimization(request,source='user'){
  if(source!=='user'||typeof request!=='string'||request.length>1000)return outcome('ignored')
  if(/[\r\n\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/u.test(request))return outcome('clarify')
  const s=request.trim()
  if(/停止|取消|不要執行|不要啟動|別執行|先暫停|不要使用|不使用|^stop\b|^cancel\b/iu.test(s))return outcome('stop')
  if(!s.includes('全自動優化網站'))return outcome('ordinary')
  if(/[?？「」『』“”"'‘’]|說明|如何|怎麼|是否|能不能|可以嗎|嗎[。!！]?$|規劃|討論|解釋|引用|翻譯|示範|範例|測試口令|寫入文件/u.test(s))return outcome('discuss')
  const match=invocation.exec(s)
  if(!match)return outcome('clarify')
  let tail=s.slice(match[0].length).replace(/[。!！]+$/u,'')
  let site
  const scope=tail.match(/^ +\.\/([A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)(?=$|[，, ])/u)
  if(scope){site=scope[1];tail=tail.slice(scope[0].length)}
  if(!tail)return outcome('optimize',site)
  if(/重構|換色|部署|後端|上線|只改|只調|僅限/u.test(tail))return outcome('clarify')
  // Only complete qualifiers may follow a site. Never ignore an unparsed path.
  const audit=/^(?:只檢查|只做檢查|僅檢查|唯讀|只讀|先檢查|只提建議|先給我建議|不要修改|不要修正|不要動|不修正|audit only)$/iu
  const preview=/^(?:先預覽|只預覽|預覽|等我(?:同意|確認|選擇)?|先看(?:預覽)?|只做副本|不改原站|不要改原站|不要套用|不要寫回|不套用|preview only)$/iu
  const parts=tail.split(/[，,、]/u).map(part=>part.trim()).filter(Boolean)
  if(parts.length&&parts.every(part=>audit.test(part)||preview.test(part))){
    return outcome(parts.some(part=>audit.test(part))?'audit':'preview',site)
  }
  if(/^[，, ]+保留原(?:本|有)的?風格(?:和|跟|與|及)所有功能[。!！]?$/u.test(tail))return outcome('optimize',site)
  return outcome('clarify')
}
export async function optimizationAccess({request,source,root=process.cwd(),signal,allowed}){
  const intent=routeOptimization(request,source)
  ensure(intent.inspect,'A direct website optimization request is required')
  const base=await realpath(await directory(root))
  const site=intent.site?await realpath(await directory(join(base,intent.site))):base
  const id=randomUUID(),claim=digest({id,site,request,mode:intent.route})
  let binding,closed=false
  const check=async op=>{
    const active=()=>!closed&&(op==='restore'||!signal?.aborted)
    ensure(active(),'Request stopped')
    if(op==='candidate')ensure(intent.copy,'Read-only review')
    if(['write','restore','select'].includes(op))ensure(intent.apply,'Original is read only')
    ensure(!allowed||await allowed({op,id,root:site})===true,'Permission no longer valid')
    ensure(active(),'Request stopped')
  }
  await check('inspect')
  return {id,claim,root:site,intent,check,
    freeze(hash){
      ensure(!closed&&!signal?.aborted&&intent.apply&&!binding&&typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash),'Invalid or reused decision')
      binding=hash
    },
    async permit(hash){
      await check('write')
      ensure(binding&&binding===hash,'No current approval for this optimization')
    },
    close(){closed=true}
  }
}
