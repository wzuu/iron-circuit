import { maps } from './sim.js'
import { chassis, stats, pilots, plans, Hz, limit, target } from './sim.js'
import { level, rank } from './profile.js'
import { icon as I, brand } from './icons.js'
import { skins } from './model.js'
export const pad = (n) => String(n).padStart(2, '0')
export const seconds = (t) => pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60))
export const who = (i) => (i ? '敌方' : '我方')
export const action = (e) =>
  who(e.id) +
  {
    kill: '击毁对手',
    pickup: e.value ? '获得过载' : '恢复耐久',
    capture: '占领信标',
    neutral: '解除控制',
    spawn: '重返赛场',
  }[e.type]

const navs = [
  ['garage', '车库', 'home'],
  ['ai', 'AI 战术', 'tactic'],
  ['trophy', '竞技联赛', 'league'],
  ['history', '战斗记录', 'history'],
]
const ranks = ['基础', '入门', '进阶', '精英', '专家', '王牌']
export const btn = (id, txt, cls = '', title = '') =>
  `<button data-a="${id}" class="${cls}" ${title ? 'aria-label="' + title + '" title="' + title + '"' : ''}>${txt}</button>`
const square = (id, ico, txt) => btn(id, I(ico), 'square', txt)
const tag = (t, c = '') => `<span class="tag ${c}">${t}</span>`
const sub = (t, n = '') => `<div class="sub">${t}<span>${n}</span></div>`
const num = (n) => (n > 0 ? '+' + n : String(n))
function attrs(cfg) {
  const a = stats(cfg)
  return [
    ['fire', '火力', a.power, 41],
    ['shield', '耐久', a.hp, 190],
    ['speed', '机动', a.speed.toFixed(1), 8.2],
  ]
    .map(
      ([i, n, v, cap]) =>
        `<div class="stat">${I(i, 18)}${n}<div class="segments"><i style="width:${(v / cap) * 100}%"></i></div><b>${v}</b></div>`,
    )
    .join('')
}
export function home(p, retry) {
  const cfg = p.cfg,
    c = chassis[cfg.type],
    bot = pilots[p.rival]
  return `<div class="shade"></div>
 <header><div class="brand">${brand}<div>铸锋<small>IRON CIRCUIT</small></div></div>
 <nav>${navs.map(([i, n, id]) => btn(id, I(i) + n, id === 'home' ? 'active' : '')).join('')}</nav>
 <div class="utility">${btn('profile', I('rank', 31) + '<div>' + rank(p.mmr) + ' <b>' + p.mmr + '</b><small>LV. ' + pad(level(p.xp)) + ' <i><em style="width:' + (100 * (p.xp % 300)) / 300 + '%"></em></i></small></div>', 'profileBtn')}
 ${square('audio', p.muted ? 'mute' : 'sound', p.muted ? '开启声音' : '关闭声音')}${square('settings', 'settings', '设置')}</div></header>
 <section class="details">
 <div class="serial"><i></i>${['M', 'H', 'L'][cfg.type]}-${c.no} <span>/</span> ${c.model}</div>
 <h1>${c.name}</h1>
 <div class="role">${I('tank', 22)}${c.role}</div>
 <div class="stats">${attrs(cfg)}</div>
 ${btn('build', I('tool') + '改装坦克', 'outline mod')}
 </section>
 <div class="rotate">${btn('reset', I('rotate', 20) + '拖动旋转模型', 'hint', '重置视角')}</div>
 <div class="switcher">${square('prev', 'left', '上一辆坦克')}<div>${chassis.map((v, i) => btn('tank:' + i, '<i></i>', i === cfg.type ? 'on' : '', v.name)).join('')}</div>${square('next', 'right', '下一辆坦克')}</div>
 <footer>
 <button class="map" data-a="maps"><img id="photo" alt="${maps[p.map].name}"><div><small>${pad(p.map + 1)} <em>/</em> 选择地图</small><strong>${maps[p.map].name} ${I('right', 15)}</strong></div></button>
 ${btn('tactic', I('ai', 28) + '<div><small>AI 战术</small><strong>' + plans[cfg.plan].name + '</strong></div>' + I('right', 17), 'footitem')}
 ${btn('league', I('trophy', 28) + '<div><small>' + (retry ? '原种子练习' : '联赛对手') + '</small><strong>' + bot.name + ' <b>' + bot.rating + '</b></strong></div>' + I('right', 17), 'footitem')}
 ${btn('launch', '<span>' + (retry ? '再战此局' : '开始对战') + '</span>' + I('go', 27), 'primary start')}
 </footer>
 ${retry ? btn('clearRetry', '练习 #' + retry.seed + '　退出练习 ' + I('close', 16), 'retry') : ''}`
}
export function panel(id, p, draft) {
  let title = '',
    contents = '',
    foot = ''
  const cfg = draft || p.cfg
  if (id === 'build') {
    title = '改装坦克'
    const used = cfg.slots.reduce((a, b) => a + b, 0)
    contents = `<h3>${chassis[cfg.type].name} <small>/ ${chassis[cfg.type].model}</small></h3>${attrs(cfg)}
  ${sub('装配功率', used + ' / 4')}<p>分配 4 点功率，每项最多 3 点。拆卸免费。</p>
  ${['增压核心', '复合装甲', '动力组件'].map((name, i) => `<div class="row slot">${I(['fire', 'shield', 'speed'][i])}<div>${name}<small>${['火力 +2', '耐久 +12', '机动 +0.48'][i]} / 点</small></div><div class="counter"><button data-a="minus:${i}" ${!cfg.slots[i] ? 'disabled' : ''}>${I('minus', 17)}</button><b>${cfg.slots[i]}</b><button data-a="plus:${i}" ${cfg.slots[i] >= 3 || used >= 4 ? 'disabled' : ''}>${I('plus', 17)}</button></div></div>`).join('')}
  ${sub('车身涂装', 'LV. ' + level(p.xp))}<div class="choices">${skins.map((n, i) => btn('skin:' + i, '<i class="swatch s' + i + '"></i>' + n + (level(p.xp) < i + 1 ? ' · LV.' + (i + 1) : ''), cfg.skin === i ? 'on' : '')).join('')}</div>`
    foot = btn('saveBuild', I('check') + '保存装配', 'primary')
  } else if (id === 'tactic') {
    title = 'AI 战术'
    contents =
      sub('行为指令') +
      plans
        .map(({ name, desc }, i) =>
          btn(
            'plan:' + i,
            I(['shield', 'bolt', 'aim'][i], 24) +
              '<div>' +
              name +
              '<small>' +
              desc +
              '</small></div>' +
              I(cfg.plan === i ? 'check' : 'right', 18),
            'row choice ' + (cfg.plan === i ? 'on' : ''),
          ),
        )
        .join('') +
      sub('维修阈值', '<b id="healVal">' + cfg.heal + '%</b>') +
      `<input id="heal" type="range" min="0" max="80" step="5" value="${cfg.heal}" aria-label="维修阈值"><p>耐久降至阈值且有维修箱时，优先维修。设为 0 关闭。落后且时间或比分告急时强制回防。</p>` +
      sub('规避偏好') +
      '<div class="choices">' +
      ['稳住阵位', '均衡规避', '积极闪避']
        .map((n, i) => btn('dodge:' + i, n, i === cfg.dodge ? 'on' : ''))
        .join('') +
      '</div><p>积极规避能更早响应威胁，也更容易离开据点。</p>'
    contents +=
      sub('比分条件', '优先于基本指令') +
      '<div class="choices">' +
      ['无条件', '领先守点', '落后追击']
        .map((n, i) => btn('rule:' + i, n, i === (cfg.rule || 0) ? 'on' : ''))
        .join('') +
      '</div><p>领先守点时放弃维修。落后追击在对手接近时生效，紧急回防仍优先。</p>'
    foot =
      '<div class="tacticFoot">' +
      btn('lab', '战术推演', 'outline') +
      btn('savePlan', I('save') + '应用战术', 'primary') +
      '</div>'
  } else if (id === 'lab') {
    title = '战术推演'
    contents =
      sub('对手 · ' + pilots[p.rival].name, chassis[cfg.type].name) +
      '<p>使用当前车体和装配。每种战术以 4 个相同种子交换出生位，各试跑 8 场。点击结果可载入预设，训练不改变积分。</p><div id="trials">正在模拟对局…</div>'
    foot = btn('returnPlan', I('left') + '返回战术', 'outline')
  } else if (id === 'league') {
    title = '竞技联赛'
    contents =
      `<div class="featured">${I('trophy', 36)}<div>铸造厂赛季<small>${p.medals.length === 6 ? '联赛全制霸 · 6 枚奖章' : '本地 AI 联赛 · 已击败 ' + p.medals.length + ' / 6'}</small></div><b>${p.mmr} 分</b></div>
  <p>选择对手参加积分赛。挑战更高分对手获胜可得到更多积分。每个击败过的对手会留下奖章。</p>` +
      pilots
        .map((a, i) =>
          btn(
            'rival:' + i,
            `<b>0${i + 1}</b><div>${a.name} ${tag(ranks[i])}<small>${chassis[a.type].name} · ${plans[a.plan].name}</small></div>${p.medals.includes(i) ? I('trophy', 18) : ''}<b>${a.rating}</b>${I(i === p.rival ? 'check' : 'right', 16)}`,
            'row choice ' + (i === p.rival ? 'on' : ''),
          ),
        )
        .join('')
  } else if (id === 'profile') {
    title = '车队档案'
    contents = `<div class="featured">${I('rank', 44)}<div>${rank(p.mmr)} · ${p.mmr}<small>LV. ${level(p.xp)}　${p.xp % 300} / 300 XP</small></div></div>
  ${sub('本地联赛', '胜率 ' + (p.games ? Math.round((100 * p.wins) / p.games) : 0) + '%')}<p>${p.games} 场正式比赛 · ${p.wins} 场胜利 · ${p.medals.length} / 6 枚对手奖章</p>
  ${sub('涂装收藏')}${skins.map((s, i) => '<div class="row"><i class="swatch s' + i + '"></i>' + s + '<b>' + (level(p.xp) > i ? '已拥有' : 'LV. ' + (i + 1) + ' 解锁') + '</b></div>').join('')}
  <p>联赛胜利 +120 XP，平局 +90 XP，落败 +60 XP。每 300 XP 晋一级。积分达到 1050 / 1180 / 1300 依次晋升白银、黄金和铸锋大师。</p>`
    foot = btn('league', '挑战对手 ' + I('right'), 'primary')
  } else if (id === 'history') {
    title = '战斗记录'
    contents = p.log.length
      ? '<p>本机最近 24 场 · 点击记录观看回放</p>' +
        p.log
          .map((e, i) =>
            btn(
              'log:' + i,
              `<strong class="${['gold', 'red', ''][e.winner < 0 ? 2 : e.winner]}">${outcome(e.winner)}</strong><div>${chassis[e.cfg.type].name} vs ${pilots[e.rival].name}<small>${maps[e.map ?? 0].name} · ${new Date(e.date).toLocaleDateString()} · ${e.official ? '联赛 ' + num(e.gain) : '练习'}</small></div><b>${e.score.join(' : ')}</b>${I('replay')}`,
              'row choice',
            ),
          )
          .join('')
      : '<div class="empty">' +
        I('history', 42) +
        '<h3>暂无战斗记录</h3><p>完成第一场对战后，在此查看结果和回放。</p></div>'
  } else if (id === 'settings') {
    title = '设置'
    contents =
      [
        ['muted', '静音', '关闭操作和比赛音效'],
        ['fast', '性能模式', '降低渲染分辨率'],
        ['reduced', '减少动效', '减少粒子和待机动作'],
      ]
        .map(([k, n, h]) =>
          btn(
            'toggle:' + k,
            '<div>' + n + '<small>' + h + '</small></div><i class="toggle ' + (p[k] ? 'on' : '') + '"></i>',
            'row choice',
          ),
        )
        .join('') +
      btn('full', I('expand') + ' 切换全屏', 'row choice') +
      btn('rules', I('info') + ' 玩法说明', 'row choice') +
      '<p>游戏数据保存在当前浏览器。清理本地数据将清除档案。<br>IRON CIRCUIT　/　1.1</p>'
  } else if (id === 'maps') {
    title = '选择地图'
    contents = maps
      .map((m, i) =>
        btn(
          'chooseMap:' + i,
          `<img data-card="${i}" alt=""><div><small>0${i + 1} / 信标争夺</small>${m.name}<small>${m.hint}</small></div>${I(i === p.map ? 'check' : 'right', 18)}`,
          'row choice arenaCard ' + (i === p.map ? 'on' : ''),
        ),
      )
      .join('')
    foot = btn('rules', I('info') + '玩法说明', 'outline')
  } else if (id === 'rules') {
    title = maps[p.map].name
    contents = `<img class="mapPic" alt="${maps[p.map].name}">${sub(pad(p.map + 1) + '　信标争夺', '1 V 1')}
  <p>你负责构筑和指令，两辆坦克自动作战。4 秒后中心 A 点开放。独占 2 秒接入信标，此后每秒积 1 分，离开后仍可继续得分。</p>
  <p>两车同时在圈内时进度和计分冻结。对手独占会先停止你的得分，清空控制后重新占领。击毁后 4 秒复活。</p>
  ${sub('补给和胜负')}<p>绿色维修箱恢复 52 点耐久，蓝色过载箱加速攻击 7 秒。拾取后 12 秒补充。</p>
  <p>先得 30 分或 90 秒结束时领先获胜。同分比较有效伤害，再同为平局。赛后可调整配置原种子练习，不重复结算奖励。</p>`
    foot = btn('close', '明白了', 'primary')
  }
  return `<aside><div class="panelHead"><h2>${title}</h2>${square('close', 'close', '关闭')}</div><div class="scroll">${contents}</div>${foot ? '<div class="foot">' + foot + '</div>' : ''}</aside>`
}
export function outcome(winner) {
  return winner < 0 ? '平局' : winner === 0 ? '胜利' : '落败'
}
export function hud(match, replay) {
  const bot = match.configs[1]
  return `<div class="scorebar">${match.configs.map((cfg, i) => `<div class="side side${i}"><div><span>${i ? bot.name : '我方'} · ${chassis[cfg.type].name}</span><small>${plans[cfg.plan].name}</small></div><b id="sc${i}">0</b></div>`).join('')}
 <div class="clock"><b id="clock"></b><small id="zone"></small><i id="progress"></i></div></div>
 <div class="battleStatus">${tag(replay ? '回放' : match.official ? '联赛' : '练习')}<span>${maps[match.map].name}　/　${target} 分</span></div>
 ${btn('quit', I('exit'), 'quit square', '退出对战')}
 <span id="cameraName"></span><div id="feed"></div><div class="supply" id="box0"></div><div class="supply" id="box1"></div>
 <div class="carLabel" id="car0"></div><div class="carLabel red" id="car1"></div>
 <div class="console"><div class="decision">${I('ai', 25)}<div><strong id="intent"></strong><small id="why"></small></div></div>
 <div class="transport">${square('pause', 'pause', '暂停')}${btn('speed', '1×', 'speed')}${square('view', 'eye', '切换视角 (V)')}${square('events', 'history', '关键事件')}${square('audio', 'sound', '切换声音')}${btn('finish', replay ? '返回结果' : '跳至结算', 'outline')}</div></div>
 ${replay ? '<div class="scrub"><b id="now"></b><input type="range" min="0" max="' + match.tick + '" value="0" id="seek" aria-label="回放进度"><b>' + seconds(match.tick / Hz) + '</b></div>' : ''}`
}
export function highlights(match, upTo = Infinity) {
  return (
    match.events
      .map((e, i) => [e, i])
      .filter(([e]) => e.tick <= upTo && ['kill', 'capture', 'neutral', 'pickup'].includes(e.type))
      .map(([e, i]) =>
        btn(
          'event:' + i,
          `<b>${seconds(e.tick / Hz)}</b><div class="${e.id ? 'red' : 'gold'}">${action(e)}<small>我方 · ${match.frames[e.tick].cars[0].why}</small></div>${I('replay', 18)}`,
          'row choice event',
        ),
      )
      .join('') || '<p>还没有关键事件</p>'
  )
}
export function result(match, entry) {
  const { winner, score, summary, seed, configs } = match
  const cmp = entry.comparison
  const note = cmp
    ? '上次 ' + cmp.score.join(' : ') + '　净胜分变化 ' + num(cmp.change)
    : winner === 1 && summary[0].damage > summary[1].damage
      ? '伤害领先，回看敌方接管信标前的走位。'
      : winner === 1 && !summary[0].items
        ? '本局未拿到补给，可用战术推演对比指令。'
        : ''
  return `<section class="result"><div class="reportHead"><small>${entry.official ? 'AI 联赛' : '练习赛'}　/　${maps[match.map].name}　 #${seed}</small>${square('back', 'close', '回到车库')}</div><div class="reportGrid">
 <div class="outcome"><h2 class="${winner === 1 ? 'red' : 'gold'}">${outcome(winner)}</h2><strong>${score[0]} <em>:</em> ${score[1]}</strong><p>${score[0] === score[1] ? '同分比较有效伤害' : '信标积分'} · ${seconds(match.tick / Hz)}　${entry.official ? '积分 ' + num(entry.gain) + '　+' + entry.xp + ' XP' : '不计积分'}</p>
 ${note ? '<div class="measure">' + note + '</div>' : ''}<div class="compare"><b>${chassis[configs[0].type].name}</b><span>VS</span><b>${configs[1].name}</b></div>
 ${[
   ['inside', '圈内时间'],
   ['damage', '有效伤害'],
   ['kills', '击毁'],
   ['items', '补给'],
 ]
   .map(([k, n]) => {
     const val = (i) => (k === 'inside' ? (summary[i][k] / Hz).toFixed(1) + 's' : summary[i][k])
     return '<div class="compare"><b>' + val(0) + '</b><span>' + n + '</span><b>' + val(1) + '</b></div>'
   })
   .join('')}</div>
 <div class="keyframes">${sub('关键事件', '点击回看')}<div class="scroll">${highlights(match)}</div></div></div>
 <div class="actions">${btn('replay', I('replay') + '完整回放', 'outline')}${btn('adjust', '调整配置', 'outline')}${btn('rematch', '再战此局', 'outline')}${btn('back', '回到车库', 'primary')}</div></section>`
}
