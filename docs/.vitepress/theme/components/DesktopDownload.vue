<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { ArrowUpRight, Check, Download, ExternalLink, MonitorDown } from '@lucide/vue'
import { downloadLinks, findDesktopRelease, platforms, previewVersion, releasesApi, releasesPage } from '../../../../lib/desktop.mjs'
import pinned from '../../../../data/desktop.json'
import { usePlatform } from '../usePlatform.js'
import InstallerCheck from './InstallerCheck.vue'

const detected = usePlatform()
const picked = ref('')
const selected = computed(() => platforms.find(p => p.id === (picked.value || detected.value)))
const hint = computed(() => {
  if (detected.value === 'mac') return '在苹果菜单 → 关于本机，看到 M 系列选 Apple 芯片，看到 Intel 选 Intel。'
  if (detected.value === 'mobile') return '请在电脑上安装。可先在下面选电脑系统，查看对应文件。'
  if (detected.value === 'unsupported') return '没有与此架构匹配的桌面版。可在支持的设备上用 Docker。'
  return detected.value === 'unknown' ? '请选择要安装的电脑系统。' : '已按当前电脑推荐，也可以手动切换。'
})
const release = ref(pinned)
const loading = ref(false)
const failed = ref(false)
const links = computed(() => downloadLinks(release.value, selected.value))
const releaseUrl = computed(() => releasesPage + '/tag/' + release.value.tag)
const mirrors = __DESKTOP_MIRRORS__
const mirror = ref(mirrors[0])
let request

async function checkRelease() {
  if (loading.value) return
  loading.value = true
  failed.value = false
  request = new AbortController()
  const timeout = setTimeout(() => request.abort(), 5000)
  try {
    const response = await fetch(releasesApi, {
      credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal: request.signal
    })
    if (!response.ok) throw Error('无法读取发布列表')
    const found = findDesktopRelease(await response.json(), release.value)
    if (found && found.tag !== release.value.tag) release.value = found
  } catch {
    failed.value = true
  } finally {
    clearTimeout(timeout)
    loading.value = false
  }
}
onUnmounted(() => request?.abort())
</script>

<template>
  <section class="desktop-download glass" aria-label="选择桌面安装包">
    <header><MonitorDown :size="20" aria-hidden="true"/><strong>选择电脑系统</strong>
      <a :href="releaseUrl" target="_blank" rel="noopener noreferrer">GitHub Release <ExternalLink :size="14"/></a>
    </header>
    <p class="hint">{{ hint }} <a v-if="detected === 'unsupported'" :href="withBase('/guide/docker.html')">查看 Docker 指南</a></p>
    <div class="choices" role="group" aria-label="系统和芯片">
      <button v-for="p in platforms" :key="p.id" type="button" :aria-pressed="selected?.id === p.id"
        @click="picked = p.id">
        <span>{{ p.title }} <Check v-if="selected?.id === p.id" :size="16" aria-hidden="true"/></span>
        <small>{{ p.chip }}<b v-if="detected === p.id">推荐</b></small>
      </button>
    </div>
    <div v-if="selected" class="choice-summary">
      <strong>{{ links[0]?.suffix || selected.suffix }}</strong>
      <a :href="'#' + selected.anchor">怎么安装 <ArrowUpRight :size="14"/></a>
    </div>
    <div role="status" class="release-status">
      <span>{{ release.tag }}</span>
      <template v-if="loading">正在核对 GitHub 发布的附件…</template>
      <template v-else-if="failed">暂时连不上 GitHub。已保留当前版本的下载链接。</template>
      <template v-else-if="selected && !links.length">此版本暂无对应安装包，请查看其他正式版。</template>
      <button v-if="!loading" type="button" @click="checkRelease">{{ failed ? '重新检查' : '检查新版' }}</button>
    </div>
    <template v-if="links.length">
      <p v-if="previewVersion(release.tag)" class="preview-note"><strong>桌面预览版</strong> · 供试用，建议先备份旧数据。需要稳定版可等正式发布。</p>
      <component :is="file.optionalLabel ? 'details' : 'div'" v-for="file in links" :key="file.url" class="download-row">
        <summary v-if="file.optionalLabel">{{ file.optionalLabel }} · {{ file.size }}</summary>
        <span>{{ file.name }} · {{ file.size }}</span>
        <div>
          <a class="download-primary" :href="file.url" :aria-label="'GitHub 直链 ' + file.name" target="_blank" rel="noopener noreferrer"><Download :size="16"/>GitHub 直链 {{ file.format }}</a>
          <a v-if="mirror" class="download-mirror" :href="mirror + file.url" :aria-label="'国内加速 ' + file.name" target="_blank" rel="noopener noreferrer">国内加速 <ArrowUpRight :size="15"/></a>
        </div>
        <InstallerCheck v-if="file.sha256" :key="file.url + file.sha256" :file="file"/>
      </component>
      <div class="mirror-choice">
        <label v-if="mirrors.length">第三方加速节点
          <select v-model="mirror" aria-label="国内加速节点">
            <option v-for="prefix in mirrors" :key="prefix" :value="prefix">{{ prefix.split('/')[2] }}</option>
          </select>
        </label>
        <a :href="links[0].checksum" target="_blank" rel="noopener noreferrer">核对 GitHub SHA-256 <ExternalLink :size="14"/></a>
      </div>
    </template>
  </section>
</template>

<style scoped>
.desktop-download{padding:20px;margin:18px 0 24px;font-size:14px;line-height:1.6;overflow-wrap:anywhere}
header,header a,.choice-summary,.choice-summary a,.choices span,.choices small,.download-row div,.download-row a,.mirror-choice,.mirror-choice a{display:flex;align-items:center;gap:6px}
header,.choice-summary,.download-row div,.mirror-choice{flex-wrap:wrap;gap:10px}
header>strong{font-size:16px}
.desktop-download a{color:var(--vp-c-brand-1);text-decoration:none}
.desktop-download a:hover{text-decoration:underline}
.desktop-download a::after{display:none}
header>a,.choice-summary a{margin-left:auto}
.desktop-download .hint{margin:8px 0 13px;color:var(--vp-c-text-2);line-height:1.6}
.choices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.choices button{border:1px solid var(--vp-c-divider);border-radius:11px;text-align:left;padding:11px 10px;background:var(--paper);font:inherit}
.choices button:hover,.choices button[aria-pressed=true]{border-color:var(--vp-c-brand-2)}
.choices button[aria-pressed=true]{background:var(--tint);color:var(--vp-c-brand-1);box-shadow:inset 0 0 0 1px var(--vp-c-brand-2)}
.choices span{font-weight:670;justify-content:space-between}
.choices small{font-size:12px;color:var(--vp-c-text-2);margin-top:4px;justify-content:space-between;flex-wrap:wrap;gap:3px}
.choices b{font-weight:600;color:var(--vp-c-brand-1);font-size:11px}
.choice-summary{margin-top:15px}
.choice-summary strong{font:600 13px var(--vp-font-family-mono)}
.choice-summary span{color:var(--vp-c-text-2)}
.release-status,.mirror-choice{margin-top:13px;font-size:13px;color:var(--vp-c-text-2)}
.release-status span{margin-right:6px}
.release-status button{color:var(--vp-c-brand-1);font-weight:600;margin-left:8px}
.desktop-download .preview-note{padding:8px 12px;margin:10px 0 0;border-radius:8px;background:var(--vp-c-warning-soft);font-size:13px}
.download-row{padding-top:14px;margin-top:14px;border-top:1px solid var(--vp-c-divider)}
.download-row summary{margin:0;cursor:pointer;font-size:13px;color:var(--vp-c-brand-1)}
.download-row[open] summary{margin-bottom:10px}
.download-row span{display:block;font-size:13px;margin-bottom:8px}
.download-row a{padding:10px 14px;border-radius:10px;font-weight:600;justify-content:center}
.download-row .download-primary{background:var(--vp-c-brand-3);color:white}
.download-row .download-mirror{background:var(--tint)}
.mirror-choice{justify-content:space-between}
.mirror-choice select{appearance:auto;color:var(--vp-c-text-1);background:var(--paper);border:1px solid var(--vp-c-divider);border-radius:7px;padding:4px}
@media(max-width:1199px){.choices{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:680px){
  .desktop-download{padding:15px}
  header>a{font-size:12px}
  .choice-summary{gap:6px;font-size:13px}
  .choice-summary strong{font-size:12px}
  .choices{grid-template-columns:repeat(2,minmax(0,1fr))}
  .download-row a{flex:1 0 auto}
}
</style>
