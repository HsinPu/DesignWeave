// Produce balanced anonymous rows. Give reviewers only the public directory, never the map or scores.
import {chromium} from 'playwright'
import {access,readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {randomInt} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {briefs} from './prompt.mjs'
import {launchOptions} from './browser.mjs'

const name=process.argv[2]
assert.ok(/^trial-[a-z0-9-]+$/.test(name))
const root=resolve('.artifacts',name)
const report=JSON.parse(await readFile(join(root,'measured.json'),'utf8'))
assert.equal(report.results.length,72)
const folder=join(root,'anonymous')
await mkdir(folder)
const permutations=['ABC','BCA','CAB','BAC','ACB','CBA']
function shuffled(a){
  for(let i=a.length-1;i>0;i--){
    const j=randomInt(i+1)
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
const sequence=shuffled([...permutations,...permutations])
const mapping={}
const exists=path=>access(path).then(()=>true,()=>false)
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;')
const style='body{margin:0;font:17px/1.45 system-ui,sans-serif;color:#123;background:#e2e6eb}header{padding:12px 18px;background:white}section{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:6px}b{display:block;padding:4px 8px}article{min-width:0;background:white;text-align:center}img{display:block;width:100%}a{color:inherit}p{margin:5px 0}'
const home=[]
const browser=await chromium.launch(launchOptions)
try{
  for(const [i,task] of briefs.entries()){
    const {id,brand,topic,brief,device}=task
    const mobile=device==='mobile'
    const width=mobile?390:1440
    const first=sequence[i]
    mapping[id]=[first,first.slice(1)+first[0]]
    const headline=id+'　'+brand+'　／　'+topic+'　·　'+(mobile?'手機':'桌面')+(task.accent?'　主色 '+task.accent:'')
    home.push('<li><a href="'+id+'.html">'+escape(headline)+'</a></li>')
    const html=['<!doctype html><html lang="zh-Hant"><meta charset=utf-8><title>'+escape(headline)+'</title>',
      '<style>'+style+'</style><body><header><strong>'+escape(headline)+'</strong><p>'+escape(brief)+'</p></header>']
    for(const [rep,order] of mapping[id].entries()){
      html.push('<section>')
      for(const [n,mode] of [...order].entries()){
        const key=id+'-'+(rep+1)+'-'+mode
        const source=join(root,'views',key,width+'.png')
        const filename=id+'-'+(rep+1)+'-'+(n+1)+'.png'
        html.push('<article><b>'+id+' · '+(rep+1)+'　/　'+(n+1)+'</b>')
        if(await exists(source)){
          await copyFile(source,join(folder,filename))
          html.push('<a href="'+filename+'"><img src="'+filename+'" alt="介面預覽"></a>')
        }else html.push('<p>無可檢視畫面</p>')
        html.push('</article>')
      }
      html.push('</section>')
    }
    const file=join(folder,id+'.html')
    await writeFile(file,html.join('\n')+'</body></html>\n')
    const page=await browser.newPage({offline:true,viewport:{width:mobile?1188:1914,height:650}})
    await page.goto(pathToFileURL(file).href)
    await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
    await page.screenshot({path:join(folder,id+'.png'),fullPage:true})
    await page.close()
  }
  await writeFile(join(folder,'index.html'),'<!doctype html><html lang="zh-Hant"><meta charset=utf-8><title>匿名介面評閱</title><style>'+style+'</style><body><header><strong>匿名介面評閱</strong><p>每題兩輪，每輪分別看三個候選。可點圖放大。僅評畫面，操作另驗。</p></header><ol>'+home.join('')+'</ol></body></html>\n')
  await writeFile(join(root,'map.json'),JSON.stringify(mapping,null,2)+'\n',{flag:'wx'})
  console.log('Blinded sheets',folder)
}finally{await browser.close()}
