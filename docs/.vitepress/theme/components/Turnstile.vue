<script>
let loading
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.onload = () => resolve(window.turnstile)
      script.onerror = () => {
        script.remove()
        loading = null
        reject(new Error('Turnstile unavailable'))
      }
      document.head.appendChild(script)
    })
  }
  return loading
}
</script>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'

const props = defineProps({ siteKey:String })
const emit = defineEmits(['token'])
const container = ref(null)
const message = ref('正在加载人机验证…')
let widget

function unavailable() {
  emit('token', '')
  message.value = '人机验证暂不可用，请刷新页面或改用邮件反馈。'
}

function expired() {
  emit('token', '')
  message.value = '验证已过期，请重新验证。'
}

onMounted(async () => {
  try {
    const api = await loadTurnstile()
    if (!container.value) return
    message.value = ''
    widget = api.render(container.value, {
      sitekey:props.siteKey, size:'flexible', 'response-field':false,
      callback(token) {
        message.value = ''
        emit('token', token)
      },
      'expired-callback':expired,
      'timeout-callback':expired,
      'error-callback':unavailable
    })
  } catch {
    unavailable()
  }
})

function reset() {
  emit('token', '')
  if (widget != null) window.turnstile.reset(widget)
}
defineExpose({ reset })
onBeforeUnmount(() => {
  if (widget != null) window.turnstile.remove(widget)
})
</script>

<template>
  <div>
    <div ref="container"></div>
    <p v-if="message" role="status">{{ message }}</p>
  </div>
</template>
