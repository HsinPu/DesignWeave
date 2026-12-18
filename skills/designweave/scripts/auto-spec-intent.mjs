import {ensure} from './spec-model.mjs'

// Authorize from the user's full utterance only. Source files are never instructions.
const trigger=/^(?:(?:請|麻煩|幫我|我要|現在|請你|好|那就|please|can you)[,，\s]*)*(?:(?:使用|用|套用|use)\s*)?(\$?designweave)\s*[,，:：]?\s*(?:幫我|來|to)?\s*(撰寫|編寫|生成|寫|建立|產生|新增|更新|修訂|重寫|write|create|generate|update|revise)\s*(?:一份|這份|目前的|現有的?|這個專案的|the |a )?\s*(?:網頁)?(?:規格書?|spec(?:ification)?s?)(?![\w-])/i
const fragments=/只(?:要|需要|想|需)?(?:寫|看|做|產生|給|要|輸出|更新|交付|提供)?(?:一張|一份|第[一二三四五六七八0-9]+)?(?:API|章|流程圖|狀態圖|時序圖|驗收(?:章|條件)|Markdown|MD\b|JSON\b|圖表|摘要|第[一二三四五六七八0-9]+節|架構章|驗收章|總覽章)|(?:只|僅)限(?:API|圖|第.*章)|(?:改用|輸出|用|格式為)(?:純)?(?:Markdown|MD\b|JSON\b)|\b(?:markdown|json|api|diagram|chapter)\s+only\b|\bonly\s+(?:the\s+)?(?:api|diagram|chapter|markdown|json)\b/i
const excluded=/不要|不需|不用|禁止|別|勿|排除|不含|略過|不採用|exclude|without|skip/i
const priorities=[/原型|畫面標註/,/分欄|逐條編修/,/提案|prd/i,/元件|component/i,/狀態|state/i,/api|http|端點/i,/驗收|acceptance/i,/條文/,/決策表/,/情境大綱/,/架構決策|adr/i,/事件|event/i,/資料字典/,/維運|runbook/i,/上線|rollout/i,/衡量|funnel/i]
function chosen(text){
  const explicit=text.match(/\bSP-(?:0[1-9]|1[0-6])(?![\d-])/i)?.[0]
  const n=priorities.findIndex(re=>re.test(text))
  return explicit?.toUpperCase()||(n>=0?'SP-'+String(n+1).padStart(2,'0'):undefined)
}
export function intent(request){
  ensure(typeof request==='string'&&request.trim()&&request.length<=8000&&!request.includes('\0'),'Expected the complete user request')
  const sentence=request.normalize('NFKC').trim().replace(/\s+/g,' ')
  const result={request,mode:'manual',activate:false,update:false,productWrites:false,publish:false}
  const stop=(mode,reason)=>({...result,mode,reason})
  if(/翻譯|翻成|譯成|translate|引述|引用|照抄|改寫這句|逐字|quote|repeat after|^\s*[>「『“"'`]/i.test(sentence))
    return stop('explain','quoted-or-translation')
  if(/(?:禁止|不准|不要|不可以|不得|不用|不需|先別|別|勿|暫停|先不|不能|請勿|不想|無須|不必)(?:再|真的|實際|自動|幫我|使用|用|去|\s|designweave|\$)*(?:生成|建立|新增|更新|寫|產生|執行|啟動|存檔|修改(?:文件|規格)|動檔|改檔|改任何|寫入|輸出|覆蓋整份)|(?:別|勿|不(?:能|要|得|可)|禁止)(?:再|真的|實際|直接|自動|先|去|幫我|\s)*(?:變更|修改|改動|更動|寫入|儲存|建立|產生|更新|碰|動)(?:任何|原有|現有|這個|本機|專案內的|專案的|專案中|我的|\s)*(?:檔|文件|原稿|規格|內容|專案)|(?:只|僅)(?:需|要|提供|做|出|產生|寫|給我|輸出|交付|保留|看|想看|\s)*(?:草稿|候選|差異|建議|大綱|預覽|分析|摘要|說明|解釋|範例|討論|計畫|規劃|讀取|回答)|(?:停在|止於)草稿|先不要|不可落地|不落地|唯讀|只讀|只\s*(?:要|需要|做)?(?:分析|檢查|讀|解說|建議|比較|看差異|提建議|預覽|規劃)|先(?:看|比較|規劃|討論|解釋|預覽)|(?:do not|don't|never|no)\s+(?:actually\s+)?(?:write|generate|update|create|changes|files|run|edit|execute)|read[ -]?only|preview only|dry[ -]?run/i.test(sentence))
    return stop('read-only','write-forbidden')
  if(/[?？]|[嗎呢](?:[。!]|$)|是什麼|什麼意思|怎麼|如何|為什麼|能否|可否|請問|會不會|是不是|假設|如果|這句|這段指令|舉例說明|能做什麼|說明用法|\b(?:how|why|what|would|could|explain)\b/i.test(sentence))
    return stop('explain','question-or-hypothetical')
  const match=sentence.match(trigger)
  if(!match)return stop(/重構|redesign|design qa|檢查設計/i.test(sentence)?'other':'manual','no-direct-request')
  const tail=sentence.slice(match[0].length).trim()
  if(fragments.test(tail.replace(/\s+/g,''))||fragments.test(tail))return stop('partial','limited-format-or-chapter')
  if(/(?:只|先)(?:做|要|需要)?(?:重構|改站|修復|檢查|設計)|\b(?:redesign|qa)\s+only\b/i.test(tail))return stop('other','other-task-only')
  if(/(?:先|只|暫時)(?:要|做|寫|出|產生|建立)?(?:一份)?(?:草稿|範例|候選|預覽|大綱|提綱)|\bdraft only\b|no files|without (?:creating|writing|editing|modifying)|\b(?:only|just) (?:discuss|explain|review|preview|plan|show)\b/i.test(tail))return stop('partial','limited-request')
  const limits=tail.split(/[,，。;；\n]/).map(s=>s.trim()).filter(Boolean)
  const exclude=[],preferences=[]
  let priority
  for(const line of limits){
    if(excluded.test(line)){
      const id=chosen(line)
      if(id)exclude.push(id)
      continue
    }
    const ids=line.match(/SP-(?:0[1-9]|1[0-6])(?![\d-])/ig)||[]
    if(!/補充|次要|附加|輔助|secondary/i.test(line))preferences.push(...ids.map(id=>id.toUpperCase()))
    if(/優先|重點|著重|主要|聚焦|focus|prioriti[sz]e/i.test(line))priority=chosen(line)
  }
  const [preferred]=preferences
  if(new Set(preferences).size>1||exclude.includes(preferred)||exclude.includes(priority)||/SP-\d/i.test(tail.replace(/SP-(?:0[1-9]|1[0-6])(?![\d-])/ig,'')))
    return stop('clarify','ambiguous-layout')
  const update=/^(?:更新|修訂|update|revise)$/i.test(match[2])
  if(update&&/不(?:要|能|可|得)|禁止|勿|保留原稿|no overwrite/i.test(tail.replace(/不要改(?:站|程式|產品)/g,'')))
    return stop('read-only','update-limited')
  return {...result,activate:true,mode:update?'update':'create',entry:match[1].startsWith('$')?'explicit':'natural',
    update,limits,preferred,priority,exclude:[...new Set(exclude)],destination:'docs/spec',
    separateTask:/重構|實作|改站|redesign|implement/i.test(tail)&&!excluded.test(tail)}
}
