const {produce,seeds,stopPreview}=base
const sources=new Map()
const snapshots=[null,null]
let serial=0
function channels(s){
  if(!s.take)return seeds
  const src=sources.get(s.take)
  const length=src.ticks*4,from=s.bar*length
  return src.stems.map(buffer=>buffer.subarray(from,from+length))
}
const sampleRate=s=>s.take?rate:22050
const sourceName=s=>s.take?'節奏器 '+s.bpm+' BPM · 第 '+(s.bar+1)+' 小節':'示範四拍 · 96 BPM'
function bring(i){
  const key=++serial
  sources.set(key,{stems:signals.slice(),ticks})
  const patch={take:key,bpm:mix.bpm,bar:i,master:mix.master,snapshot:'即時'}
  for(const [j,strip] of mix.strips.entries()){
    patch['mute'+j]=strip.mute||(!strip.solo&&mix.strips.some(v=>v.solo))
    patch['pan'+j]=strip.pan;patch['gain'+j]=strip.vol
  }
  open(patch)
}
const levels=s=>produce(s).peaks.map(v=>Math.round(v*32767))
function detail(s){
  const {peaks,channels:output}=produce(s),ch=peaks[0]>=peaks[1]?0:1
  const f=output[ch].findIndex(v=>Math.abs(v)===peaks[ch])
  const signed=channels(s).map((seed,i)=>s['mute'+i]?0:
    seed[f]*s['gain'+i]/100*(1+(ch?1:-1)*s['pan'+i]/100)/2*s.master/100)
  const main=signed.map(v=>Math.abs(v)).indexOf(Math.max(...signed.map(v=>Math.abs(v))))
  return {main,f,value:signed[main],peak:peaks[ch],ch}
}
const summary=s=>[['檔案格式','PCM 16 bit · '+sampleRate(s).toLocaleString('en-US')+' Hz'],['片段',sourceName(s)],
  ['總增益',s.master+'%'],['取樣格',produce(s).channels[0].length],['峰值 PCM · L / R',levels(s).join(' / ')],['快照',s.snapshot]]
function inspect(s){
  const {main,f,peak,ch}=detail(s)
  return line([...summary(s),['最高樣點',peak?('LR'[ch]+' · '+f+' · '+tracks[main]):'靜音']])
}
const choices=()=>[0,1,2,3].map(i=>button('phrase:'+i,'第 '+(i+1)+' 小節')).join('')
place('pattern','sections',()=>msg('選四拍進入立體聲混音','保留目前節奏器音符及獨聽狀態。每小節獨立調整和匯出。')+
  '<div class="actions">'+choices()+'</div>',{phrase(i){bring(+i)}},{where:'#steps',after:true})
place('bounce','masters',()=>`<div class="stack">${msg('分段母帶','上方是原曲輸出。每個小節輸出採同一組試聽取樣。')}
  <div class="actions">${choices()}</div>
  ${records().map((r,i)=>`<article>${fields(summary(r))}${button('record:'+i,'重開小節 '+(i+1))}</article>`).join('')}</div>`,{
    phrase(i){bring(+i)}
  },{where:$('#save').parentElement,after:true,label:'小節母帶'})
Object.assign(p,{
  initial:{...base.initial,take:0,bar:0,bpm:96,snapshot:'即時'},
  channels,sampleRate,summary,
  draw(s){
    return base.draw(s)+panel('峰值定位與 A / B 試聽',live(inspect(s))+
      (s.take?seg(s,'bar',['01','02','03','04'],'小節'):'')+
      '<div class="row">'+['A','B'].map((key,i)=>action('hold:'+i,'保存 '+key)+(snapshots[i]?action('recall:'+i,'載入 '+key):'')).join('')+'</div>'+
      '<p>採線性左右分配，與原曲控制台的等功率聲像分開。保存、切換或改動參數皆會停止試聽。</p>')
  },
  click(s,k,args,api){
    stopPreview()
    if(k==='hold'){s.snapshot='AB'[+args[0]];snapshots[+args[0]]=structuredClone(s)}
    else if(k==='recall')Object.assign(s,snapshots[+args[0]])
    else return base.click.call(p,s,k,args,api)
  },
  change(s){stopPreview();s.snapshot='即時'},
  issue(s){
    const error=base.issue(s)
    if(!error)return
    const {main,peak,ch,f}=detail(s)
    if(peak>=1&&s.take){
      const max=s['gain'+main]
      for(let n=max-1;n>=0;n--){
        const patch={['gain'+main]:n,snapshot:'即時'}
        if(Math.max(...produce({...s,...patch}).peaks)<1)return ['削波 · '+'LR'[ch]+' '+f+' · '+tracks[main],'只降低'+tracks[main],patch,'gain'+main]
      }
    }
    if(!peak&&s.take&&s.master===0)return ['總音量為零。',"恢復總音量",{master:75},'master']
    if(!peak&&s.take)return ['此小節沒有可聽訊號。','改試其他小節',{bar:(s.bar+1)%4}]
    return error
  },
  review:s=>line(tracks.map((v,i)=>[v,s['mute'+i]?'靜音':s['gain'+i]+'% · 聲像 '+s['pan'+i]]))+inspect(s),
  after:()=>jump('bounce','核對輸出取樣和快照'),
  reset(){stopPreview();sources.clear();snapshots.fill(null);serial=0}
})
