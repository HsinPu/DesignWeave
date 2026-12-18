// Shared source for the offline reference, wire examples and OpenAPI 3.1 export.
import {processLinks} from './spec-process.mjs'
import {anchor,esc,empty,requirementLinks} from './spec-view.mjs'

const media='application/json'
const problem='application/problem+json'
const bodyFields=c=>c.parameters.filter(p=>p.in==='body')
export const exampleOf=items=>Object.fromEntries(items.map(f=>{
  if(!f.fields||f.example===null)return [f.name,f.example]
  const value=exampleOf(f.fields)
  return [f.name,f.type==='array'?[value]:value]
}))
function fieldSchema(f){
  const schema={type:f.nullable?[f.type,'null']:f.type,description:f.rule}
  if(f.type==='array')schema.items=record(f.fields)
  if(f.type==='object')return {...record(f.fields),...schema}
  if(f.min!==undefined)schema.minimum=f.min
  if(f.max!==undefined)schema.maximum=f.max
  if(f.options)schema.enum=f.nullable?[...f.options,null]:f.options
  return schema
}
export function record(fields){
  return {type:'object',additionalProperties:false,required:fields.filter(f=>f.required).map(f=>f.name),
    properties:Object.fromEntries(fields.map(f=>[f.name,fieldSchema(f)]))}
}
const payload=items=>({[media]:{schema:record(items),example:exampleOf(items)}})
function problemResponse(failures,example){
  const {status}=failures[0]
  const codes=failures.map(f=>f.code)
  const schema={type:'object',required:['type','title','status','code','detail'],properties:{
    type:{type:'string',format:'uri'},title:{type:'string'},status:{type:'integer',const:status},
    code:{type:'string',enum:codes},detail:{type:'string'}
  }}
  if(failures.some(f=>f.instance)){
    schema.properties.instance={type:'string',format:'uri-reference'}
    if(failures.every(f=>f.instance))schema.required.push('instance')
  }
  const examples=Object.fromEntries(failures.map(f=>[f.code,{summary:f.when,description:f.recover,value:{
    type:f.type||'urn:designweave:problem:'+f.code.toLowerCase().replaceAll('_','-'),
    title:f.when,status,code:f.code,detail:f.recover,...(f.instance?{instance:f.instance}:{})
  }}]))
  const response={description:failures.map(f=>f.code+' · '+f.when).join('\n'),content:{[problem]:{schema,examples}}}
  if(example&&status===401)response.headers={'WWW-Authenticate':{description:'登入驗證方式',schema:{type:'string'},example:'Bearer'}}
  if(example&&status===429)response.headers={'Retry-After':{description:'最短等待秒數',schema:{type:'integer',minimum:0},example:30}}
  return response
}
function operation(a,example){
  const c=a.contract
  const parameters=c.parameters.filter(f=>f.in!=='body').map(f=>({
    name:f.name,in:f.in,required:f.required,description:f.rule,schema:fieldSchema(f),example:f.example
  }))
  const answers={[c.status]:{description:a.title,content:payload(c.returns)}}
  for(const status of new Set(c.failures.map(f=>f.status))){
    answers[status]=problemResponse(c.failures.filter(f=>f.status===status),example)
  }
  const out={operationId:a.id,summary:a.title,description:c.access+'\n\n'+c.retry,parameters,
    security:c.auth==='bearer'?[{bearerAuth:[]}]:[],responses:answers,'x-requirements':c.requirements}
  const body=bodyFields(c)
  if(body.length)out.requestBody={required:body.some(f=>f.required),content:payload(body)}
  return out
}
// Only authored contracts can be exported. Free text stays visible in the chapter.
export function openAPI(s){
  const paths={}
  const spec={openapi:'3.1.1',info:{title:s.title,version:s.version,description:s.summary},paths}
  for(const a of s.api)if(a.contract){
    if(a.contract.auth==='bearer')spec.components={securitySchemes:{bearerAuth:{type:'http',scheme:'bearer'}}}
    const route=paths[a.path]??={}
    route[a.method.toLowerCase()]=operation(a,s.example)
  }
  return spec
}

function requestExample(a,op){
  let path=a.path
  const query=new URLSearchParams()
  const headers=['Accept: application/json, application/problem+json']
  if(op.security.length)headers.push('Authorization: Bearer <token>')
  for(const p of op.parameters){
    if(p.in==='path')path=path.replace('{'+p.name+'}',encodeURIComponent(p.example))
    if(p.in==='query')query.append(p.name,p.example)
    if(p.in==='header')headers.push(p.name+': '+p.example)
  }
  if(query.size)path+='?'+query
  const body=op.requestBody?.content[media].example
  if(body)headers.push('Content-Type: '+media)
  return [a.method+' '+path,...headers].join('\n')+(body?'\n\n'+JSON.stringify(body,null,2):'')
}
function responseExample(op,status,code){
  const answer=op.responses[status],type=code?problem:media
  const item=answer.content[type]
  const headers=Object.entries(answer.headers||{}).map(([key,v])=>key+': '+v.example)
  const value=code?item.examples[code].value:item.example
  return [status,'Content-Type: '+type,...headers].join('\n')+'\n\n'+JSON.stringify(value,null,2)
}
const constraints=f=>[
  f.options?.map(v=>JSON.stringify(v)).join(' | '),
  f.min!==undefined?'≥ '+f.min:'',f.max!==undefined?'≤ '+f.max:'',f.nullable?'可為 null':''
].filter(Boolean).join(' · ')

function fieldRows(items,prefix=''){
  return items.map(f=>{
    const rule=constraints(f)
    return `<tr class="api-field"><th scope="row"><code>${esc(prefix+f.name)}</code>${f.in?'<small>'+f.in+'</small>':''}</th>
      <td><code>${f.type==='array'?'object[]':f.type}</code><small>${f.required?'必要':'選填'}</small></td>
      <td>${esc(f.rule)}${rule?'<code class="constraints">'+esc(rule)+'</code>':''}</td></tr>`+
      (f.fields?fieldRows(f.fields,prefix+f.name+(f.type==='array'?'[].':'.')):'')
  }).join('')
}
function fieldTable(items,name){
  return items.length?`<table class="fields"><caption>${name}</caption><thead><tr>
    <th scope="col">欄位</th><th scope="col">型別</th><th scope="col">規則與限制</th>
    </tr></thead><tbody>${fieldRows(items)}</tbody></table>`:`<p class="muted">無額外請求參數。</p>`
}
// Colour only known delimiters, headers and property names. Escape all author content first.
function highlight(content){
  return esc(content).split('\n').map(line=>line
    .replace(/^([a-zA-Z-]+:|(?:GET|PUT|DELETE|POST|PATCH|[245]\d{2})\b)/,'<span class="code-key">$1</span>')
    .replace(/^(\s*)(&quot;[a-zA-Z_][a-zA-Z0-9_-]*&quot;):/,'$1<span class="code-key">$2</span>:')
    .replace(/(: )(-?[0-9][0-9.eE+-]*|true|false|null)(,?)$/,'$1<span class="code-number">$2</span>$3')
  ).join('\n')
}
const codeSample=(content,label)=>`<div class="sample"><div class="sample-top">${label}<button type="button" data-copy>複製</button></div><pre><code>${highlight(content)}</code></pre></div>`
function samples(a,op){
  const c=a.contract,variants=[{status:c.status},...c.failures]
  const option=v=>v.status+' · '+(v.code||'成功')
  return `<div class="samples">
    ${codeSample(requestExample(a,op),'<b>請求範例</b>')}
    <label class="response-picker">回應範例<select data-response>${variants.map(v=>'<option>'+option(v)+'</option>').join('')}</select></label>
    ${variants.map((v,i)=>`<div data-variant="${i}"${i?' id="'+a.id+'-'+v.code+'" hidden':''}>${codeSample(responseExample(op,v.status,v.code),'<b>'+option(v)+'</b>')}
      ${v.code?'<p class="example-note"><b>'+esc(v.when)+'</b>　'+esc(v.recover)+'</p>':''}</div>`).join('')}
    <span class="meta" role="status" data-copy-status></span>
  </div>`
}
function documented(s,a,op){
  const c=a.contract
  const cases=s.acceptance.filter(item=>item.api===a.id)
  const failures=c.failures.map((f,i)=>`<tr><th scope="row"><button type="button" data-error="${i+1}" aria-label="查看 ${f.status} ${f.code} 回應">${f.status}</button>
    <code>${f.code}</code></th><td>${esc(f.when)}</td><td>${esc(f.recover)}
      ${cases.filter(item=>item.error===f.code).map(item=>anchor('acceptance',item.id)).join(' ')}</td></tr>`).join('')
  return `<div class="op-policy"><strong>${c.auth==='bearer'?'Bearer':'免登入'}</strong><span>${esc(c.access)}</span><strong>重送</strong><span>${esc(c.retry)}</span></div>
    <div class="op-split"><div class="op-tables">${fieldTable(c.parameters,'請求參數')}
    ${fieldTable(c.returns,'成功回應　'+c.status+' · application/json')}</div>${samples(a,op)}</div>
    <table class="failures"><caption>例外處理　·　application/problem+json</caption>
    <thead><tr><th scope="col">狀態與代碼</th><th scope="col">觸發條件</th><th scope="col">介面處置與恢復</th></tr></thead>
    <tbody>${failures}</tbody></table>
    <div class="chips op-links"><b>對應需求</b>${requirementLinks(c)}
      ${cases.length?'<b>驗收</b>'+cases.map(item=>anchor('acceptance',item.id)).join(''):''}<a href="#_operations">回端點索引 ↑</a></div>`
}

function plain(a){
  return `<div class="grid"><div><h3>請求範例</h3><pre>${esc(a.request)}</pre></div>
    <div><h3>成功回應</h3><pre>${esc(a.response)}</pre></div></div><p class="notice">${esc(a.errors)}</p>`
}
const method=a=>`<span class="tag ${a.method}">${a.method}</span><code>${esc(a.path)}</code>`
export function api(s){
  if(!s.api.length)return empty('API')
  const spec=openAPI(s),count=s.api.filter(a=>a.contract).length
  const source=JSON.stringify(spec).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
  const download=count?`<button type="button" data-oas="${s.id}">匯出 OpenAPI 3.1${count!==s.api.length?'（僅含 '+count+' 個結構化端點）':''} ↓</button>
    <script type="application/json" data-openapi>${source}</script>`:''
  const notes=count?`<details class="op-notes"><summary>共用格式與例外欄位</summary>
    <dl class="facts">
      <dt>編碼</dt><dd>範例使用相對路徑。查詢值以 UTF-8 編碼，JSON 鍵名區分大小寫。選填欄位可省略，只有標示可為 null 的欄位能傳入 null。</dd>
      <dt>成功</dt><dd>以 HTTP 狀態與 application/json 本文為準。物件陣列只示範其中一筆，實際筆數依該欄規則。</dd>
      <dt>失敗</dt><dd>application/problem+json 的 type 是問題類型 URI，title 摘要原因，status 對應 HTTP 狀態，detail 提供本次處置指引。程式以 code 判斷分支，不解析提示文字。</dd>
      <dt>傳輸中斷</dt><dd>未收到回應時，寫入結果仍待確認。依該端點的重送規則處理，不把斷線解讀為交易失敗。</dd>
    </dl></details>`:''
  return `<section data-operations id="_operations">
    <div class="op-top"><h2>端點索引 <span class="mono">${s.api.length}</span></h2>${download}</div>
    <nav aria-label="API 端點">${s.api.map(a=>`<a href="#${a.id}">${method(a)}<span>${esc(a.title)}</span></a>`).join('')}</nav>${notes}</section>
    ${s.api.map(a=>`<article class="panel api" id="${a.id}">
      <div class="endpoint"><span class="id">${a.id}</span><h2>${esc(a.title)}</h2>${method(a)}</div>
      ${a.contract?documented(s,a,spec.paths[a.path][a.method.toLowerCase()]):plain(a)}${processLinks(s,a)}</article>`).join('')}`
}

export function contractBrowser(){
  const exportButton=document.querySelector('[data-oas]')
  if(!exportButton)return
  exportButton.onclick=()=>{
    const source=JSON.parse(document.querySelector('[data-openapi]').textContent)
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(source,null,2)+'\n'],{type:'application/json'}))
    link.download=exportButton.dataset.oas+'-openapi.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1500)
  }
  for(const op of document.querySelectorAll('article.api')){
    const picker=op.querySelector('[data-response]')
    if(!picker)continue
    const variants=[...op.querySelectorAll('[data-variant]')]
    const status=op.querySelector('[data-copy-status]')
    const choose=()=>{
      for(const panel of variants)panel.hidden=Number(panel.dataset.variant)!==picker.selectedIndex
      status.textContent=''
    }
    picker.onchange=choose
    for(const error of op.querySelectorAll('[data-error]'))error.onclick=()=>{
      picker.selectedIndex=Number(error.dataset.error)
      choose()
      picker.focus({preventScroll:true})
      picker.scrollIntoView({block:'center'})
    }
    function follow(){
      const row=document.getElementById(location.hash.slice(1))
      if(!row||!variants.includes(row))return
      picker.selectedIndex=Number(row.dataset.variant)
      choose()
      picker.scrollIntoView({block:'center'})
    }
    addEventListener('hashchange',follow)
    follow()
    for(const button of op.querySelectorAll('[data-copy]'))button.onclick=async()=>{
      const code=button.closest('.sample').querySelector('code')
      try{
        await navigator.clipboard.writeText(code.textContent)
        status.textContent='已複製'+button.previousElementSibling.textContent+'。'
      }catch{
        const range=document.createRange()
        range.selectNodeContents(code)
        const selection=window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        status.textContent='已選取內容，請用系統複製指令。'
      }
    }
    addEventListener('beforeprint',()=>{for(const panel of variants)panel.hidden=false})
    addEventListener('afterprint',choose)
  }
}
