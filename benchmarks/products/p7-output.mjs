import {block,data,task,press,act,put,option,fix,after,again,link,control,has} from './helpers.mjs'

import {createHash} from 'node:crypto'

const takebook={
  async normal(t){
    await t.click('#cards button:nth-child(2)');await t.fill('#seconds',7);await t.fill('#note','紅傘與窗景');await t.click('#shot button.primary')
    await t.visit('list');await task(t,'plan');await act(t,'group-shots');await t.save()
    const d=await data(t)
    t.equal('shooting order',d.shots.map(r=>[r.code,r.seconds,r.change]),[['01A',5,0],['01D',6,0],['01B',7,10],['01C',2,0]])
    t.equal('note',d.shots[2].note,'紅傘與窗景')
    await link(t,'sheet');await press(t,'done:0:1');await t.see('#summary','1 / 4','20 秒');await t.visit('list')
    t.equal('shot done',await t.loc('#tasks [data-id="1"]').isChecked(),true);await t.visit('sheet')
    await control(t,'call','shot time','16:35','16:25')
  },
  async recover(t){
    await t.work();await option(t,'hour',17);await t.repair('日落');await option(t,'hour',14);await option(t,'minute',0);await act(t,'swap-shot:1:-1')
    await t.repair('演員時段');await t.save();const d=await data(t)
    t.equal('adjusted first shot',d.shots[0].start,930);t.equal('before sunset',d.shots.at(-1).end<=1060,true)
  },
  async return(t){
    await t.native();await task(t,'plan');await t.save();await link(t,'sheet');await t.visit('home');await t.click('#cards button:nth-child(2)')
    await t.fill('#seconds',6);await t.click('#shot button.primary');await t.visit('sheet');await has(t,'call','原分鏡已有修改','01B')
    await task(t,'plan');await t.save();await after(t,'sheet','call','V02','V01','20 秒','19 秒')
  }
}
function pcm(bytes){
  const sampleRate=bytes.readUInt32LE(24),frames=bytes.readUInt32LE(40)/4
  const peaks=[0,0]
  for(let i=0;i<frames;i++)for(const ch of [0,1])peaks[ch]=Math.max(peaks[ch],Math.abs(bytes.readInt16LE(44+4*i+2*ch)))
  return {frames,sampleRate,peaks,channels:bytes.readUInt16LE(22),bytes:bytes.length}
}
const mixroom={
  async normal(t){
    await t.native();await task(t,'phrase:0');await put(t,'pan0',-100);await act(t,'hold:0');await put(t,'pan0',100)
    await act(t,'hold:1');await act(t,'recall:0');await t.value(t.field('pan0'),-100)
    await t.p.evaluate(()=>{
      const original=URL.createObjectURL.bind(URL)
      URL.createObjectURL=blob=>{
        if(blob.type==='audio/wav')window.previewWav=blob
        return original(blob)
      }
    })
    await act(t,'listen');await t.loc('dw-workbench .hint').filter({hasText:'正在試聽'}).waitFor()
    const hash=await t.p.evaluate(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await window.previewWav.arrayBuffer()))).map(n=>n.toString(16).padStart(2,'0')).join(''))
    await act(t,'silence');await t.save()
    const bytes=await t.download(t.cmd('download'),true),r=pcm(bytes)
    t.equal('same audition samples',createHash('sha256').update(bytes).digest('hex'),hash)
    t.equal('two seconds PCM',[r.frames,r.sampleRate,r.channels,r.bytes],[64000,32000,2,256044])
    t.equal('only panned solo drum',r.peaks[0]>500&&r.peaks[1]===0,true);await t.see('ticket',r.peaks.join(' / '))
    await again(t);await act(t,'recall:1');await t.save();const b=pcm(await t.download(t.cmd('download'),true))
    t.equal('snapshot B',b.peaks,[0,r.peaks[0]]);await link(t,'bounce');await control(t,'masters','first bar peak',r.peaks.join(' / '),'0 / 0')
  },
  async recover(t){
    await t.visit('pattern');await task(t,'phrase:0');await put(t,'pan0',100);await put(t,'gain0',150);await put(t,'master',180)
    await t.repair('削波');await t.value(t.field('gain1'),68);await t.value(t.field('master'),180);await t.save()
    const r=pcm(await t.download(t.cmd('download'),true));t.equal('under full scale',Math.max(...r.peaks)<32767,true)
  },
  async return(t){
    await t.visit('pattern');await task(t,'phrase:1');await t.click(t.field('mute1'));await act(t,'hold:0');await t.back()
    await t.visit('home');await t.see('#heard','4 軌可聽');await t.work();await t.save()
    const d=pcm(await t.download(t.cmd('download'),true));t.equal('tempo and duration',[d.sampleRate,d.frames],[32000,80000])
  }
}
export default {takebook,mixroom}
