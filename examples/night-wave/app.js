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
$('#next').onclick = () => select(current + 1)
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
select(0)
