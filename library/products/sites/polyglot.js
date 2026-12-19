const labels=['繁體中文','日本語']
const defaults=terms.map(v=>v.slice())
const singular=['只有 {count} 份檔案。','ファイルは {count} 件だけです。']
const localKey=(l,i)=>'text'+l+i
const testString=(value,source)=>!!value.trim()&&tokens(value)===tokens(source)&&!/[{}]/.test(value.replace(/\{[a-z]+\}/g,''))
const show=(v,count=12)=>v.replaceAll('{name}',()=>$('#user').value||'Mina').replaceAll('{count}',String(count))
let readIndex=-1,exampleCount=1
function fromNative(s){
  s.lang=lang-1;s.row=row
  for(const [i,t] of terms.entries())s[localKey(s.lang,i)]=t[lang+1]
}
function start(){fromNative(draft());open({})}
const diagnostics=place('editor','audit',()=>`<div class="stack"><h3>${labels[lang-1]} · 介面檢查</h3>
  <p>試讀以「小佳」代入。交付測試另以 Mina 與 12 份檔案檢查窄版。原文備援只供預覽。</p>
  <div class="row">${button('check','檢查本語系與單數文案')}${button('missing','試作缺譯版本')}</div>
  ${fields(terms.map(([id,,...v])=>[id,v[lang-1]?'已儲存':'未翻譯']))}</div>`,{
  check:start,missing(){fromNative(draft());open({[localKey(lang-1,row)]:''})}
},{where:'#status',after:true,label:'翻譯交付'})
place('bundle','deliveries',()=>`<div class="stack"><h3>已交付版本</h3>${records().map((s,i)=>`<div class="head">${labels[s.lang]} · v${i+1}
  ${button('preview:'+i,'讀回預覽')}${button('record:'+i,'查看交付檔')}</div>`).join('')||'尚未交付'}${button('check','整理目前語系')}</div>`,{
  check:start,preview(i){readIndex=+i;location.hash='preview'}
},{where:'#json',after:true})
function bundle(s){return {...base.export(s),forms:{'files.count':{one:s['single'+s.lang],other:s[localKey(s.lang,1)]}}}}
const snapshot=place('preview','readback',()=>{
  const r=records()[readIndex]
  if(!r)return actionRow(button('check','檢查窄版'),jump('bundle','所有語系檔'))
  const b=JSON.parse(JSON.stringify(bundle(r)))
  return `<article class="stack">${msg('交付檔 v'+(readIndex+1)+' · '+b.locale,'只讀預覽，和上方編輯中的版本分開。')}
    <div class="row">${[0,1,12].map(n=>button('count:'+n,n+' 份')).join('')}</div>${fields(Object.entries(b.messages).map(([k,v])=>[k,
      show(k==='files.count'?b.forms[k][exampleCount===1?'one':'other']:v,exampleCount)]))}${jump('bundle','回到交付檔')}</article>`
},{check:start,count(i){exampleCount=+i}},{where:'#demo',after:true,label:'已交付版本試讀'})
Object.assign(p,{
  initial:{...base.initial,single0:singular[0],single1:singular[1],text13:terms[3][3]},
  ready(){
    $('#save').addEventListener('click',()=>{if($('#status').textContent.startsWith('已儲存'))draft()[localKey(lang-1,row)]=terms[row][lang+1];diagnostics()})
    for(const id of ['#langs','#lang'])$(id).addEventListener(id==='#langs'?'click':'change',()=>{draft().lang=lang-1;diagnostics()})
    $('#strings').addEventListener('click',()=>{draft().row=row})
    $('#user').addEventListener('input',snapshot)
  },
  draw(s){
    const l=s.lang,value=s[localKey(l,s.row)],original=terms[s.row][1]
    const max=s.width?36:16
    const wide=v=>Array.from(v.replace('{name}','Mina').replace('{count}','12')).reduce((n,c)=>n+(/[ -~]/.test(c)?1:2),0)>max
    return base.draw(s)+panel('files.count · 產品文案分支',area(s,'single'+l,'只有一份（one）',110,2)+
      live(line([['one',s['single'+l].replace('{count}','1')],['other',s[localKey(l,1)].replace('{count}','12')],
        [terms[s.row][0],!value.trim()?'缺譯 · 備援 '+original:wide(value)?'超過建議寬度':'符合建議寬度']]))+
      '<p>此產品針對剛好一份檔案提供獨立的提示。寬度為估算，須核對上方試讀。</p>')
  },
  issue(s){
    const l=s.lang
    for(const [i,v] of terms.entries()){
      const k=localKey(l,i),text=s[k]
      if(testString(text,v[1]))continue
      const suffix=tokens(v[1])
      const repaired=text.trim()&&suffix&&!/[{}]/.test(text)&&text.length<95?text.trim()+' '+suffix:defaults[i][l+2]
      return [labels[l]+' · '+v[0]+' 有缺譯或變數不符。','修正並定位',{row:i,[k]:repaired},k]
    }
    const key='single'+l
    if(!testString(s[key],terms[1][1]))return ['files.count · one 分支缺少 {count}。','恢復單數分支',{row:1,[key]:singular[l]},key]
  },
  save(r){
    display=lang=r.lang+1;row=r.row
    for(const [i,v] of terms.entries())v[lang+1]=r[localKey(r.lang,i)]
    readIndex=records().length;choose()
  },
  export:bundle,
  after:()=>jump('preview','代入並檢查交付檔')+jump('bundle','版本清單'),
  reset(){readIndex=-1;for(const [i,v] of defaults.entries())terms[i]=v.slice();lang=display=1;row=0;choose()}
})
