<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useData } from 'vitepress'
import { ArrowUpRight, CircleDot, Copy, Mail, ShieldAlert } from '@lucide/vue'
import { repo, version } from '../../../data/release.json'
import Turnstile from './components/Turnstile.vue'
import { cooldownSeconds, environments, feedbackError, feedbackUrl, issueRoot, supportsFeedback, types } from '../../../lib/feedback.mjs'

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
const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()
const ready = ref(false)
const challenge = ref(null)
const token = ref('')
const issue = ref(null)
const sending = ref(false)
const remaining = ref(0)
const status = ref('')
const storageKey = 'feedback:nextSubmit'
let until = 0, timer

function updateToken(value) {
  token.value = value
  if (value && status.value === '请先完成人机验证') status.value = ''
}

function refreshCooldown() {
  clearTimeout(timer)
  try {
    until = Number(localStorage.getItem(storageKey)) || until
  } catch { /* Storage may be disabled. Keep the in-memory deadline. */ }
  remaining.value = cooldownSeconds(until)
  if (remaining.value) timer = setTimeout(refreshCooldown, 1000)
}

onMounted(() => {
  online.value = supportsFeedback(site.value.base, location.hostname)
  ready.value = true
  if (online.value && siteKey) refreshCooldown()
})
onUnmounted(() => {
  clearTimeout(timer)
  clearTimeout(resetCopy)
})

async function submit(event) {
  refreshCooldown()
  if (!online.value || !siteKey || sending.value || remaining.value) return
  const form = event.currentTarget
  const fields = Object.fromEntries(new FormData(form))
  if (fields['bot-field']) return
  const error = feedbackError(fields)
  status.value = ''
  issue.value = null
  if (error) {
    const [name, message] = error
    const field = form.elements.namedItem(name)
    field.setCustomValidity(message)
    field.reportValidity()
    return
  }
  if (!form.reportValidity()) return
  if (!token.value) {
    status.value = '请先完成人机验证'
    return
  }

  sending.value = true
  try {
    const response = await fetch('/.netlify/functions/feedback', {
      method:'POST', headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify({ ...fields, token:token.value })
    })
    const result = await response.json()
    if (!response.ok) {
      status.value = result.error || '提交失败，请重试或改用邮件反馈。'
      return
    }
    if (!Number.isSafeInteger(result.number) || result.number <= 0 || result.url !== issueRoot + result.number) {
      throw Error()
    }
    issue.value = result
    until = Date.now() + 60000
    try { localStorage.setItem(storageKey, String(until)) } catch { /* In-memory cooldown still applies. */ }
    refreshCooldown()
    form.reset()
  } catch {
    status.value = '暂时无法确认提交结果，请先查看仓库或改用邮件。'
  } finally {
    sending.value = false
    challenge.value?.reset()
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
        <p>打不开 GitHub、想私下联系或发截图？请用邮件，附件记得脱敏。</p>
        <strong class="address">{{ email }}</strong>
        <div class="actions">
          <button type="button" aria-live="polite" @click="copyEmail"><Copy/>{{ copyLabel }}</button>
          <a :href="mailto">直接发邮件</a>
        </div>
      </section>
    </div>

    <section class="online">
      <h2>在线提交反馈 <span>免登录</span></h2>
      <template v-if="!online">
        <p>本站无法接收表单，请前往主站提交。</p>
        <a class="primary" :href="feedbackUrl">前往主站反馈 <ArrowUpRight/></a>
      </template>
      <p v-else-if="!siteKey">在线提交暂未开放，请通过上方 GitHub 或邮件反馈。</p>
      <form v-else :hidden="!ready" novalidate @input="$event.target.setCustomValidity('')" @submit.prevent="submit">
        <label hidden>请留空<input name="bot-field" tabindex="-1" autocomplete="off"></label>
        <div class="fields">
          <label>问题类型
            <select name="type" required>
              <option value="" disabled selected>请选择问题类型</option>
              <option v-for="type in types" :key="type">{{ type }}</option>
            </select>
          </label>
          <label>运行环境
            <select name="environment" required>
              <option value="" disabled selected>请选择运行环境</option>
              <option v-for="env in environments" :key="env">{{ env }}</option>
            </select>
          </label>
          <label>软件版本<input v-once name="version" :value="version" maxlength="32" required></label>
          <label>称呼 / B 站 ID（选填，公开显示）
            <input name="nickname" autocomplete="off" maxlength="40" placeholder="请勿填写私人邮箱或手机号">
          </label>
        </div>
        <label>问题描述<textarea name="description" rows="4" required minlength="10" maxlength="2000" placeholder="请描述操作和报错，10 至 2000 字"></textarea></label>
        <p class="privacy"><ShieldAlert/>提交后会生成公开 GitHub Issue，请勿填写手机号、私人邮箱、UID 或登录凭证；需私密联系或传图请发上方邮件。</p>
        <div class="send">
          <Turnstile v-if="ready" ref="challenge" :site-key="siteKey" @token="updateToken"/>
          <button class="primary" :disabled="sending || remaining > 0">
            {{ sending ? '提交中…' : remaining ? remaining + ' 秒后可再提交' : '提交反馈' }}
          </button>
        </div>
        <p role="status">
          <a v-if="issue" :href="issue.url" target="_blank" rel="noopener noreferrer">已提交为公开反馈 #{{ issue.number }} <ArrowUpRight/></a>
          <template v-else>{{ status }}</template>
        </p>
      </form>
    </section>
  </main>
</template>

<style scoped>
.feedback { max-width:880px; margin:0 auto; padding:38px 24px 56px; line-height:1.65; font-synthesis:weight }
h1 { font-size:34px; font-weight:720; margin-bottom:20px }
.channels,.fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px }
.surface { display:flex; flex-direction:column; padding:24px }
h2,.actions,.send,.privacy,a,button { display:flex; align-items:center; gap:10px }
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
select { appearance:auto }
:is(input,select,textarea):focus { border-color:var(--vp-c-brand-1); box-shadow:0 0 0 3px var(--glow) }
.privacy { color:var(--vp-c-text-1); font-weight:600; font-size:14px; align-items:flex-start; text-wrap:pretty }
.privacy svg { margin-top:2px }
.send { justify-content:space-between }
.send > div { width:min(100%, 320px) }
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
