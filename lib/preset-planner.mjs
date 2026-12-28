// This is the v1.0.1 guide. Keep legacy schema 2 copy out of the browser bundle.
export const city = { id:'city-vitality-fast', name:'都市活力 1-1 速刷' }

// Minutes per run. Entry and the extra cost of three weekly bosses are
// accounting rows only. Neither is a module in the remote catalog.
export const timings = {
  entry: { name:'进场登录', pc:1.2, nas:1.8 },
  cloud_check: { name:'云游戏检查', pc:0, nas:0 },
  redeem: { name:'检查兑换码', pc:0.4, nas:0.6 },
  mail: { name:'邮件与登录奖励', pc:0.4, nas:0.6 },
  stamina: { name:'清体力', pc:4.6, nas:5.7 },
  weekly: { name:'周本 3 次加时', pc:3, nas:3 },
  coffee: { name:'一咖舍领钱', pc:0.5, nas:0.8 },
  furniture: { name:'异象家具', pc:1, nas:1.5 },
  courier: { name:'物流派遣', pc:3.5, nas:5.3 },
  pearls: { name:'展柜收益', pc:0.8, nas:1.2 },
  gifts: { name:'羁遇赠礼', pc:2.5, nas:3.8 },
  volleyball: { name:'排球周赛', pc:12, nas:14.1 },
  city_vitality: { name:'一咖舍 1-1 兜底', pc:5.1, nas:5.9 },
  overworld_v2: { name:'锄大地 v2', pc:15.5, nas:17.2 },
  activity_rewards: { name:'活跃与通行证', pc:1, nas:1.4 },
  bagel: { name:'呗果日常', pc:6.5, nas:8.8 }
}

function routine(id, weekdays, ...afterFurniture) {
  const monday = weekdays.includes(1)
  const params = {
    auto_weekly_first:monday, prefer_game_cultivation:!monday, prefer_double_claim:true,
    stamina_budget:240, stamina_reserve:0
  }
  const kinds = ['cloud_check','redeem','mail','stamina','coffee','furniture', ...afterFurniture, 'activity_rewards']
  return { id, weekdays, modules:kinds.map(kind => kind === 'stamina' ? { kind, params } : { kind }) }
}

export const free = {
  id:'free', name:'零氪 / 免费时长',
  summary:'PC 和 NAS 共用。每天收家具、派物流，周一接着打排球，周日收展柜收益。',
  slots:[
    routine('free-monday', [1], 'courier','volleyball'),
    routine('free-pc-daily', [2,3,4,5,6], 'courier'),
    routine('free-pc-sunday', [7], 'pearls','courier','city_vitality')
  ]
}

const allClear = ['gifts','overworld_v2']
export const pass = {
  id:'pass', name:'98 元畅玩卡 · 全清',
  summary:'每天加赠礼和锄大地 v2。周一另开时段打排球，避免 NAS 连跑超 1 小时。周三、周六收展柜收益，不竞价。',
  slots:[
    routine('pass-monday', [1], 'courier', ...allClear),
    { id:'volleyball-weekly', weekdays:[1], modules:[{ kind:'volleyball' }] },
    routine('pass-daily', [2,4,5], 'courier', ...allClear),
    routine('pass-showcase', [3,6], 'courier','pearls', ...allClear),
    routine('pass-sunday', [7], 'courier','city_vitality', ...allClear)
  ]
}
export const plans = [free, pass]

export function moduleLabel({ kind, params }) {
  const name = timings[kind].name
  if (kind === 'volleyball') return name + '（周常联赛，打完本周赛程）'
  if (kind !== 'stamina') return name
  const mode = params.auto_weekly_first ? '周本优先' : '跟随培养'
  return `${name}（${mode}，预算 ${params.stamina_budget}）`
}

export function weekdayLabel(days) {
  if (days.length === 7) return '每天'
  if (days.length === 5 && days.every((d,i) => d === i+2)) return '周二至周六'
  return days.length ? '周' + days.map(d => '一二三四五六日'[d - 1]).join('、') : '—'
}

const weeklyFirst = slot => slot.modules.some(m => m.kind === 'stamina' && m.params.auto_weekly_first)

export function frequency(plan, kind) {
  if (kind === 'entry') return plan.id === 'pass' ? '每天，周一两次' : '每天'
  const days = plan.slots.filter(slot => kind === 'weekly' ? weeklyFirst(slot)
    : slot.modules.some(m => m.kind === kind)).flatMap(slot => slot.weekdays)
  return weekdayLabel(days.sort())
}

const round = value => Math.round(value * 10) / 10

// Each slot gets its own login, including Monday's separate pass league.
export function minutes(slot, device) {
  const total = slot.modules.reduce((sum, { kind }) => sum + timings[kind][device], 0)
  return round(total + timings.entry[device] + (weeklyFirst(slot) ? timings.weekly[device] : 0))
}

export function weekMinutes(plan, device) {
  return round(plan.slots.reduce((sum, slot) => sum + slot.weekdays.length * minutes(slot,device), 0))
}

export const allowance = { initial:600, cap:720, daily:15 }

export function freeBudget(device, days = 7, firstDay = 1) {
  // The two extra days of a 30-day window can include Monday, Sunday or both.
  let used = Math.floor(days / 7) * weekMinutes(free, device)
  for (let i = 0; i < days % 7; i++) {
    const day = (firstDay - 1 + i) % 7 + 1
    used += minutes(free.slots.find(slot => slot.weekdays.includes(day)), device)
  }
  const earned = days * allowance.daily
  const spent = round(used - earned)
  return { used:round(used), earned, spent, balance:round(allowance.initial - spent) }
}

export function afterPass(balance, days) {
  return Math.min(allowance.cap, round(balance + days * allowance.daily))
}
