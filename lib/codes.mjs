export const regions = ['国服','国际服']

export function groupOf(item, now) {
  if (item.status === 'expired' || (item.expires_at && Date.parse(item.expires_at) <= now)) return 'history'
  if (item.status === 'unconfirmed') return 'pending'
  return 'current'
}

export function countdown(item, now) {
  if (groupOf(item, now) === 'history') return '已过期'
  if (!item.expires_at) return '有效期未知'
  const seconds = Math.ceil((Date.parse(item.expires_at) - now) / 1000)
  const days = Math.floor(seconds / 86400)
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2,'0')).join(':')
  return `剩余 ${days ? days + ' 天 ' : ''}${clock}`
}

export function displayTime(value) {
  if (!value) return '有效期未知'
  return new Date(Date.parse(value) + 8 * 3600000).toISOString().slice(0,16).replace('T',' ') + ' UTC+8'
}

function isDate(s) {
  return /^\d{4}-\d\d-\d\d$/.test(s) && !s.startsWith('0000') && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s
}
export function isTime(s) {
  return typeof s === 'string' && isDate(s.slice(0,10)) && /^.{10}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,6})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(s)
}
const text = (s,n) => typeof s === 'string' && s.trim() && [...s].length <= n
export function validateCodes(items) {
  if (!Array.isArray(items) || items.length > 512) throw Error('兑换码数量超限')
  const keys = new Set()
  for (const c of items) {
    const key = c.region + ':' + c.code?.toLowerCase()
    if (keys.has(key)) throw Error('重复兑换码 ' + key)
    keys.add(key)
    if (Object.keys(c).length !== 8 || !regions.includes(c.region) || !/^[A-Za-z0-9_-]{2,64}$/.test(c.code || '')
      || !['checked','unconfirmed','expired'].includes(c.status) || !text(c.rewards,2000) || !text(c.event,120)) throw Error('信息不全 ' + key)
    if (!text(c.verified_at,32) || !(isDate(c.verified_at) || isTime(c.verified_at))) throw Error('复核日期无效 ' + key)
    if (c.expires_at !== null && !isTime(c.expires_at)) throw Error('截止时间需要时区 ' + key)
    if (!Array.isArray(c.sources) || !c.sources.length || c.sources.length > 16 || c.sources.some(s => {
      const url = new URL(s.url)
      return Object.keys(s).length !== 2 || !text(s.name,120) || !text(s.url,2048) || !/^https:\/\/[^\s\\]+$/.test(s.url) || url.username || url.password
    })) throw Error('需要来源 ' + key)
  }
}
