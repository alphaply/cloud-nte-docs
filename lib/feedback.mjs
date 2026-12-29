export const feedbackUrl = 'https://cloudnte.netlify.app/feedback/'

export function supportsFeedback(base, hostname) {
  const main = new URL(feedbackUrl).hostname
  return base === '/' && (hostname === main || hostname.endsWith('--' + main))
}

export function feedbackError(fields, answer, expected) {
  if (!fields.email) return ['email', '请填写联系邮箱']
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return ['email', '请填写有效的邮箱地址']
  if (!fields.type) return ['type', '请选择问题类型']
  if (!fields.environment) return ['environment', '请选择运行环境']
  if (!fields.version.trim()) return ['version', '请填写软件版本']
  if ([...fields.description.replace(/[\s\p{Cf}]/gu, '')].length < 10) {
    return ['description', '问题描述至少需要 10 个字，空格和换行不计']
  }
  if (answer.trim() !== String(expected)) return ['answer', '请填写正确的计算结果']
}

export function cooldownSeconds(until, now = Date.now()) {
  const seconds = Math.ceil((until - now) / 1000)
  return seconds > 0 && seconds <= 60 ? seconds : 0
}
