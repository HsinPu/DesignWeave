export const chartCSS=`.process-chart{display:block;width:100%;max-width:570px;margin:8px auto 0;font-size:15px;font-weight:650}
.pc-small{display:none}
.pc-node,.pc-edge{color:var(--muted);text-decoration:none}
.pc-node text{fill:var(--ink);stroke:none;text-anchor:middle}
.pc-node .pc-meta{font-size:12px;font-weight:500;fill:var(--muted)}
.pc-node rect,.pc-node path{fill:var(--paper);stroke:currentColor;stroke-width:1.45}
.pc-node.terminus rect{fill:var(--soft)}
.pc-node.fork path{fill:var(--tint);stroke:var(--accent)}
.pc-node.fork text{fill:var(--accent)}
.pc-node.exception{color:var(--warning)}
.pc-node[data-mark="visited"]{color:var(--accent)}
.pc-node:is(:hover,:focus-visible,[data-mark="visited"]) :is(path,rect){stroke:var(--accent);stroke-width:3.2}
.pc-node[data-mark="active"] :is(path,rect){fill:var(--fill);stroke:var(--fill)}
.pc-node[data-mark="active"] text{fill:var(--on)}
.pc-node:focus-visible{outline:2px dashed var(--ink);outline-offset:2px}
.pc-edge path{stroke:currentColor;stroke-width:1.65;fill:none}
.pc-edge polygon,.pc-edge text{fill:currentColor}
.pc-edge text{font-size:12px}
.pc-edge.across text,.pc-edge.loop text{text-anchor:middle}
.pc-edge.loop path{stroke-dasharray:5 3}
.pc-edge.traversed{color:var(--accent)}
.pc-edge.traversed path{stroke-width:3}
`
export const smallChartCSS=`.pc-small{display:block;font-size:14px;max-width:410px}
 .pc-small .pc-node.fork text:not(.pc-meta){font-size:13px}
 .pc-small .pc-node .pc-meta{font-size:11.5px}
 .pc-small .pc-edge text{font-size:12px}
`
export const processCSS=`
.pc-board{display:grid;grid-template-columns:minmax(0,1.34fr) minmax(305px,1fr);border:1px solid var(--line);border-radius:8px;align-items:start;background:var(--soft)}
.pc-board figure{padding:10px 14px;margin:0;background:var(--paper);border-radius:8px;min-width:0}
.pc-board figcaption{display:flex;gap:6px 14px;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:7px;color:var(--muted);font-size:.86rem}
.pc-board figcaption button{margin-left:auto}
${chartCSS}.pc-guide{position:sticky;top:0;min-width:0;padding:14px 16px}
.pc-guide button,.pc-board figcaption button{padding:4px 10px;font-size:.86rem}
.pc-current{margin-top:14px;padding:14px;background:var(--paper);border:1px solid var(--line);border-radius:7px}
.process h3{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:3px 12px;font-size:1rem;margin:0}
.process h3 small{font-size:.83rem;color:var(--muted);font-weight:500}
.process h3 a[data-mark="active"]{background:var(--tint)}
.pc-board p,.pc-ledger p{margin:6px 0}
.pc-refs,.pc-out,.process-links{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;font-size:.86rem}
.pc-refs a,.pc-out a,.process-links a{max-width:100%;overflow-wrap:anywhere}
.pc-out{margin-top:7px;color:var(--muted)}
.pc-out a{font-weight:600}
.pc-current .pc-out{display:grid;padding-top:10px;border-top:1px solid var(--line);margin-top:12px;gap:8px}
.pc-current .pc-out a{display:block;padding:8px 10px;background:var(--tint);color:var(--accent);border-radius:5px;text-decoration:none}
.pc-current .pc-out a:hover{text-decoration:underline}
.pc-jumps{display:grid;font-size:.87rem;margin:14px 0 10px}
.pc-jumps b{margin-bottom:5px}
.pc-jumps a{display:flex;gap:4px 12px;flex-wrap:wrap;justify-content:space-between;text-decoration:none;align-items:baseline;padding:8px 4px;border-top:1px solid var(--line)}
.pc-jumps a:is(:hover,[data-mark="active"]){background:var(--tint)}
.pc-jumps a span:last-child{color:var(--muted);font-size:.82rem}
.pc-path{margin:14px 0 6px;font-size:.88rem}
.pc-path output{display:block;margin-top:4px;color:var(--accent);font:600 .86rem/1.6 var(--mono);overflow-wrap:anywhere}
.pc-guide .muted{font-size:.86rem;margin:8px 0}
.pc-ledger{margin-top:14px}
.pc-ledger ol{list-style:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px;padding:0;margin:8px 0}
.pc-ledger li{border-top:1px solid var(--line);padding:10px 0;margin:0;break-inside:avoid}
.pc-ledger p{font-size:.91rem}
.pc-ledger .pc-out{font-size:.83rem}
.pc-ledger [data-pick-node]{text-decoration:underline;text-underline-offset:3px}
.pc-ledger [data-point]:target{background:var(--tint)}
.pc-ledger .pc-refs a{font-size:.77rem}
.process-links{border-top:1px solid var(--line);padding-top:9px;margin-top:9px}
.process-links a{font-size:.84rem}
.process-links b{font-size:.87rem}
[data-mode-panel="process"]:not([hidden])~.transitions{margin-top:10px}
@media screen and (max-width:1070px) and (min-width:881px),screen and (max-width:820px){
 .pc-board{grid-template-columns:1fr}.pc-guide{position:static;padding:12px}
 .pc-board figure{padding:6px 8px}.pc-board figcaption{gap:4px 9px}
 .pc-board figcaption button{padding:5px}
 .pc-ledger ol{grid-template-columns:1fr}
}
@media screen and (max-width:527px){
 .pc-wide{display:none}${smallChartCSS} .pc-guide .actions{gap:6px}.pc-current{padding:10px}
 .process .pc-refs{gap:6px 10px}.process .pc-refs a{padding-block:3px}
 .process .pc-out a{min-height:34px;display:flex;align-items:center}
 .flow-board .switch{flex-wrap:wrap}
}
@media print{
 .pc-board{display:block;border:0;background:white;break-inside:avoid}
 .pc-board figure{padding:0}
 .pc-board figcaption{border-top:1px solid var(--line);padding:5px 0}
 .pc-wide{display:block;max-height:221mm;width:100%}
 .pc-small{display:none}
 .pc-node:is([data-mark],.fork) :is(rect,path){fill:white;stroke:#263a40;stroke-width:1.5}
 .pc-node:is([data-mark],.fork) text{fill:black}
 .pc-edge.traversed path{stroke-width:1.65}
 .pc-ledger ol{display:block;columns:2;column-gap:4mm}
 .pc-ledger li{padding:5px 0}
 .pc-ledger h3,.pc-ledger p,.pc-ledger a{font-size:9pt;line-height:1.32}
 .pc-ledger p,.pc-out{margin:3px 0}
 .pc-guide{display:none!important}
}
`
