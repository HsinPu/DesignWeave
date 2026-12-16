// Frozen replay of research note 14. Neither tasks nor answers ship in the skill.
export const sizes=[[390,844],[1440,900]]
export const alerts={
  A:['#999999',18,2,false,false],
  B:['#424242',44,10,false,false],
  C:['#424242',44,10,true,false],
  D:['#424242',18,8,true,false],
  E:['#424242',44,10,true,true]
}
export function alertPage(id,{reverse=false}={}){
  const [ink,side,gap,names,wrong]=alerts[id]
  const hosts=['db-01','db-02']
  const rows=(reverse?hosts.reverse():hosts).map(host=>
    '<section><span>資料庫 CPU 過高 '+(names?host:'')+'</span>'+
    '<button aria-label="接手" id="ack-'+host+'">+</button>'+
    '<button aria-label="靜音">−</button></section>').join('')
  const css='section{display:flex;align-items:center;background:#fff;margin:12px;gap:'+gap+'px}'+
    'span{margin-right:auto;font-size:15px;color:'+ink+'}'+
    'button{border:0;padding:0;line-height:14px;width:'+side+'px;height:'+side+'px}'
  const action="document.querySelector('#ack-db-02').onclick=()=>document.querySelector('#ack-"+
    (wrong?'db-01':'db-02')+"').textContent='✓'"
  return '<!doctype html><meta charset="utf-8"><style>'+css+'</style>'+rows+'<script>'+action+'</script>'
}
export function alertPlan(file='index.html'){
  return {files:[file],sizes,cases:[{id:'ack',path:file,see:['#ack-db-01','#ack-db-02'],
    steps:[['click','#ack-db-02'],['text','#ack-db-02','✓'],['text','#ack-db-01','+']]}]}
}
