import release from '../data/release.json' with { type: 'json' }

export const feedbackUrl = 'https://cloudnte.netlify.app/feedback/'
export const issueRoot = 'https://github.com/alphaply/cloud-nte-script/issues/'
export const types = ['Bug 报错', '角色或副本适配', '安装与部署', '功能建议']
export const environments = ['Windows 桌面版', 'macOS 桌面版', 'NAS Docker', '本地源码']

export function supportsFeedback(base, hostname) {
  return base === '/' && typeof hostname === 'string'
    && /^(?:[a-z0-9-]+--)?cloudnte\.netlify\.app$/.test(hostname)
}

export function feedbackError({ type, environment, version, nickname = '', description }) {
  if (!types.includes(type)) return ['type', '请选择问题类型']
  if (!environments.includes(environment)) return ['environment', '请选择运行环境']
  if (typeof version !== 'string' || !/^[\w.+-]{1,32}$/.test(version)) {
    return ['version', '请填写软件版本，例如 ' + release.version]
  }
  if (typeof nickname !== 'string' || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(nickname) || [...nickname].length > 40) {
    return ['nickname', '称呼限一行，最多 40 个字']
  }
  if (typeof description !== 'string' || [...description.replace(/[\s\p{C}]/gu, '')].length < 10) {
    return ['description', '问题描述至少需要 10 个字，空格和换行不计']
  }
  if ([...description].length > 2000) return ['description', '问题描述最多 2000 个字']
  for (const [field, value] of Object.entries({ version, nickname, description })) {
    const text = value.normalize('NFKC').replace(/\p{Cf}/gu, '')
    if (/[^\s@]@[^\s@]+\.[^\s@]+|(?:^|\D)1[3-9]\d{9}(?!\d)/.test(text)) {
      return [field, '反馈将公开，请移除邮箱和手机号']
    }
  }
}

export function cooldownSeconds(until, now = Date.now()) {
  const seconds = Math.ceil((until - now) / 1000)
  return seconds > 0 && seconds <= 60 ? seconds : 0
}
