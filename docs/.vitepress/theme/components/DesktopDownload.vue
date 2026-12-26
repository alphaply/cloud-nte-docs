<script setup>
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { ArrowUpRight, Check, Download, Laptop, Monitor, SquareTerminal } from '@lucide/vue'
import { desktopVersion, downloadLinks, platforms, releasesPage } from '../../../../lib/desktop.mjs'
import pinned from '../../../../data/desktop.json'
import { usePlatform } from '../usePlatform.js'

defineProps({ home: Boolean })
const interactive = ref(false)
const detected = usePlatform()
const picked = ref('')
const icons = { windows: Monitor, mac: Laptop, linux: SquareTerminal }
const systems = platforms.map(p => ({ ...p, file: downloadLinks(pinned, p)[0] }))
const selected = computed(() => systems.find(p => p.id === (picked.value || detected.value)))
const releaseUrl = releasesPage + '/tag/' + pinned.tag
const mirror = __DESKTOP_MIRRORS__[0]
onMounted(() => { interactive.value = true })
</script>

<template>
  <section class="desktop-download surface" :class="{standalone:!home}" aria-label="桌面版下载">
    <header>
      <h2 v-if="home">下载桌面版</h2>
      <strong v-else>选择电脑系统</strong>
      <span>{{ desktopVersion(pinned) }}</span>
    </header>

    <div class="choices" role="group" aria-label="系统和芯片">
      <component :is="interactive ? 'button' : 'a'" v-for="system in systems" :key="system.id"
        v-bind="interactive ? { type:'button', 'aria-pressed':selected === system } : { href:system.file.url }"
        @click="picked=system.id">
        <component :is="icons[system.anchor]" :size="24" aria-hidden="true"/>
        <span>{{ system.title }} <small>{{ system.chip }}</small></span>
        <Check v-if="selected === system" class="chosen" :size="15" :stroke-width="3" aria-hidden="true"/>
      </component>
    </div>

    <div class="download-row">
      <div class="file-info">
        <div class="file" role="status">
          <template v-if="selected">{{ selected.file.name }} <span>{{ selected.file.size }}</span></template>
          <template v-else-if="detected === 'mac'">在「苹果菜单 → 关于本机」查看芯片型号</template>
          <template v-else-if="detected === 'unsupported'">这台设备可用 <a :href="withBase('/guide/docker.html')">Docker 版</a></template>
          <template v-else>选电脑系统，下载对应安装包</template>
        </div>
        <div class="more">
          <a :href="releaseUrl" target="_blank" rel="noopener noreferrer">更多格式（MSI / DEB / Release）</a>
          <span aria-hidden="true">·</span>
          <a :href="home ? withBase('/guide/desktop.html') : '#start'">安装指引</a>
        </div>
      </div>
      <div v-if="selected" class="file-actions">
        <a v-if="mirror" class="download-primary" :href="mirror + selected.file.url" target="_blank" rel="noopener noreferrer">
          <Download :size="18" aria-hidden="true"/>国内加速下载
        </a>
        <a class="download-direct" :href="selected.file.url" target="_blank" rel="noopener noreferrer">
          GitHub 直连<ArrowUpRight :size="17" aria-hidden="true"/>
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.desktop-download {
  scroll-margin-top:calc(var(--vp-nav-height) + 20px);
  padding:32px 36px; border-radius:24px; line-height:1.55;
}
.standalone { --action:var(--vp-c-brand-1); --on-action:var(--paper); margin:24px 0; padding:22px; border-radius:18px }
.desktop-download a { text-decoration:none; color:inherit }
.desktop-download a::after { display:none }
header,.choices > *,.download-row,.file,.file-actions,.file-actions a,.more { display:flex; align-items:center }
header { gap:14px }
header strong { font-size:18px }
header span { padding:3px 10px; border-radius:8px; background:var(--tint); color:var(--action); font:600 14px/1.55 var(--vp-font-family-mono) }
.choices { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin:24px 0 }
.choices > * {
  position:relative; gap:16px; text-align:left; padding:14px 20px; border-radius:15px;
  border:1px solid var(--vp-c-divider); font-size:17px; font-weight:640; line-height:1.45;
  transition:color .15s,border-color .15s,background-color .15s;
}
.choices small { display:block; font-size:13px; color:var(--vp-c-text-2); font-weight:480 }
.choices > [aria-pressed=true] { background:var(--tint); border-color:var(--action); color:var(--action) }
.chosen { position:absolute; right:14px; top:14px; width:19px; height:19px; padding:3px; border-radius:50%; color:var(--on-action); background:var(--action) }
.download-row { justify-content:space-between; gap:22px }
.file-info { min-width:0 }
.file { flex-wrap:wrap; gap:4px 12px; font-size:15px; font-weight:600; overflow-wrap:anywhere }
.file span { font-size:14px; color:var(--vp-c-text-2); font-weight:480 }
.file a { color:var(--action) }
.more { gap:9px; margin-top:7px; font-size:13px; color:var(--vp-c-text-3) }
.file-actions { gap:12px; flex-shrink:0 }
.file-actions a {
  min-height:48px; gap:8px; justify-content:center; padding:9px 20px;
  font-size:15px; font-weight:620; border-radius:13px; border:1px solid var(--vp-c-divider);
  transition:transform .15s,border-color .15s;
}
.file-actions .download-primary { background:var(--action); border-color:var(--action); color:var(--on-action) }
.file-actions a:active { transform:scale(.985) }
@media(hover:hover) and (pointer:fine) {
  .choices > *:hover,.download-direct:hover { border-color:var(--action); color:var(--action) }
  .file-actions .download-primary:hover { transform:translateY(-2px) }
  .more a:hover { color:var(--action); text-decoration:underline; text-underline-offset:3px }
}
.standalone .choices { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin:18px 0 }
.standalone .choices > * { padding:10px 16px }
.standalone .download-row { display:grid; gap:12px }
.standalone .file-info { display:contents }
.standalone .more { order:1; margin:0 }
@media(max-width:959px) {
  .desktop-download { padding:24px }
  .choices { gap:10px }
  .choices > * { gap:10px; padding:13px; font-size:16px }
  .chosen { right:9px; top:9px; width:16px; height:16px }
  .file-actions a { padding-inline:14px; font-size:14px }
}
@media(max-width:800px) {
  .choices { grid-template-columns:repeat(2,minmax(0,1fr)); margin:18px 0 }
  .download-row { display:grid; gap:14px }
  .file-info { display:contents }
  .more { order:1; margin:0 }
}
@media(max-width:680px) {
  .desktop-download { padding:20px; border-radius:18px }
  header { gap:10px }
  .choices > *,.standalone .choices > * { gap:8px; padding:12px; font-size:15px; border-radius:12px }
  .choices svg:first-child { width:19px }
  .chosen { top:8px; right:8px }
  .file { font-size:14px }
  .file span,.more { font-size:13px }
  .more { justify-content:center; gap:6px }
  .file-actions { gap:8px }
  .file-actions a { padding-inline:6px; min-height:46px; gap:4px; border-radius:11px; flex:1 }
  .file-actions .download-primary { flex:1.15 }
}
@media(max-width:400px) {
  .desktop-download { padding:17px 14px }
  .file,.file span { font-size:12px; column-gap:7px }
  .choices svg:first-child { display:none }
  .choices > *,.standalone .choices > * { padding:10px 14px }
  .more { font-size:12px }
  .file-actions svg { display:none }
}
</style>
