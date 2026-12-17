// Hand-drawn line icons for the offline workspaces.
;(()=>{
  'use strict'
  const strokes={
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    server:'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h1m-1 11h1m4-11h7m-7 11h7',
    chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
    chart:'M3 3v18h18M6 15l4-5 4 3 6-9M16 4h4v4',
    activity:'M2 12h5l3-9 4 18 3-9h5',
    bell:'M18 9a6 6 0 0 0-12 0v4l-2 4h16l-2-4zm-8 11q2 2 4 0',
    history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6 6 18',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',
    up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
    menu:'M3 5h18M3 12h18M3 19h18',list:'M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    settings:'M3 7h6m4 0h8M3 17h9m4 0h5M13 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m3 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    moon:'M20 15A9 9 0 0 1 9 3a9.4 9.4 0 1 0 11 12Z',check:'M4 12l5 5 11-11',
    alert:'M12 3 2 20h20zM12 9v4m0 3v.1',pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8z',stop:'M5 5h14v14H5z',
    file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6',
    folder:'M3 5h7l2 3h9v12H3zM3 10h18',calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2',
    filter:'M3 4h18l-7 9v6l-4 2v-8z',undo:'M4 10h10a5 5 0 0 1 0 10h-3M9 5l-5 5 5 5',
    redo:'M20 10H10a5 5 0 0 0 0 10h3m2-15 5 5-5 5',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
    user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
    team:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20a7 6 0 0 1 14 0m0-16a4 4 0 0 1 0 8m1 2q5 0 5 6',
    downfile:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    cut:'M4 4l16 16M20 4l-9 9M8 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m0-10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    video:'M3 6h12v12H3zM15 10l6-3v10l-6-3',monitor:'M3 4h18v13H3zM9 21h6m-3-4v4',
    board:'M3 4h18v16H3zM7 8v5m5-5v8m5-8v3',layers:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
    box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7 5l9 5',
    chat:'M20 4H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2v4l6-4h8a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2M7 9h10M7 13h6',
    branch:'M5 3v18M5 7h10l3 3m-3-3 3-3M5 16h10l3 3m-3-3 3-3',send:'M3 4l18 8-18 8 3-8zM6 12h15',
    bookmark:'M6 3h12v18l-6-4-6 4z',time:'M3 4v16m18-16v16M6 6h12v4H6zM9 14h9v4H9z',
    db:'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
    audio:'M3 11v3m4-7v10m5-14v18m5-14v10m4-6v3',refresh:'M3 12a9 9 0 0 1 17-4M20 3v5h-5m6 4a9 9 0 0 1-17 4m0 5v-5h5',
    chatbox:'M3 4h18v16H3zM6 10h3m2 0h7M6 14h12',tag:'M3 3h9l10 10-9 9L3 12zM8 8h.1',
    pin:'M19 10c0 4-7 12-7 12S5 14 5 10a7 7 0 1 1 14 0m-5 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
  }
  function icon(name,size=18){
    if(!Object.hasOwn(strokes,name))throw Error('Unknown icon '+name)
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${strokes[name]}"/></svg>`
  }
  globalThis.Weave={icon}
})()
