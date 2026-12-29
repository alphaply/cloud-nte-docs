import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { cooldownSeconds, feedbackError, feedbackUrl, supportsFeedback } from '../lib/feedback.mjs'
import release from '../data/release.json' with { type: 'json' }

const read = path => readFileSync(new URL('../docs/' + path, import.meta.url), 'utf8')
const component = read('.vitepress/theme/Feedback.vue')

test('the public form uses Turnstile and the function without collecting email or attachments', () => {
  assert.match(read('feedback/index.md'), /<Feedback\s*\/>/)
  assert.doesNotMatch(component, /data-netlify|netlify-honeypot|form-name|type=["'](?:email|file)["']|name=["']email["']/i)
  assert.match(component, /提交后会生成公开 GitHub Issue/)
  assert.match(component, /import\.meta\.env\.VITE_TURNSTILE_SITE_KEY/)
  assert.match(component, /\/\.netlify\/functions\/feedback/)
  assert.match(read('.vitepress/theme/components/Turnstile.vue'), /https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?render=explicit/)
})

test('only the main Netlify site and its previews accept feedback at the root base', () => {
  assert.equal(feedbackUrl, 'https://cloudnte.netlify.app/feedback/')
  assert(supportsFeedback('/', 'cloudnte.netlify.app'))
  assert(supportsFeedback('/', 'deploy-preview-3--cloudnte.netlify.app'))
  for (const host of ['alphaply.github.io', 'localhost', 'cloudnte.netlify.app.example.org', 'other.netlify.app']) {
    assert(!supportsFeedback('/', host))
  }
  assert(!supportsFeedback('/cloud-nte-docs/', 'cloudnte.netlify.app'))
})

test('the FAQ resolves to the feedback page on both site bases', () => {
  const link = read('guide/faq.md').match(/\[问题反馈\]\(([^)]+)\)/)[1].replace(/index\.md$/, '')
  for (const base of ['/', '/cloud-nte-docs/']) {
    assert.equal(new URL(link, 'https://docs.invalid' + base + 'guide/faq.html').pathname, base + 'feedback/')
  }
})

test('public feedback accepts an optional nickname and 10 to 2000 visible characters', () => {
  const valid = { type:'Bug 报错', environment:'本地源码', version:'v1.0.1', description:'一二三四五六七八九十' }
  const check = changes => feedbackError({ ...valid, ...changes })?.[0]
  assert.equal(check({}), undefined)
  assert.equal(feedbackError({ ...valid, version:'' })[1], '请填写软件版本，例如 ' + release.version)
  for (const key of Object.keys(valid)) assert.equal(check({ [key]:'' }), key)
  assert.equal(check({ nickname:'玩家' }), undefined)
  assert.equal(check({ nickname:'用户＠example.org' }), 'nickname')
  assert.equal(check({ description:'一二三 \n四五六\u200b七八😀' }), 'description')
  assert.equal(check({ description:'字'.repeat(2000) }), undefined)
  assert.equal(check({ description:'字'.repeat(2001) }), 'description')
})

test('feedback cooldown rounds up until 60 seconds and ignores invalid storage', () => {
  assert.equal(cooldownSeconds(61000, 1000), 60)
  assert.equal(cooldownSeconds(61000, 60999), 1)
  assert.equal(cooldownSeconds(61000, 61000), 0)
  assert.equal(cooldownSeconds(NaN, 1000), 0)
})
