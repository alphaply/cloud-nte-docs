<script setup>
import { onBeforeMount, onMounted, onUnmounted, ref } from 'vue'
import { useData } from 'vitepress'
import { ArrowUpRight, CircleDot, Copy, Mail, ShieldAlert } from '@lucide/vue'
import { repo, version } from '../../../data/release.json'
import { cooldownSeconds, feedbackError, feedbackUrl, supportsFeedback } from '../../../lib/feedback.mjs'

const email = 'plyalpha712@gmail.com'
const mailto = 'mailto:' + email + '?subject=' + encodeURIComponent('【云异环助手 ' + version + '】请简述问题')
const copyLabel = ref('一键复制邮箱')
let resetCopy
async function copyEmail() {
  clearTimeout(resetCopy)
  try {
    await navigator.clipboard.writeText(email)
    copyLabel.value = '邮箱已复制'
  } catch {
    copyLabel.value = '请手动复制上方邮箱'
  }
  resetCopy = setTimeout(() => { copyLabel.value = '一键复制邮箱' }, 3000)
}

const { site } = useData()
const online = ref(site.value.base === '/')
const question = ref(null)
const sending = ref(false)
const remaining = ref(0)
const status = ref('')
const storageKey = 'feedback:nextSubmit'
let until = 0, timer

function newQuestion() {
  const digit = () => 1 + Math.floor(Math.random() * 9)
  question.value = [digit(), digit()]
}

function refreshCooldown() {
  clearTimeout(timer)
  try {
    until = Number(localStorage.getItem(storageKey)) || until
  } catch { /* Storage may be disabled. Keep the in-memory deadline. */ }
  remaining.value = cooldownSeconds(until)
  if (remaining.value) timer = setTimeout(refreshCooldown, 1000)
}

onBeforeMount(() => {
  // Netlify may inject another form-name before Vue hydrates the static form.
  document.querySelectorAll('form[name="feedback"] input[name="form-name"]').forEach((input, i) => {
    if (i > 0) input.remove()
  })
})
onMounted(() => {
  online.value = supportsFeedback(site.value.base, location.hostname)
  if (online.value) {
    newQuestion()
    refreshCooldown()
  }
})
onUnmounted(() => {
  clearTimeout(timer)
  clearTimeout(resetCopy)
})

async function submit(event) {
  refreshCooldown()
  if (!online.value || !question.value || sending.value || remaining.value) return
  const form = event.currentTarget
  const data = new FormData(form)
  if (data.get('bot-field')) return
  const [a, b] = question.value
  const error = feedbackError(Object.fromEntries(data), form.elements.answer.value, a + b)
  status.value = ''
  if (error) {
    const [name, message] = error
    const field = form.elements.namedItem(name)
    field.setCustomValidity(message)
    field.reportValidity()
    return
  }
  if (!form.reportValidity()) return

  sending.value = true
  try {
    const response = await fetch('/', { method:'POST', body:new URLSearchParams(data) })
    if (!response.ok) throw Error()
    until = Date.now() + 60000
    try { localStorage.setItem(storageKey, String(until)) } catch { /* In-memory cooldown still applies. */ }
    refreshCooldown()
    form.reset()
    newQuestion()
    status.value = '反馈已提交，谢谢！'
  } catch {
    status.value = '提交失败，请重试或改用邮件反馈。'
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <main class="feedback">
    <h1>问题反馈</h1>
    <div class="channels">
      <section class="surface">
        <h2><CircleDot/>GitHub Issues <span>推荐</span></h2>
        <p>提交后可跟踪修复进度。请附上：</p>
        <ul>
          <li>助手版本号</li>
          <li>运行环境</li>
          <li>报错文本或脱敏截图</li>
        </ul>
        <div class="actions">
          <a class="primary" :href="repo + '/issues/new'" target="_blank" rel="noopener noreferrer">提交 Issue <ArrowUpRight/></a>
        </div>
      </section>
      <section class="surface">
        <h2><Mail/>邮件反馈</h2>
        <p>打不开 GitHub？请发邮件，附上脱敏后的报错截图和日志。</p>
        <strong class="address">{{ email }}</strong>
        <div class="actions">
          <button type="button" aria-live="polite" @click="copyEmail"><Copy/>{{ copyLabel }}</button>
          <a :href="mailto">直接发邮件</a>
        </div>
      </section>
    </div>

    <section class="online">
      <h2>在线反馈 <span>仅限文字</span></h2>
      <form v-if="online" name="feedback" method="POST" data-netlify="true" netlify-honeypot="bot-field"
        :hidden="!question" novalidate @input="$event.target.setCustomValidity('')" @submit.prevent="submit">
        <input type="hidden" name="form-name" value="feedback">
        <label hidden>请留空<input name="bot-field" tabindex="-1" autocomplete="off"></label>
        <div class="fields">
          <label>联系邮箱<input type="email" name="email" required autocomplete="email" placeholder="用于回复你的问题"></label>
          <label>问题类型
            <select name="type" required>
              <option value="" disabled selected>请选择问题类型</option>
              <option>Bug 报错</option>
              <option>角色或副本适配</option>
              <option>安装与部署</option>
              <option>功能建议</option>
            </select>
          </label>
          <label>运行环境
            <select name="environment" required>
              <option value="" disabled selected>请选择运行环境</option>
              <option>Windows 桌面版</option>
              <option>macOS 桌面版</option>
              <option>NAS Docker</option>
              <option>本地源码</option>
            </select>
          </label>
          <label>软件版本<input v-once name="version" :value="version" required></label>
        </div>
        <label>问题描述<textarea name="description" rows="4" required minlength="10" placeholder="请描述操作和报错，至少 10 个字"></textarea></label>
        <p class="privacy"><ShieldAlert/>请勿填写手机号、UID、Cookie 或登录目录</p>
        <div class="send">
          <label v-if="question">{{ question[0] }} + {{ question[1] }} =
            <input id="answer" inputmode="numeric" autocomplete="off" required>
          </label>
          <button class="primary" :disabled="sending || remaining > 0">
            {{ sending ? '提交中…' : remaining ? remaining + ' 秒后可再提交' : '提交反馈' }}
          </button>
        </div>
        <p role="status">{{ status }}</p>
      </form>
      <template v-else>
        <p>本站无法接收表单，请前往主站提交。</p>
        <a class="primary" :href="feedbackUrl">前往主站反馈 <ArrowUpRight/></a>
      </template>
    </section>
  </main>
</template>

<style scoped>
.feedback { max-width:880px; margin:0 auto; padding:38px 24px 56px; line-height:1.65; font-synthesis:weight }
h1 { font-size:34px; font-weight:720; margin-bottom:20px }
.channels,.fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px }
.surface { display:flex; flex-direction:column; padding:24px }
h2,.actions,.send,.send label,.privacy,a,button { display:flex; align-items:center; gap:10px }
h2 { font-size:21px; font-weight:660 }
h2 span { color:var(--vp-c-brand-1); background:var(--tint); font-size:13px; padding:2px 9px; border-radius:12px }
svg { width:20px; height:20px; flex:none; color:var(--vp-c-brand-1) }
p,ul { font-size:15px; color:var(--vp-c-text-2); margin-top:10px }
ul { list-style:disc; margin:4px 0 0 22px }
.address { margin:16px 0; user-select:all; overflow-wrap:anywhere; font-size:18px }
.actions,.send { flex-wrap:wrap; margin-top:auto; padding-top:18px }
a,button { display:inline-flex; gap:6px; min-height:44px; padding:9px 16px; font-size:14px; font-weight:600; border-radius:10px; background:var(--tint); color:var(--vp-c-brand-1) }
a svg,button svg { width:17px; height:17px; color:inherit }
.primary,a:hover,button:enabled:hover { background:var(--vp-c-brand-3); color:white }
.primary:hover,button.primary:enabled:hover { background:#293db4 }
button:disabled { opacity:.7 }
.online { margin-top:32px }
.online > a { margin-top:16px }
.fields { margin:18px 0; gap:16px 18px }
label { font-size:15px; font-weight:600 }
input,select,textarea { display:block; width:100%; min-height:44px; margin-top:6px; padding:9px 12px; background:var(--paper); border:1px solid var(--vp-c-divider); border-radius:9px; font:400 16px/1.5 var(--vp-font-family-base); scroll-margin-top:100px }
input[type="hidden"] { display:none }
select { appearance:auto }
:is(input,select,textarea):focus { border-color:var(--vp-c-brand-1); box-shadow:0 0 0 3px var(--glow) }
.privacy { color:var(--vp-c-text-1); font-weight:600; font-size:14px; align-items:flex-start; text-wrap:balance }
.privacy svg { margin-top:2px }
.send { justify-content:space-between }
.send input { margin:0; width:72px }
[role="status"] { color:var(--vp-c-brand-1); font-weight:600 }
@media(scripting:none) {
  .channels button,.online:has(form[hidden]) { display:none }
}
@media(max-width:720px) {
  .feedback { padding:20px 16px 36px }
  h1 { font-size:27px; margin-bottom:14px }
  h2 { font-size:19px }
  .channels,.fields { grid-template-columns:1fr; gap:14px }
  .surface { padding:18px }
  .online { margin-top:24px }
  .address { margin:10px 0 0; font-size:16px }
  a,button { padding-inline:12px }
}
</style>
