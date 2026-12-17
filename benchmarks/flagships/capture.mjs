// Capture the browser viewport, then encode the same pixels with Chromium's WebP encoder.
import {testPage,original} from './replay.mjs'
import {chromium} from 'playwright'
import {mkdir,writeFile,lstat} from 'node:fs/promises'
import {join} from 'node:path'
import {domains,sha} from '../../skills/designweave/scripts/flagship-data.mjs'
import assert from 'node:assert/strict'

const browser=await chromium.launch()
try{
  const encoder=await browser.newPage({offline:true})
  for(const id of process.argv.slice(2)){
    assert.ok(domains.includes(id))
    const {stills}=await import('./'+id+'.mjs')
    const dir=join(original,id,'previews')
    await mkdir(dir,{recursive:true})
    assert.equal((await lstat(dir)).isDirectory(),true)
    for(const name of ['desktop','mobile','active','error']){
      const [task,setup]=stills[name]||[]
      if(['active','error'].includes(name))assert.ok(task&&setup)
      const [width,height]=name==='mobile'?[390,844]:[1440,900]
      const api=await testPage(browser,original,id,{task,width,height})
      try{
        await setup?.(api)
        await api.done()
        await api.p.evaluate(()=>document.fonts.ready)
        const png=await api.p.screenshot({animations:'disabled',caret:'hide'})
        const b64=await encoder.evaluate(async image=>{
          const i=new Image()
          i.src='data:image/png;base64,'+image
          await i.decode()
          const c=document.createElement('canvas')
          c.width=i.width;c.height=i.height
          c.getContext('2d',{alpha:false}).drawImage(i,0,0)
          return c.toDataURL('image/webp',.93).split(',')[1]
        },png.toString('base64'))
        const encoded=Buffer.from(b64,'base64')
        let bytes=encoded
        // Some Chromium builds add an ICC profile. Keep just the sole opaque VP8 frame.
        if(encoded.toString('ascii',12,16)==='VP8X'){
          let frame
          for(let off=12;off<encoded.length;){
            const label=encoded.toString('ascii',off,off+4),size=encoded.readUInt32LE(off+4)
            assert.ok(['VP8X','ICCP','VP8 '].includes(label))
            const next=off+8+size+(size%2)
            assert.ok(next<=encoded.length)
            if(label==='VP8 '){assert.ok(!frame);frame=encoded.subarray(off,next)}
            off=next
          }
          bytes=Buffer.concat([encoded.subarray(0,12),frame])
          bytes.writeUInt32LE(bytes.length-8,4)
        }
        assert.ok(bytes.length<2_000_000&&bytes.toString('ascii',8,16)==='WEBPVP8 ')
        const path=join(dir,name+'.webp')
        const old=await lstat(path).catch(e=>{if(e.code!=='ENOENT')throw e})
        assert.ok(!old||(old.isFile()&&old.nlink===1&&!old.isSymbolicLink()))
        await writeFile(path,bytes)
        console.log(id,name,sha(bytes),bytes.length)
      }finally{await api.p.close()}
    }
  }
}finally{await browser.close()}
