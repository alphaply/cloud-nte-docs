import presets from '../data/presets.json' with { type: 'json' }

// Minutes per run. Entry and the extra cost of three weekly bosses are
// accounting rows only. Neither is a module in the remote catalog.
export const timings = {
  cloud_check: { name:'云游戏检查', pc:0, nas:0 },
  entry: { name:'进场登录', pc:1.2, nas:1.8 },
  redeem: { name:'检查兑换码', pc:0.4, nas:0.6 },
  mail: { name:'邮件与登录奖励', pc:0.4, nas:0.6 },
  stamina: { name:'清体力', pc:3.8, nas:4.7 },
  weekly: { name:'周本 3 次加时', pc:3, nas:3 },
  coffee: { name:'一咖舍领钱', pc:0.5, nas:0.8 },
  furniture: { name:'异象家具', pc:1, nas:1.5 },
  courier: { name:'物流派遣', pc:3.5, nas:5.3 },
  pearls: { name:'展柜收益', pc:0.8, nas:1.2 },
  gifts: { name:'羁遇赠礼', pc:2.5, nas:3.8 },
  bagel: { name:'呗果日常', pc:6.5, nas:8.8 },
  overworld_v2: { name:'锄大地 v2', pc:15.5, nas:17.2 },
  volleyball: { name:'排球周赛', pc:12, nas:14.1 },
  activity_rewards: { name:'活跃与通行证', pc:1, nas:1.4 }
}

export const byId = Object.fromEntries(presets.map(p => [p.id, p]))

// Project only the six known routines for the guide. Keep the nine schema 2
// fragments, including the legacy NAS schedule without redeem, untouched.
function routine(id) {
  const { weekdays, modules } = byId[id]
  const start = ['cloud_check', 'redeem', 'mail']
  return { id, weekdays, modules:[
    ...start.map(kind => ({ kind })),
    ...modules.filter(m => !start.includes(m.kind))
  ] }
}

export const plans = [
  {
    id:'pc', name:'零氪 · 家用 PC', daily:routine('free-pc-daily'), extra:routine('free-pc-sunday'),
    summary:'每天送礼，先核对角色和库存。周日优先打周本、收展柜收益、打排球周赛。'
  },
  {
    id:'nas', name:'零氪 · NAS 极简', daily:routine('free-nas-daily'), extra:routine('free-nas-sunday'),
    summary:'省去赠礼和物流。周日优先打周本、收展柜收益、打排球周赛，先查累计余额。'
  },
  {
    id:'pass', name:'98 元畅玩卡 · 全清', daily:routine('pass-daily'), extra:routine('pass-showcase'),
    league:byId['volleyball-weekly'],
    summary:'周一错峰打排球周赛。周三、周六随日常收展柜收益，不竞价。呗果会公开发帖。'
  }
]

export function slots(plan) {
  return plan.league ? [plan.daily, plan.extra, plan.league] : [plan.daily, plan.extra]
}

const round = value => Math.round(value * 10) / 10

// A single slot shares one login. The website check is outside the game clock.
export function minutes(preset, device, weekly = false) {
  const total = preset.modules.reduce((sum, { kind }) => sum + timings[kind][device], 0)
  return round(total + timings.entry[device] + (weekly ? timings.weekly[device] : 0))
}

export function freeBudget(plan, days, sundays) {
  const normal = minutes(plan.daily, plan.id)
  const sunday = minutes(plan.extra, plan.id, true)
  const daily = round(days * normal)
  const extras = round(sundays * (sunday - normal))
  const used = round(daily + extras)
  const reserve = days // Allow one extra minute per day for variable loading times.
  const limit = days * 15
  return { daily, extras, used, reserve, limit, left:round(limit - used) }
}

export function weekdayLabel(days) {
  if (days.length === 7) return '每天'
  if (days.length === 6 && days.every((d,i) => d === i+1)) return '周一至周六'
  return days.length ? '周' + days.map(d => '一二三四五六日'[d - 1]).join('、') : '—'
}

export function frequency(plan, kind) {
  if (kind === 'entry') return '每天'
  if (kind === 'weekly') return plan.id === 'pass' ? '周一' : '周日'
  const days = slots(plan).filter(p => p.modules.some(m => m.kind === kind)).flatMap(p => p.weekdays)
  return weekdayLabel(days)
}
