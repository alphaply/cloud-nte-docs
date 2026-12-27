const day = 86_400_000
const pad = n => String(n).padStart(2, '0')

export function cnTime(ms) {
  return new Date(ms + 8 * 3600000).toISOString().slice(0, 19) + '+08:00'
}

// Keep the published minute inclusive. All consumers switch at the next minute.
export function endTime(item) {
  return Date.parse(item.end_at) + 60_000
}

export function status(item, now) {
  return now < Date.parse(item.start_at) ? '即将开始' : now < endTime(item) ? '进行中' : '已结束'
}

export function remaining(until, now, compact = false) {
  const minutes = Math.ceil((until - now) / 60_000)
  if (minutes <= 0) return '已结束'
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  if (compact && days) return days + ' 天 ' + hours + ' 时'
  return (days ? days + ' 天 ' : '') + pad(hours) + ' 时 ' + pad(minutes % 60) + ' 分'
}

// Use the complete schedule for the axis, even when a single group is visible.
export function timelineAxis(version, events) {
  const periods = [version, ...events]
  const start = Math.min(...periods.map(item => Date.parse(item.start_at)))
  const end = Math.max(...periods.map(endTime))
  const axis = { start, end }
  const first = cnTime(start)
  const last = cnTime(end - 60_000)
  const midnight = stamp => Date.parse(stamp.slice(0, 10) + 'T00:00:00+08:00')
  const firstDay = midnight(first)
  const days = (midnight(last) - firstDay) / day
  const label = stamp => days ? stamp.slice(5, 10).replace('-', '/') : stamp.slice(11, 16)
  const ticks = [{ at: 0, label: label(first) }]
  // Interior ticks are Beijing midnights. Leave space for both edge labels.
  const step = [1, 2, 3, 5, 7].find(n => days <= n * 6) ?? 7 * Math.ceil(days / 42)
  for (let i = step; i < days; i += step) {
    const ms = firstDay + i * day
    const at = timePosition(ms, axis)
    if (at >= 14 && at <= 86) ticks.push({ at, label: label(cnTime(ms)) })
  }
  ticks.push({ at: 100, label: label(last) })
  return { ...axis, ticks }
}

export function timePosition(ms, { start, end }) {
  return Math.max(0, Math.min(100, 100 * (ms - start) / (end - start)))
}

export function timelineBar(item, axis, now) {
  const start = Date.parse(item.start_at)
  const end = endTime(item)
  return {
    from: timePosition(start, axis),
    to: timePosition(end, axis),
    elapsed: timePosition(now, { start, end })
  }
}

// The feed is already sorted by deadline. Preserve that order within each group.
export function eventGroups(events, filter = '全部') {
  return [
    { name: '卡池', items: events.filter(item => item.kind !== 'event') },
    { name: '限时活动', items: events.filter(item => item.kind === 'event') }
  ].filter(group => group.items.length && (filter === '全部' || group.name === filter))
}

export function nextCycle(cycle, now) {
  const anchor = Date.parse(cycle.anchor)
  const period = cycle.period_days * day
  const index = Math.floor((now - anchor) / period)
  return {
    next: anchor + (index + 1) * period,
    season: cycle.first_season ? cycle.first_season + index : null,
    title: index === 0 ? cycle.first_name : null
  }
}
