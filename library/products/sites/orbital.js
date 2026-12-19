const devices=[['O-01 有線','可保存三頻設定'],['O-02 藍牙','可保存三頻設定'],['P-10 隨身聽','僅供直接試聽，不支援匯入']]
const {peak,db}=base
const status=s=>devices[s.device][1]
const profile=s=>[s.band0,s.band1,s.band2].map(db).join(' / ')
const details=s=>[...base.summary(s),['裝置',devices[s.device][0]],['樣段','01 · 3 s 合成音']]
const summary=s=>details(s).concat([['模式',s.device===2?'本機筆記':'設定檔']])
place('listen','devices',()=>`<div class="stack">${msg('相容性','虛構設備。頁面只使用合成音，不偵測耳機。')}
  ${devices.map(([name,mode],i)=>button('target:'+i,(draft().device===i?'✓ ':'')+name+' · '+mode)).join('')}</div>`,{
    target(i){stop();draft().device=+i}
  },{where:'#preset',after:true,label:'裝置比較'})
const updateTest=place('tune','reference',()=>`<div class="stack">${msg('A / B　·　同一段和弦','這裡以百分比混音。試驗室採另一組頻率與分貝，可保留這組混音作對照。')}
  ${fields([['手動混音',label(levels())],['選擇',devices[draft().device][0]],['匯入',status(draft())]])}
  ${button('sample','帶入混音記錄')}</div>`,{
    sample(){stop();open({mix:levels()})}
  },{where:'#values',after:true,label:'參考混音'})
place('profiles','tones',()=>`<div class="stack">${msg('三頻實驗室','點選記錄將還原增益和原始參考混音，需自行按下試聽。')}
  ${records().map((r,i)=>`<article>${fields(summary(r))}<div class="actions">${button('load:'+i,'載入 '+r.name)}${button('record:'+i,'明細')}</div></article>`).join('')||jump('workbench','開始比較')}</div>`,{
    load(i){stop();const r=records()[i];if(r.mix)apply(r.mix);open(r)}
  },{where:'#memory',after:true,label:'我的設定'})
Object.assign(p,{
  initial:{...base.initial,device:0,mix:null},
  ready(){
    // The original monitor is live. Its sliders adjust existing gain nodes.
    for(const el of sliders)el.addEventListener('input',()=>updateTest())
    for(const el of [...buttons,$('#reset')])el.addEventListener('click',()=>{stop();updateTest()})
  },
  enter(){if(location.hash.startsWith('#workbench'))stop()},
  draw:s=>base.draw(s)+panel('播放條件',seg(s,'device',devices.map(r=>r[0]),'示範裝置')+
    live(line([['支援',status(s)],['參考混音',s.mix?label(s.mix):'無'],['B 組',profile(s)],['最高',db(peak(s))]]))+
    '<p>A 為平坦原聲，B 為調整後。同一段 3 秒訊號，每次皆從頭播放。</p>'),
  summary,review:s=>base.review(s)+live(line([['寫入',s.device===2?'只保留本機筆記':'只保存設定檔，不連線']])),
  export:s=>({...base.export(s),device:devices[s.device][0],canImport:s.device!==2,referenceMix:s.mix}),
  after:()=>jump('profiles','檢視或載入我的音色')
})
