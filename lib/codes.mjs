export const regions = ['国服','国际服']

export function groupOf(item, now) {
  if (item.expires_at && Date.parse(item.expires_at) <= now) return 'history'
  if (item.status === 'unconfirmed') return 'pending'
  return 'current'
}

export function displayTime(value) {
  if (!value) return '有效期未知'
  return new Date(Date.parse(value) + 8 * 3600000).toISOString().slice(0,16).replace('T',' ') + ' UTC+8'
}

export function validateCodes(items) {
  const keys = new Set()
  for (const c of items) {
    const key = c.region + ':' + c.code?.toLowerCase()
    if (keys.has(key)) throw Error('重复兑换码 ' + key)
    keys.add(key)
    if (!regions.includes(c.region) || !/^[A-Za-z0-9_-]{2,80}$/.test(c.code || '')
      || !['checked','unconfirmed'].includes(c.status) || !c.rewards?.trim() || !c.event?.trim()) throw Error('信息不全 ' + key)
    if (!/^\d{4}-\d\d-\d\d$/.test(c.verified_at) || !Number.isFinite(Date.parse(c.verified_at))
      || new Date(c.verified_at).toISOString().slice(0,10) !== c.verified_at) throw Error('复核日期无效 ' + key)
    if (c.expires_at !== null && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(c.expires_at)
      || !Number.isFinite(Date.parse(c.expires_at)))) throw Error('截止时间需要时区 ' + key)
    if (!c.sources?.length || c.sources.some(s => !s.name || new URL(s.url).protocol !== 'https:')) throw Error('需要来源 ' + key)
  }
}
