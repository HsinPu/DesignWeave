// Cross-workflow journeys start on a single product URL. Preserve the same workspace throughout.
export const field=(name,id)=>'[data-do="'+name+'"]'+(id===undefined?'':'[data-id="'+id+'"]')
export const act=(t,name,id)=>t.click(field(name,id))
export const flag=(t,name,id)=>act(t,'product-'+name,id)
export const see=(t,...values)=>t.see('#product',...values)
export const route=async(t,name)=>{
  if(!await t.loc('.rail').isVisible())await act(t,'nav')
  await t.click('[data-page="'+name+'"]')
  await t.wait('body[data-view="'+name+'"]')
}
export const select=(t,id,v)=>t.select('#'+id,v)
export const role=async(t,value)=>{
  await t.click('.lab-btn');await t.select('#role',value);await t.loc('#lab').waitFor({state:'hidden'})
}
export const exported=async(t,name='export',id)=>JSON.parse(await t.download(field('product-'+name,id)))
export const reload=async t=>{await t.p.reload();await t.wait('#content h1')}
