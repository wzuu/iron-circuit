let ctx,
  out,
  noise,
  last = 0,
  mute = false
export function toggle(silent) {
  mute = silent
  if (out) out.gain.value = silent ? 0 : 0.38
}
export function wake() {
  if (mute || !window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.38
    out.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') ctx.resume()
}
function note(freq, end, duration, vol, wave = 'sine', delay = 0) {
  const t = ctx.currentTime + delay,
    g = ctx.createGain()
  let src, voice
  if (wave === 'noise') {
    src = ctx.createBufferSource()
    src.buffer = noise
    voice = ctx.createBiquadFilter()
    voice.type = 'lowpass'
    src.connect(voice)
  } else {
    src = ctx.createOscillator()
    src.type = wave
    voice = src
  }
  voice.frequency.setValueAtTime(freq, t)
  voice.frequency.exponentialRampToValueAtTime(end, t + duration)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  voice.connect(g)
  g.connect(out)
  src.start(t)
  src.stop(t + duration + 0.01)
}
export function sound(k) {
  if (!ctx || mute) return
  if (k === 'fire' || k === 'hit' || k === 'spark') {
    if (ctx.currentTime - last < 0.07) return
    last = ctx.currentTime
  }
  if (k === 'fire' || k === 'kill') {
    const big = k === 'kill'
    note(138, 31, big ? 0.72 : 0.29, 0.92, 'triangle')
    note(big ? 1550 : 830, 54, big ? 0.94 : 0.38, big ? 1.32 : 0.95, 'noise')
  } else if (k === 'hit' || k === 'spark') {
    note(3742, 192, 0.18, 0.52, 'noise')
    note(838, 330, 0.16, 0.135)
  } else if (k === 'pickup' || k === 'spawn') {
    note(482, 630, 0.19, 0.3)
    note(882, 1050, 0.28, 0.21, 'sine', 0.085)
  } else if (k === 'capture' || k === 'neutral') {
    note(315, 315, 0.4, 0.29)
    note(630, 630, 0.41, 0.26, 'triangle', 0.13)
  } else if (k === 'win' || k === 'loss' || k === 'start') {
    const ar = k === 'win' ? [330, 494, 660, 831, 988] : k === 'loss' ? [330, 293, 247, 165] : [261, 392, 523]
    ar.forEach((v, i) => note(v, v, 0.62, 0.44, 'triangle', i * 0.123))
  } else {
    note(1290, 493, 0.07, 0.17)
    note(3790, 700, 0.09, 0.13, 'noise')
  }
}
