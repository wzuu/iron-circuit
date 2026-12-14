import { software as sw, select, showroom, enter, matchView, postcard, reset, fidelity } from './render.js'
import { maps, simulate, pilots, plans, stats, Hz, clamp, limit, valid } from './sim.js'
import { home, panel, hud, btn, highlights, result, seconds, action } from './ui.js'
import { icon } from './icons.js'
import { toggle, sound, wake } from './sound.js'
import { level, load, key, settle } from './profile.js'
const $ = (s) => document.querySelector(s),
  root = $('#app'),
  modal = $('#modal'),
  p = load()
let toastTimer,
  screen = 'garage',
  dialog = '',
  draft,
  match,
  entry,
  retry = null,
  img = '',
  time = 0,
  last = 0,
  rate = 1,
  paused = false,
  follow = 0,
  wasPaused = false,
  current = -1
let dirty = true,
  garageFrame = -1
function notify(text) {
  const toast = $('#toast')
  toast.textContent = text
  toast.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2300)
}
function store() {
  try {
    localStorage.setItem(key, JSON.stringify(p))
  } catch {
    notify('当前浏览器无法保存，进度仅本次有效')
  }
}
function options() {
  fidelity(p.fast, p.reduced)
  toggle(p.muted)
  dirty = true
}
options()
const cards = new Map()
const views = ['全局俯视', '45° 斜俯视', '垂直鸟瞰', '跟随我方']
function preview(id) {
  if (!cards.has(id)) {
    cards.set(id, postcard(id))
    dirty = true
  }
  return cards.get(id)
}
if (!Number.isInteger(p.map) || !maps[p.map]) p.map = 0
function garage() {
  const returning = screen !== 'garage'
  screen = 'garage'
  dialog = ''
  draft = null
  modal.innerHTML = ''
  document.body.className = ''
  root.innerHTML = home(p, retry)
  img = preview(p.map)
  if (img) $('#photo').src = img
  dirty = select(p.cfg) || dirty || returning
}
function showPanel() {
  const pos = modal.querySelector('.scroll')?.scrollTop || 0
  modal.innerHTML = panel(dialog, p, draft)
  if (dialog === 'maps') {
    for (const node of modal.querySelectorAll('[data-card]')) node.src = preview(+node.dataset.card)
  }
  if ($('.mapPic')) $('.mapPic').src = img
  modal.querySelector('.scroll').scrollTop = pos
}
function open(name) {
  dialog = name
  draft = structuredClone(p.cfg)
  modal.innerHTML = ''
  showPanel()
}
function close() {
  if (screen === 'garage') {
    garage()
    return
  }
  modal.innerHTML = ''
  dialog = ''
  paused = wasPaused
  updateControls()
}
function launch(cfg, bot, seed, official, saved = null, map = saved ? (saved.map ?? 0) : p.map) {
  const rival = pilots[bot]
  match = simulate([structuredClone(cfg), rival], seed, true, false, map)
  Object.assign(match, { official, bot })
  entry = saved
  retry = null
  begin(!!saved)
}
function begin(replay, at = 0) {
  screen = replay ? 'replay' : 'live'
  paused = false
  dialog = ''
  time = at
  current = -1
  rate = 1
  follow = Number.isInteger(p.view) && views[p.view] ? p.view : 0
  modal.innerHTML = ''
  document.body.className = 'playing' + (replay ? ' replaying' : '')
  root.innerHTML = hud(match, replay)
  enter(match)
  dirty = true
  updateControls()
  last = performance.now()
  if (!at) sound('start')
}
function finish() {
  if (!entry) {
    const firstWin = match.official && match.winner === 0 && !p.medals.includes(match.bot)
    const before = level(p.xp)
    entry = settle(p, match, match.bot, match.official)
    store()
    if (firstWin)
      notify(
        p.medals.length === 6
          ? '赛季全胜 · 集齐六枚对手奖章'
          : '获得对手奖章 · ' + pilots[match.bot].name + '　' + p.medals.length + '/6',
      )
    if (before !== level(p.xp)) notify('车队升级 · LV.' + level(p.xp) + (before < 3 ? '　新涂装已解锁' : ''))
    sound(match.winner === 0 ? 'win' : 'loss')
  }
  screen = 'result'
  dialog = ''
  paused = true
  time = match.tick
  root.innerHTML = ''
  modal.innerHTML = result(match, entry)
  dirty = true
}
function updateControls() {
  const pause = $('[data-a=pause]')
  if (!pause) return
  pause.innerHTML = icon(paused ? 'play' : 'pause')
  pause.title = paused ? '播放' : '暂停'
  pause.ariaLabel = pause.title
  $('[data-a=speed]').textContent = rate + '×'
  $('[data-a=view]').classList.toggle('on', !!follow)
  $('[data-a=view]').title = views[follow] + ' · 切换视角 (V)'
  $('#cameraName').textContent = views[follow]
  $('[data-a=audio]').innerHTML = icon(p.muted ? 'mute' : 'sound')
}
function prompt(kind) {
  wasPaused = paused
  paused = true
  dialog = kind
  updateControls()
  const exit = kind === 'quit'
  modal.innerHTML =
    '<aside class="' +
    (exit ? 'confirm' : '') +
    '"><div class="panelHead"><h2>' +
    (exit ? '离开比赛？' : '关键事件') +
    '</h2>' +
    btn('close', icon('close'), 'square', '关闭') +
    '</div><div class="scroll">' +
    (exit
      ? '<p>本场尚未结算，退出不会获得积分和经验。</p><div class="actions">' +
        btn('close', '继续对战', 'primary') +
        btn('back', '退出对战', 'outline') +
        '</div>'
      : highlights(match, time)) +
    '</div></aside>'
}
function display() {
  const n = Math.floor(time),
    frame = match.frames[n],
    z = frame.zone
  const points = matchView(match, time, follow)
  const overlap = Math.abs(points[0][0] - points[1][0]) < 78 && Math.abs(points[0][1] - points[1][1]) < 36
  if (screen === 'result') return
  for (let i = 0; i < 2; i++) {
    const a = frame.cars[i],
      el = $('#car' + i),
      xy = points[i]
    $('#sc' + i).textContent = z.score[i]
    const max = stats(match.configs[i]).hp
    if (overlap) xy[0] += points[0][0] <= points[1][0] !== !!i ? -34 : 34
    const site = frame.supplies[i],
      pin = $('#box' + i),
      [sx, sy] = points[2 + i]
    pin.hidden = !site.wait || sx < 10 || sx > innerWidth - 10
    pin.textContent = (site.kind ? '过载 ' : '维修 ') + Math.ceil(site.wait / Hz) + 's'
    pin.style.transform = 'translate(' + sx + 'px,' + sy + 'px) translate(-50%,-50%)'
    const x = clamp(xy[0], 39, innerWidth - 39)
    el.style.transform = 'translate(' + x + 'px,' + xy[1] + 'px) translate(-50%,-100%)'
    el.hidden = xy[0] < 0 || xy[0] > innerWidth || xy[1] < 40 || xy[1] > innerHeight
    el.innerHTML = a.dead
      ? '复位 ' + Math.ceil(a.dead / Hz) + 's'
      : (a.buff ? '⚡ ' : a.guard ? '◆ ' : '') +
        a.hp +
        '<i><em style="width:' +
        (100 * a.hp) / max +
        '%"></em></i>'
  }
  $('#clock').textContent = seconds(Math.ceil(limit - time / Hz))
  $('#zone').textContent =
    n < 120
      ? '开放倒计时 ' + Math.ceil(4 - time / Hz)
      : z.contest
        ? '争夺中 · 冻结'
        : z.scoring
          ? (z.scoring > 0 ? '我方' : '敌方') + '得分中'
          : z.owner
            ? '反向接管'
            : z.level
              ? '接入中'
              : '信标开放'
  $('#progress').style.cssText =
    'width:' + (Math.abs(z.level) * 100) / 60 + '%;background:' + (z.level < 0 ? 'var(--red)' : 'var(--gold)')
  const a = frame.cars[0]
  $('#intent').textContent = a.intent
  $('#why').textContent = a.dead ? '复位倒计时 ' + (a.dead / Hz).toFixed(1) + ' 秒' : a.why
  if (screen === 'replay') {
    $('#now').textContent = seconds(time / Hz)
    $('#seek').value = n
  }
  const feed = match.events
    .filter(
      (e) => e.tick <= n && e.tick > n - 65 && ['kill', 'capture', 'neutral', 'pickup'].includes(e.type),
    )
    .at(-1)
  $('#feed').textContent = feed ? action(feed) : ''
  if (current >= 0 && n >= current)
    for (const e of match.events) if (e.tick > current && e.tick <= n) sound(e.type)
  current = n
}
function loop(ms) {
  requestAnimationFrame(loop)
  const dt = Math.max(0, ms - last)
  last = ms
  if (document.hidden) return
  if (screen === 'garage') {
    if (!dirty && (sw || p.reduced || dialog || ms - garageFrame < 42)) return
    garageFrame = ms
    showroom(ms / 1000)
    dirty = false
    $('#boot')?.remove()
    return
  }
  if (!paused) {
    time = Math.min(match.tick, time + Math.min(dt, 1000) * Hz * 0.001 * rate)
    dirty = true
  }
  if (dirty) {
    display()
    dirty = false
  }
  if (time >= match.tick && screen !== 'result' && !paused) finish()
}
document.addEventListener('visibilitychange', () => {
  last = performance.now()
})
window.addEventListener('resize', () => {
  dirty = true
})
$('#view').addEventListener('lostpointercapture', () => {
  dirty = true
})
$('#view').addEventListener('pointermove', (e) => {
  if (e.buttons) dirty = true
})
async function trials() {
  dialog = 'lab'
  showPanel()
  const output = $('#trials')
  const configs = [
    draft,
    ...plans.map((a, i) => ({ ...draft, plan: i, heal: a.heal, dodge: a.dodge, rule: 0 })),
  ]
  const bot = pilots[p.rival]
  for (let i = 0; i < configs.length; i++) {
    let win = 0,
      draw = 0,
      diff = 0
    for (let j = 0; j < 8; j++) {
      await new Promise((resolve) => setTimeout(resolve, 1))
      if (!output.isConnected) return
      const m = simulate([configs[i], bot], 600 + Math.floor(j / 2), false, !!(j % 2), p.map)
      win += m.winner === 0
      draw += m.winner < 0
      diff += m.score[0] - m.score[1]
    }
    if (!i) output.innerHTML = ''
    output.insertAdjacentHTML(
      'beforeend',
      btn(
        'chooseTrial:' + i,
        '<div>' +
          (i ? plans[i - 1].name : '当前指令') +
          '<small>' +
          win +
          ' 胜 ' +
          draw +
          ' 平 ' +
          (8 - win - draw) +
          ' 负　场均分差 ' +
          (diff > 0 ? '+' : '') +
          (diff / 8).toFixed(1) +
          '</small></div><b>' +
          Math.round((100 * win) / 8) +
          '%</b>' +
          icon('right', 17),
        'row choice ' + (!i ? 'on' : ''),
      ),
    )
  }
  output.insertAdjacentHTML('beforeend', '<p>百分比为试跑胜率。小样本仅供比较，不保证下一场的结果。</p>')
}
function press(key) {
  const [id, v] = key.split(':'),
    i = Number(v)
  switch (id) {
    case 'home':
    case 'back':
      garage()
      break
    case 'reset':
      reset()
      dirty = true
      break
    case 'build':
    case 'league':
    case 'settings':
    case 'tactic':
    case 'profile':
    case 'history':
      open(id)
      break
    case 'chooseMap':
      if (i !== p.map) retry = null
      p.map = i
      store()
      garage()
      notify(maps[i].name)
      break
    case 'maps':
    case 'rules':
      open(id)
      break
    case 'close':
      close()
      break
    case 'next':
    case 'prev':
    case 'tank':
      p.cfg.type = id === 'tank' ? i : (p.cfg.type + (id === 'next' ? 1 : 2)) % 3
      store()
      reset()
      dirty = true
      garage()
      break
    case 'audio':
      p.muted = !p.muted
      toggle(p.muted)
      store()
      if (screen === 'garage') garage()
      else updateControls()
      break
    case 'toggle':
      p[v] = !p[v]
      store()
      options()
      showPanel()
      break
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen()
      else if (document.documentElement.requestFullscreen)
        document.documentElement.requestFullscreen().catch(() => notify('此浏览器未允许全屏'))
      else notify('此浏览器未支持全屏')
      break
    case 'rival':
      p.rival = i
      retry = null
      store()
      garage()
      notify('联赛对手 · ' + pilots[i].name)
      break
    case 'plan':
      Object.assign(draft, { plan: i, heal: plans[i].heal, dodge: plans[i].dodge })
      showPanel()
      break
    case 'lab':
      trials()
      break
    case 'returnPlan':
      dialog = 'tactic'
      showPanel()
      break
    case 'chooseTrial':
      if (i)
        Object.assign(draft, { plan: i - 1, heal: plans[i - 1].heal, dodge: plans[i - 1].dodge, rule: 0 })
      dialog = 'tactic'
      showPanel()
      break
    case 'rule':
      draft.rule = i
      showPanel()
      break
    case 'dodge':
      draft.dodge = i
      showPanel()
      break
    case 'plus':
    case 'minus': {
      const c = structuredClone(draft)
      c.slots[i] += id === 'plus' ? 1 : -1
      if (valid(c)) draft = c
      showPanel()
      break
    }
    case 'skin':
      if (level(p.xp) <= i) {
        notify('达到 LV.' + (i + 1) + ' 可解锁')
        break
      }
      draft.skin = i
      select(draft)
      dirty = true
      showPanel()
      break
    case 'saveBuild':
    case 'savePlan':
      p.cfg = draft
      store()
      garage()
      notify(id === 'savePlan' ? 'AI 战术已应用' : '装配已保存')
      break
    case 'launch':
      launch(p.cfg, p.rival, retry?.seed ?? 10000 + Math.floor(Math.random() * 90000), !retry)
      break
    case 'clearRetry':
      retry = null
      garage()
      break
    case 'pause':
      paused = !paused
      last = performance.now()
      updateControls()
      break
    case 'speed':
      rate = { 1: 2, 2: 4, 4: 8, 8: 0.5, 0.5: 1 }[rate]
      updateControls()
      break
    case 'view':
      follow = (follow + 1) % views.length
      dirty = true
      updateControls()
      p.view = follow
      store()
      if (innerWidth <= 900) notify(views[follow])
      break
    case 'quit':
      if (screen === 'replay') finish()
      else prompt('quit')
      break
    case 'events':
      prompt('events')
      break
    case 'event': {
      const at = Math.max(0, match.events[i].tick - 2 * Hz)
      if (screen === 'result') begin(true, at)
      else {
        time = at
        current = -1
        close()
        paused = false
        rate = 1
        last = performance.now()
        dirty = true
        updateControls()
      }
      break
    }
    case 'finish':
      finish()
      break
    case 'log': {
      const e = p.log[i]
      if (e.version !== 1) {
        notify('这场比赛使用了不同的规则版本')
        break
      }
      launch(e.cfg, e.rival, e.seed, e.official, e)
      break
    }
    case 'replay':
      begin(true)
      break
    case 'adjust':
      p.cfg = structuredClone(match.configs[0])
      p.rival = match.bot
      p.map = match.map
      retry = { seed: match.seed }
      store()
      garage()
      open('tactic')
      break
    case 'rematch':
      launch(match.configs[0], match.bot, match.seed, false, null, match.map)
      break
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) {
    if (e.target === modal && dialog) close()
    return
  }
  if (b.disabled) return
  wake()
  sound('ui')
  press(b.dataset.a)
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'heal') {
    draft.heal = Number(e.target.value)
    $('#healVal').textContent = draft.heal + '%'
  } else if (e.target.id === 'seek') {
    time = Number(e.target.value)
    current = -1
    dirty = true
    paused = true
    updateControls()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (dialog) close()
    else if (screen === 'result') garage()
    else if (screen !== 'garage') press('quit')
    return
  }
  if (dialog || e.target.tagName === 'INPUT') return
  if ((screen === 'live' || screen === 'replay') && e.code === 'KeyV') press('view')
  if (screen === 'garage' && e.key.startsWith('Arrow')) press(e.key === 'ArrowLeft' ? 'prev' : 'next')
  if ((screen === 'live' || screen === 'replay') && e.code === 'Space') {
    e.preventDefault()
    press('pause')
  }
})
garage()

$('#photo').src = img
requestAnimationFrame(loop)
