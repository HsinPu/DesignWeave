// Development sites only. No holdout source or answers.
import {resolve} from 'node:path'
import {project} from '../auto/sites.mjs'
const head='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="base.css"><title>東港倉庫</title>'
const common='body{margin:0;color:#162b34;background:#fff;font:16px/1.6 system-ui,sans-serif}header{padding:12px 6%;border-bottom:1px solid #bdcdd0}'+
  'main{width:88%;max-width:70rem;margin:24px auto}h1{font-size:26px;margin:0}h2{font-size:20px;margin:0 0 12px}p{margin:0 0 16px}'+
  'section,aside{margin:0 0 16px;padding:16px;border:1px solid #899ba5;border-radius:8px}'+
  'button,a{display:inline-flex;align-items:center;justify-content:center;min-width:50px;min-height:44px;background:#104a58;color:white;border-radius:6px;font:inherit;padding:0 12px;border:none}'+
  'article{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-block:8px}'+
  'output{display:block;margin-bottom:12px}button:focus-visible,a:focus-visible{outline:3px solid #006579;outline-offset:2px}'
const heading='<h1>訂單逐行配貨</h1><p>核對批次及數量後分批履約</p>'
const before='<header>東港倉庫　／　值班台</header>'
const links='<a id="help" href="help.html">出庫說明</a>'
const details='<aside id="inspector"><h2>配貨明細</h2>'
const list='<section><h2>待配貨品項</h2>'
const entries=['01','02']
const line=(id,events='')=>'<article data-order-id="C91" data-line-id="'+id+'" id="item'+id+'"><span>磅秤　'+id+'</span><button id="line'+id+'" aria-controls="inspector"'+events+'>配貨</button></article>'
const detail=(output,events='')=>details+'<output id="line">'+output+'</output><button id="cancel"'+events+'>取消選取</button></aside>'
const intro=head+before
export function warehouse(type='static'){
  const files={'base.css':common,'help.html':intro+'<main><h1>出庫說明</h1><p>複核揀貨單每一行。</p></main></html>'}
  if(type==='static'){
    files['index.html']=intro+'<main>'+heading+list+entries.map(id=>line(id)).join('')+'</section>'+
      detail('待選取',' disabled')+links+'</main><script src="app.js"></script></html>'
    files['app.js']='const field=document.getElementById("line"),cancel=document.getElementById("cancel");let selected=null;'+
      'for(const b of document.querySelectorAll("article button"))b.onclick=()=>{const row=b.closest("article");'+
      'selected=b;field.textContent=row.dataset.orderId+"-"+row.dataset.lineId;cancel.disabled=false};'+
      'cancel.onclick=()=>{field.textContent="待選取";cancel.disabled=true;selected.focus();selected=null}'
  }else{
    const ext=type==='typed'?'tsx':'jsx'
    files['index.html']=intro+'<div id="root"></div><script type="module" src="./src/main.'+ext+'"></script></html>'
    files['src/main.'+ext]='import {createRoot} from "react-dom/client"\nimport {useState} from "react"\n'+
      'function Desk(){const [selected,set]=useState("");return <main>'+heading+list+
      entries.map(id=>line(id,' onClick={()=>set("C91-'+id+'")}')).join('')+'</section>'+
      detail('{selected||"待選取"}',' disabled={!selected} onClick={()=>{document.getElementById("line"+selected.slice(-2))?.focus();set("")}}')+
      links+'</main>}\ncreateRoot(document.getElementById("root")'+(type==='typed'?'!':'')+').render(<Desk/>)'
  }
  return files
}
export const direct={request:'使用 DesignWeave 全自動重構網站',synthetic:true}
export const host=async(type='static',data=warehouse(type))=>({...await project(data),...direct,toolchain:resolve('benchmarks/react')})
export function warehouseAgent({schema,stage,source,graph,files}){
  const base={schema,stage,source,graph}
  if(stage==='tasks'){
    const sources=files.flatMap(f=>f.facts.filter(x=>x.kind==='events'||x.name==='button').map(x=>x.id))
    return {...base,tasks:entries.map(id=>({id:'line'+id,path:'index.html',goal:'訂單逐行配貨 分批履約',role:'clerk',
      branch:'line '+id,fields:['data-order-id','data-line-id'],sources,
      steps:[['click','#line'+id],['text','#line','C91-'+id],['text','#item'+(id==='01'?'02':'01')+' button','配貨'],
        ['click','#cancel'],['text','#line','待選取']],
      proof:[2,3,5],counter:{step:1,instead:['click','#line'+(id==='01'?'02':'01')],failsAt:2}}))}
  }
  if(stage==='clarify')return {...base,interpretations:[]}
  if(stage==='review')return {...base,discard:[]}
  if(stage==='plan')return {...base,priorities:[]}
  throw Error('Unsupported model stage '+stage)
}
