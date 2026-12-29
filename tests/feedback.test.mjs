import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { cooldownSeconds, feedbackError, feedbackUrl, supportsFeedback } from '../lib/feedback.mjs'
import { checkFeedbackForm } from '../scripts/check-feedback.mjs'

const read = path => readFileSync(new URL('../docs/' + path, import.meta.url), 'utf8')
const component = read('.vitepress/theme/Feedback.vue')

test('the feedback page declares Netlify fields without files or external challenges', () => {
  assert.match(read('feedback/index.md'), /<Feedback\s*\/>/)
  assert.doesNotMatch(component, /recaptcha|type\s*=\s*["']file["']/i)
  assert.match(component, /请勿填写手机号、UID、Cookie 或登录目录/)
  const form = component.match(/<form\b[\s\S]*?<\/form>/)[0]
  checkFeedbackForm(form)
  assert.throws(() => checkFeedbackForm(form.replace('name="email"', ':name="email"')))
  assert.throws(() => checkFeedbackForm(form.replace('</form>', '<input type="FILE"></form>')))
  assert.throws(() => checkFeedbackForm('<script>' + JSON.stringify(form) + '</script>'))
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

test('feedback requires every field, ten visible characters and the correct sum', () => {
  const valid = { email:'test@example.org', type:'Bug 报错', environment:'本地源码', version:'v1.0.1', description:'一二三四五六七八九十' }
  const check = (changes, answer = '7') => feedbackError({ ...valid, ...changes }, answer, 7)?.[0]
  assert.equal(check({}), undefined)
  for (const key of Object.keys(valid)) assert.equal(check({ [key]:'' }), key)
  for (const email of ['foo', 'a@@b.com', 'x@y', 'a b@example.org']) assert.equal(check({ email }), 'email')
  assert.equal(check({ version:'   ' }), 'version')
  assert.equal(check({ description:'一二三 \n四五六\u200b七八😀' }), 'description')
  for (const answer of ['', '8', '7a']) assert.equal(check({}, answer), 'answer')
})

test('feedback cooldown rounds up until 60 seconds and ignores invalid storage', () => {
  assert.equal(cooldownSeconds(61000, 1000), 60)
  assert.equal(cooldownSeconds(61000, 60999), 1)
  assert.equal(cooldownSeconds(61000, 61000), 0)
  assert.equal(cooldownSeconds(NaN, 1000), 0)
})
