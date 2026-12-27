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

export function remaining(until, now) {
  const minutes = Math.ceil((until - now) / 60_000)
  if (minutes <= 0) return '已结束'
  const days = Math.floor(minutes / 1440)
  return (days ? days + ' 天 ' : '') + pad(Math.floor(minutes / 60) % 24) + ' 时 ' + pad(minutes % 60) + ' 分'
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
