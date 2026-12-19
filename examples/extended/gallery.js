// Compatibility only. Old links address a section of the one canonical site.
(() => {
  const p = new URLSearchParams(location.search)
  const site = window.WeaveExtension.find(row => row.id === p.get('case'))
  if (site) {
    const suffix = new Map([['#review','-review'],['#records','-records']]).get(location.hash) || ''
    location.replace('../'+site.id+'/index.html#workbench'+suffix)
    return
  }
  const target = new URL('../../index.html?view=site',location.href)
  const group = window.WeaveExtension.find(row => row.family === p.get('group'))
  const preview = window.WeaveExtension.find(row => row.id === p.get('compare'))
  const anchor = preview || window.WeaveExtension.find(row => '#'+row.id === location.hash)
  if (preview) target.searchParams.set('preview',preview.id)
  if (group) target.searchParams.set('group','site-'+group.group)
  if (p.has('q')) target.searchParams.set('q',p.get('q').slice(0,100))
  if (p.get('size')==='mobile') target.searchParams.set('device','mobile')
  if (anchor) target.hash = 'site-'+anchor.id
  location.replace(target.href)
})()
