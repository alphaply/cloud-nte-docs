<script setup>
import { ref } from 'vue'

const props = defineProps({ file: { type: Object, required: true } })
const checking = ref(false)
const message = ref('')
const matched = ref(false)

async function check(event) {
  const local = event.target.files?.[0]
  if (!local) return
  event.target.value = ''
  checking.value = true
  matched.value = false
  message.value = '正在本机核对…'
  try {
    if (local.size === props.file.bytes) {
      const hash = await crypto.subtle.digest('SHA-256', await local.arrayBuffer())
      const hex = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('')
      matched.value = hex === props.file.sha256
    }
    message.value = matched.value
      ? '校验通过，所选文件与 GitHub 附件一致。'
      : '校验不符，请勿安装。确认系统和版本，重新下载后再试。'
  } catch {
    message.value = '浏览器无法读取或计算摘要，请改用 GitHub 校验文件核对。'
  } finally {
    checking.value = false
  }
}
</script>

<template>
  <details class="installer-check">
    <summary>在本机校验 {{ file.format }} 安装包</summary>
    <p>原文件为 {{ file.bytes.toLocaleString('zh-CN') }} 字节。选择刚下载的文件，核对 GitHub 公布的 SHA-256。文件仅在浏览器中读取，不会上传。</p>
    <code>{{ file.sha256 }}</code>
    <input type="file" :accept="file.format === '.app.zip' ? '.zip' : file.format" :disabled="checking" :aria-label="'选择 ' + file.name + ' 校验'" @change="check">
    <p role="status" :class="{ matched, error: message && !checking && !matched }">{{ message }}</p>
  </details>
</template>

<style scoped>
.installer-check{margin-top:12px;font-size:13px;overflow-wrap:anywhere}
.installer-check summary{margin:0;cursor:pointer;color:var(--vp-c-brand-1);font-weight:550}
.installer-check p{line-height:1.6;margin:7px 0}
.installer-check code{display:block;white-space:normal;word-break:break-all}
input{display:block;margin-top:8px;max-width:100%}
.matched{color:var(--vp-c-success-1)}
.error{color:var(--vp-c-danger-1)}
</style>
