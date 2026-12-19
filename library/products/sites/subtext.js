const {vttTime,cueText,count,subs,plate}=base
const speakers=['旁白','工匠','旁白','工匠']
let published=null
function slices(s){
  return subs(s).flatMap((c,i)=>{
    const mid=s['split'+i]
    const part=(zh,en,start,end)=>({zh:zh.trim(),en:en.trim(),start,end,i,
      zc:round(count(zh)/Math.max(.01,end-start)),ec:round(count(en)/Math.max(.01,end-start))})
    if(!mid)return part(c.zh,c.en,c.start,c.end)
    const duration=c.duration/2,words=c.en.split(/\s+/)
    const cut=clamp(s['zhCut'+i],1,[...c.zh].length-1)
    const pivot=clamp(s['enCut'+i],1,words.length-1)
    return [part([...c.zh].slice(0,cut).join(''),words.slice(0,pivot).join(' '),c.start,c.start+duration),
      part([...c.zh].slice(cut).join(''),words.slice(pivot).join(' '),c.start+duration,c.end)]
  })
}
const show=(s,v)=>s.lang===1?v.zh:s.lang===2?v.en:v.zh+'\n'+v.en
const preview=s=>slices(s).map(v=>`<article><small>${speakers[v.i]}　${vttTime(v.start)} → ${vttTime(v.end)}</small>
  <p style="white-space:pre-line">${esc(show(s,v))}</p></article>`).join('')
const file=s=>({ext:'vtt',type:'text/vtt',body:'WEBVTT\n\n'+slices(s).map(v=>vttTime(v.start)+' --> '+vttTime(v.end)+'\n'+cueText(show(s,v))).join('\n\n')+'\n'})
const group=s=>slices(s).filter(v=>v.i===s.cue)
const splitView=s=>group(s).map(v=>plate(v.i,'<span class="subtitles"><b>'+esc(show(s,v)).replace('\n','<br>')+'</b></span>')+
  line([['入點',vttTime(v.start)],['出點',vttTime(v.end)]])).join('')
const importProject=()=>{
  const patch={lang:['both','zh','en'].indexOf($('#lang').value),cue:index}
  cues.forEach(([start,end,zh,en],i)=>Object.assign(patch,{['start'+i]:start,['duration'+i]:end-start,['zh'+i]:zh,['en'+i]:en,['split'+i]:false}))
  open(patch)
}
function version(){
  const r=published===null?null:records()[published]
  if(r)$('#vtt').textContent=file(r).body
  else render()
  $('#vtt').parentElement.querySelector('p').textContent=r?'校訂版 '+(published+1)+' · '+slices(r).length+' 句 · '+['中英雙語','繁體中文','English'][r.lang]:'原始編輯台已套用的 4 個段落。'
}
place('proof','speaker',()=>button('project','載入目前雙語版本，依說話者拆句'),{project:importProject},{where:'#pairs',before:true})
place('export','deliver',()=>`<div class="stack"><div class="actions">${button('native','原始編輯台')}${records().map((r,i)=>button('load:'+i,'校訂版 '+(i+1))).join('')}</div>
  ${published!==null&&records()[published]?preview(records()[published]):button('project','帶入時間軸')}</div>`,{
    project:importProject,native(){published=null;version()},load(i){published=+i;version()}
  },{where:'#vtt',before:true,label:'版本與逐句讀回'})
Object.assign(p,{
  initial:{...base.initial,voice:0,...Object.fromEntries(cues.flatMap(([a,b,zh,en],i)=>[['start'+i,a],['split'+i,false],
    ['zhCut'+i,Math.ceil(zh.length/2)],['enCut'+i,Math.ceil(en.split(' ').length/2)]]))},
  visit(s,k){if(k==='#export')version()},
  ready(){$('#save').addEventListener('click',()=>{if($('#message').textContent.includes('已套用'))published=null})},
  draw(s){
    const i=s.cue
    return base.draw(s)+panel('說話者與同步切分',seg(s,'voice',['全部','旁白','工匠'],'尋找說話者')+
      '<div class="row">'+speakers.map((name,n)=>s.voice&&s.voice!==(n%2+1)?'':choice('cue',n,s.cue,name+' · '+pad(n+1))).join('')+'</div>'+
      num(s,'start'+i,'入點',0,15,' 秒',.5)+tick(s,'split'+i,'雙語拆成兩段，時間各半')+
      (s['split'+i]?num(s,'zhCut'+i,'第一段中文字數',1,44)+num(s,'enCut'+i,'第一段英文詞數',1,99):'')+live(splitView(s)))
  },
  issue(s){
    const rows=subs(s)
    for(const [i,r] of rows.entries()){
      const after=i?rows[i-1].end:0
      if(r.start<after||r.end>16){
        const limit=rows[i+1]?.start??16
        if(after>15||limit-after<1)return ['相鄰段落之間不足一秒。','調整前段出點',{cue:Math.max(0,i-1)}]
        const original=Math.max(after,Math.min(limit-r.duration,r.start))
        return ['第 '+(i+1)+' 句時間重疊或超出片長。','只校正這一段',{cue:i,['start'+i]:original,['duration'+i]:Math.min(limit-original,r.duration)},'start'+i]
      }
      if(!r.zh||!r.en)return ['第 '+(i+1)+' 句仍有空白文字。','回到這句',{cue:i},!r.zh?'zh'+i:'en'+i]
    }
    const bad=slices(s).find(v=>!v.zh||!v.en||v.zc>6||v.ec>16)
    if(!bad)return
    const i=bad.i,join=s['split'+i],grow=s['duration'+i]<4
    return ['第 '+(i+1)+' 句閱讀速度超標或拆分後缺字。',join?'保留文字並合併':grow?'延長至 4 秒':'返回精簡字幕',
      {cue:i,...(join?{['split'+i]:false}:grow?{['duration'+i]:4}:{})},'zh'+i]
  },
  click(s){base.click(s);s['split'+s.cue]=false;s['start'+s.cue]=s.cue*4},
  summary:s=>[['字幕版本',['中英雙語','繁體中文','English'][s.lang]],['共計',slices(s).length+' 句'],['最後出點',vttTime(slices(s).at(-1).end)]],
  proof:splitView,review:s=>seg(s,'lang',['中英雙語','繁體中文','English'],'輸出語言')+preview(s),
  file,save(){published=records().length},after:()=>jump('export','逐句回查與下載'),reset(){published=null}
})
