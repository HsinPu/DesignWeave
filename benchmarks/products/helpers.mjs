// Select by product control, not by page order. Workbench and native controls live in separate roots.
export const block=key=>'dw-section[data-section="'+key+'"]:visible section'
export const data=async t=>JSON.parse(await t.download(t.cmd('download')))
export const task=async(t,key)=>{await press(t,key);await t.wait('main')}
export const press=(t,key)=>t.click(t.op(key))
export const act=(t,key)=>t.click(t.cmd(key))
export const put=(t,key,v)=>t.fill(t.field(key),v)
export const option=(t,key,v)=>t.select(t.field(key),v)
export const fix=async(t,msg)=>{await act(t,'commit');await t.see('problem',msg);await act(t,'fix')}
export const again=async t=>{await act(t,'again');await t.wait('dw-workbench [data-step=edit]')}
export const link=(t,target)=>t.click('dw-workbench .ticket a[href="#'+target+'"]')
export const after=async(t,target,key,...wanted)=>{await link(t,target);await has(t,key,...wanted)}
export const control=(t,key,name,a,b)=>t.trap(name,block(key),a,b)
export const has=(t,key,...wanted)=>t.see(block(key),...wanted)
