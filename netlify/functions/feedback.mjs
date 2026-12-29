import { feedbackError, issueRoot, supportsFeedback } from '../../lib/feedback.mjs'

const verifyUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
const issuesUrl = 'https://api.github.com/repos/alphaply/cloud-nte-script/issues'
const fields = ['type', 'environment', 'version', 'nickname', 'description', 'bot-field', 'token']
const maxBytes = 32768

function error(status, message, headers) {
  return Response.json({ error:message }, { status, headers })
}

function issueContent({ type, environment, version, nickname = '', description }) {
  // Indent untrusted text as code so links, mentions and images stay literal.
  const text = description.trim().replace(/\r\n?/g, '\n')
  const summary = [...text.replace(/\s+/g, ' ').replaceAll('@', '＠')].slice(0, 60).join('')
  const details = [`问题类型：${type}`, `运行环境：${environment}`, `软件版本：${version}`]
  if (nickname.trim()) details.push('称呼 / B 站 ID：' + nickname.trim())
  return {
    title:`[网页反馈][${type}] ${summary}`,
    body:[
      ...details.map(line => '    ' + line),
      '', '### 问题描述', '', ...text.split('\n').map(line => '    ' + line),
      '', '---', '来自官网网页反馈'
    ].join('\n')
  }
}

export default async function feedback(request, context) {
  if (request.method !== 'POST') return error(405, '只接受 POST 请求', { Allow:'POST' })
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return error(415, '请使用 JSON 提交')
  }
  if (Number(request.headers.get('content-length')) > maxBytes) return error(413, '提交内容过长')
  let data
  try {
    const buffer = await request.arrayBuffer()
    if (buffer.byteLength > maxBytes) return error(413, '提交内容过长')
    data = JSON.parse(new TextDecoder().decode(buffer))
  } catch {
    return error(400, '提交格式有误')
  }
  if (!data || typeof data !== 'object' || data['bot-field'] !== '' ||
      Object.keys(data).some(key => !fields.includes(key))) return error(400, '提交字段有误')
  const invalid = feedbackError(data)
  if (invalid) return error(400, invalid[1])
  if (typeof data.token !== 'string' || !data.token.trim() || data.token.length > 2048) {
    return error(400, '请先完成人机验证')
  }

  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  const token = process.env.GITHUB_FEEDBACK_TOKEN?.trim()
  if (!secret || !token) return error(503, '在线反馈尚未配置完成，请改用 GitHub 或邮件')

  try {
    const verification = await fetch(verifyUrl, {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(8000),
      body:new URLSearchParams({ secret, response:data.token, remoteip:context.ip })
    })
    if ([400, 403].includes(verification.status)) return error(403, '人机验证未通过，请重新验证')
    if (!verification.ok) return error(502, '验证服务暂不可用，请稍后重试')
    const result = await verification.json()
    if (result?.success !== true || ('hostname' in result && result.hostname !== 'localhost'
        && !supportsFeedback('/', result.hostname))) {
      return error(403, '人机验证未通过，请重新验证')
    }

    const issue = issueContent(data)
    const create = payload => fetch(issuesUrl, {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(8000),
      headers:{
        Accept:'application/vnd.github+json', 'Content-Type':'application/json',
        Authorization:'Bearer ' + token, 'User-Agent':'cloud-nte-docs'
      },
      body:JSON.stringify(payload)
    })
    let response = await create({ ...issue, labels:['web-feedback'] })
    if (response.status === 422) response = await create(issue)
    if (response.status !== 201) return error(502, '创建 Issue 失败，请改用 GitHub 或邮件')
    const { number, html_url:url } = await response.json()
    if (!Number.isSafeInteger(number) || number <= 0 || url !== issueRoot + number) {
      return error(502, '无法确认 Issue 链接，请先查看仓库')
    }
    return Response.json({ number, url }, { status:201 })
  } catch {
    return error(502, '暂时无法确认提交结果，请先查看仓库或改用邮件')
  }
}
