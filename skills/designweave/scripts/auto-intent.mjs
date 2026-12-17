// A request is supplied by the host, never read from the site or a saved run.
import {randomUUID} from 'node:crypto'
import {digest,ensure} from './spec-model.mjs'

function mode(route) {
  return {route,choose:route==='automatic'||route==='preview',write:route==='automatic'}
}
export function classify(message,source='user'){
  if(source!=='user'||typeof message!=='string'||message.length>1000)return mode('ignored')
  const s=message.normalize('NFKC').trim().toLowerCase()
  if(!s||/[\r\n\u0000-\u001f\u007f]/u.test(s))return mode('clarify')
  if(/取消|停止|不准|不要使用|不使用|別使用|不要執行|不要啟動|^不要全自動|^不要重構|^stop\b|^cancel\b/.test(s))return mode('stop')
  if(/[?「」『』“”"'`]|說明|如何|怎麼|是否|能不能|可以嗎|嗎$|規劃|解釋|引用|翻譯|^(?:readme|example)\b/.test(s))return mode('discuss')
  if(/只(?:做)?(?:檢查|審查|檢視|看問題)|唯讀|只讀|先檢查|audit only|read.only/.test(s))return mode('audit')
  if(/等我選|我自己選|讓我選|給我選|先比較|先給我|先看方案|保留選擇/.test(s))return mode('compare')
  if(/預覽|不要(?:改|寫|動|套)|別(?:改|動|寫)|不(?:改|寫回|套用|變更)|preview only/.test(s))return mode('preview')
  // No substring match, no borrowed consent, no dropped qualifier.
  if(/^(?:(?:請|幫我|請幫我)\s*)?(?:使用\s*(?:\$?designweave)|\$designweave)\s*全自動重構網站[.!。]*$/u.test(s))return mode('automatic')
  // Preserve path case and spelling. Never interpret punctuation, absolute paths or traversal as scope.
  const scoped=message.trim().match(/^(.+?) +\.\/([A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)$/)
  if(scoped&&!scoped[1].includes('./')&&classify(scoped[1],source).write)
    return {...mode('automatic'),site:scoped[2]}
  return mode(s.includes('全自動')?'clarify':'ordinary')
}

// The session can be closed or narrowed. Its identifier alone never grants a write.
export function mandate({request,source,signal,allowed},root){
  const intent=classify(request,source)
  ensure(intent.write,'Automatic redesign needs a direct user request')
  const id=randomUUID(),claim=digest({id,root,request})
  let state='review',binding
  const check=async op=>{
    const undo=op==='restore'
    ensure(state!=='closed'&&(undo||!signal?.aborted),'Request stopped')
    ensure(!allowed||await allowed({op,id,root})===true,'Permission no longer valid')
    ensure(state!=='closed'&&(undo||!signal?.aborted),'Request stopped')
  }
  return {
    id,claim,check,
    freeze(hash){
      ensure(state==='review'&&typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash),'Invalid or reused selection')
      binding=hash
      state='selected'
    },
    async permit(hash){
      await check('write')
      ensure(state==='selected'&&binding===hash,'No current approval for this selection')
    },
    close(){state='closed'}
  }
}
