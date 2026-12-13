const $ = selector => document.querySelector(selector)
const list = [...document.querySelectorAll('#tracks button')]
const tracks = [
  { title: 'Afterglow', genre: '氛圍電子', seconds: 24, pitch: 146.83, notes: [0, 7, 12, 14, 17, 14, 9, 7], hue: 0 },
  { title: 'Orbit', genre: '極簡脈衝', seconds: 30, pitch: 174.61, notes: [12, 5, 10, 0, 8, 12, 15, 10], hue: -58 },
  { title: 'Vesper', genre: '夜間慢拍', seconds: 36, pitch: 130.81, notes: [16, 14, 12, 7, 4, 2, 7, 12], hue: 63 }
]
const stamp = seconds => '0:' + String(Math.floor(seconds)).padStart(2, '0')
const rate = 22050
let audio, gain, source, samples, frame, started
let current = 0
let position = 0

// Synthesize the same short score for the waveform and the local audio buffer.
function synthesize({seconds, pitch, notes}) {
  const buffer = new Float32Array(rate * seconds)
  const beat = seconds / 48
  for (let i = 0; i < buffer.length; i++) {
    const time = i / rate
    const n = Math.floor(time / beat)
    const elapsed = time - n * beat
    const frequency = pitch * 2 ** (notes[n % notes.length] / 12)
    const wave = elapsed * frequency * 2 * Math.PI
    const bell = Math.sin(wave) + 0.28 * Math.sin(wave * 2.005)
    const envelope = Math.sin(Math.PI * elapsed / beat) * Math.exp(-3 * elapsed)
    const bass = Math.sin(time * Math.PI * pitch) * (0.55 + 0.45 * Math.cos(time * 1.8))
    const fade = Math.min(1, time * 3, seconds - time)
    buffer[i] = (bell * envelope * (0.35 + 0.14 * Math.cos(n * 1.4)) + bass * 0.14) * fade
  }
  return buffer
}

const bars = Array.from({length: 96}, () => $('#bars').appendChild(document.createElement('i')))
function display() {
  const {seconds} = tracks[current]
  $('#now').textContent = stamp(position)
  $('#seek').value = Math.floor(position)
  $('#seek').setAttribute('aria-valuetext', stamp(position) + ' / ' + stamp(seconds))
  bars.forEach((bar, i) => bar.classList.toggle('on', i <= position / seconds * bars.length))
  $('#play').setAttribute('aria-label', source ? '暫停' : '播放')
  $('#mini').textContent = source ? '暫停' : '播放'
}

function stop() {
  cancelAnimationFrame(frame)
  if (!source) return
  position = Math.min(audio.currentTime - started, tracks[current].seconds)
  source.onended = null
  if (source.buffer) source.stop()
  source.disconnect()
  source = null
}

function play() {
  try {
    if (!audio) {
      audio = new AudioContext()
      gain = audio.createGain()
      gain.gain.value = $('#volume').value / 100
      gain.connect(audio.destination)
    }
    if (audio.state === 'suspended') audio.resume().catch(failed)
    if (position >= tracks[current].seconds) position = 0
    const buffer = audio.createBuffer(1, samples.length, rate)
    buffer.copyToChannel(samples, 0)
    source = audio.createBufferSource()
    source.buffer = buffer
    source.connect(gain)
    source.onended = () => {
      stop()
      if (sequencing && queue.length) return playNext()
      sequencing = false
      position = 0
      display()
    }
    started = audio.currentTime - position
    source.start(0, position)
    $('#error').hidden = true
    let lastBar = -1
    function tick() {
      position = Math.min(audio.currentTime - started, tracks[current].seconds)
      const bar = Math.floor(position * bars.length / tracks[current].seconds)
      if (bar !== lastBar || $('#seek').valueAsNumber !== Math.floor(position)) display()
      lastBar = bar
      frame = requestAnimationFrame(tick)
    }
    tick()
  } catch {
    failed()
  }
}
function failed() {
  stop()
  display()
  $('#error').textContent = '音訊無法播放，請檢查瀏覽器的音訊權限。'
  $('#error').hidden = false
}
function select(index) {
  const resume = Boolean(source)
  stop()
  current = (index + tracks.length) % tracks.length
  position = 0
  const track = tracks[current]
  $('#title').textContent = track.title
  $('#dock-title').textContent = track.title
  showLike()
  $('#genre').textContent = track.genre
  $('#marker').textContent = '0' + (current + 1)
  $('#duration').textContent = stamp(track.seconds)
  $('#seek').max = track.seconds
  $('figure').style.setProperty('--tint', track.hue + 'deg')
  list.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)))
  samples = synthesize(track)
  const step = samples.length / bars.length
  bars.forEach((bar, i) => {
    let peak = 0
    for (let j = Math.floor(i * step); j < (i + 1) * step; j++) peak = Math.max(peak, Math.abs(samples[j]))
    bar.style.height = (6 + peak * 145) + '%'
  })
  if (resume) play()
  else display()
}
$('#play').onclick = () => {
  if (source) {
    stop()
    display()
  } else play()
}
$('#next').onclick = () => sequencing && queue.length ? playNext() : select(current + 1)
$('#prev').onclick = () => select(current - 1)
list.forEach((button, i) => button.onclick = () => select(i))
$('#volume').oninput = event => {
  if (gain) gain.gain.value = event.target.value / 100
}
$('#seek').oninput = event => {
  const resume = Boolean(source)
  stop()
  position = Number(event.target.value)
  if (resume && position < tracks[current].seconds) play()
  else display()
}
window.addEventListener('pagehide', () => { stop(); display() })

const likes = new Set()
const queue = []
let sequencing = false
let favoritesOnly = false
const captions = [
  '夜幕落下，海上的光圈微微起伏。低音維持不動，旋律每半秒向前走一步。',
  '讓第一個音從高處下墜。每一輪在相同位置轉彎，偶爾錯開的泛音帶出殘響。',
  '從慢慢下降的琶音開始，尾端又往上攀升。三首之中，這首留給每個音最多時間。'
]
function showLike() {
  $('#heart').textContent=likes.has(current)?'♥ 已收藏':'♡ 收藏'
  $('#heart').setAttribute('aria-pressed',String(likes.has(current)))
}
function like(i) {
  if (likes.has(i)) likes.delete(i)
  else likes.add(i)
  showLike()
  catalog()
}
function catalog() {
  $('#all').setAttribute('aria-pressed',String(!favoritesOnly))
  $('#liked').setAttribute('aria-pressed',String(favoritesOnly))
  $('#match').textContent=favoritesOnly && !likes.size ? '還沒有收藏，回到所有曲目按收藏。':'共 '+(favoritesOnly?likes.size:tracks.length)+' 首'
  $('#records').innerHTML=tracks.map((t,i)=> favoritesOnly && !likes.has(i) ? '' :
    '<div class="record" data-index="'+i+'"><div class="plate '+['a','b','c'][i]+'" aria-hidden="true"></div><div><h3>'+t.title+'　<time>'+stamp(t.seconds)+'</time></h3>'+
    '<p>'+captions[i]+'</p></div><button data-play="'+i+'">播放</button><button data-like="'+i+'" aria-pressed="'+likes.has(i)+'">'+(likes.has(i)?'取消收藏':'收藏')+'</button>'+
    '<button data-add="'+i+'" '+(queue.includes(i)?'disabled':'')+'>'+(queue.includes(i)?'已加入':'＋ 佇列')+'</button></div>').join('')
}
function drawQueue() {
  $('#playlist').innerHTML=queue.map((index,i)=>'<div class="record"><div><h3>'+(i+1)+'　'+tracks[index].title+'</h3><time>'+stamp(tracks[index].seconds)+'</time></div>'+
    (i?'<button data-up="'+i+'">往前移</button>':'')+'<button data-remove="'+i+'">移除</button></div>').join('')
  $('#left').textContent=queue.length ? '待播 '+queue.length+' 首，共 '+queue.reduce((s,i)=>s+tracks[i].seconds,0)+' 秒。' : '沒有待播曲目。'
  $('#clear').disabled=$('#run').disabled=!queue.length
  catalog()
}
function playNext() {
  if (!queue.length) return
  sequencing=true
  stop()
  select(queue.shift())
  play()
  drawQueue()
}
$('#heart').onclick=()=>like(current)
$('#mini').onclick=()=>$('#play').click()
$('#skip').onclick=()=>$('#next').click()
$('#run').onclick=()=>{playNext();$('#mini').focus()}
$('#clear').onclick=()=>{queue.length=0;sequencing=false;drawQueue();$('[data-page=queue] .link').focus()}
$('#all').onclick=()=>{favoritesOnly=false;catalog()}
$('#liked').onclick=()=>{favoritesOnly=true;catalog()}
$('#records').onclick=event=>{
  const {like:which,play:track,add}=event.target.dataset
  if (which!==undefined) {
    like(Number(which))
    ;($('[data-like="'+which+'"]') || $('#liked')).focus()
  }
  if (track!==undefined) {
    sequencing=false
    stop()
    select(Number(track))
    play()
  }
  if (add!==undefined && !queue.includes(Number(add))) {
    queue.push(Number(add))
    drawQueue()
    $('[data-like="'+add+'"]').focus()
  }
}
$('#playlist').onclick=event=>{
  const {up,remove}=event.target.dataset
  if (up!==undefined) queue.splice(Number(up)-1,0, ...queue.splice(Number(up),1))
  else if (remove!==undefined) queue.splice(Number(remove),1)
  else return
  drawQueue()
  ;($('#playlist button') || $('[data-page=queue] .link')).focus()
}
let focusSong
for (const link of document.querySelectorAll('[data-song]')) link.onclick=()=>{
  favoritesOnly=false
  focusSong=link.dataset.song
  catalog()
}
document.addEventListener('siteview',e=>{
  $('#dock').hidden=e.detail==='home'
  if (e.detail==='catalog' && focusSong!==undefined) {
    const target=$('[data-play="'+focusSong+'"]')
    focusSong=undefined
    requestAnimationFrame(()=>target.focus())
  }
})
drawQueue()
select(0)
