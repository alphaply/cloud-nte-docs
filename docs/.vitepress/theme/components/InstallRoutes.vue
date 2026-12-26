<script setup>
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { ArrowUpRight, MonitorDown, Server } from '@lucide/vue'
import { platforms } from '../../../../lib/desktop.mjs'
import { usePlatform } from '../usePlatform.js'

defineProps({ hero: Boolean })
const detected = usePlatform()
const recommendation = computed(() => {
  const item = platforms.find(p => p.id === detected.value)
  if (item) return item.title + ' ' + item.chip + ' · .' + item.suffix.split('.').at(-1)
  return detected.value === 'mac' ? 'macOS · 选芯片下载 .dmg' : 'Windows / macOS / Linux'
})
</script>

<template>
  <nav class="install-routes" :class="{hero}" aria-label="选择安装方式">
    <a class="pc-route" :href="withBase('/guide/desktop.html')">
      <MonitorDown :size="23" aria-hidden="true"/>
      <span><strong>个人电脑 · 下载桌面版</strong><small>{{ recommendation }}</small></span>
      <ArrowUpRight :size="17" aria-hidden="true"/>
    </a>
    <a class="nas-route" :href="withBase('/guide/docker.html')">
      <Server :size="22" aria-hidden="true"/>
      <span><strong>NAS / 服务器 · Docker</strong><small>2 核 3G · low_cpu · 24h 挂机</small></span>
      <ArrowUpRight :size="17" aria-hidden="true"/>
    </a>
  </nav>
</template>

<style scoped>
.install-routes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:22px 0}
.install-routes a{display:flex;align-items:center;gap:13px;padding:16px 17px;border:1px solid var(--vp-c-divider);border-radius:15px;text-decoration:none;line-height:1.5;color:var(--vp-c-text-1);background:var(--paper);transition:transform .2s,box-shadow .2s}
.install-routes a::after{display:none}
.install-routes a.pc-route{color:white;background:var(--vp-c-brand-3);border-color:transparent}
.install-routes svg{flex:none}
.install-routes strong,.install-routes small{display:block}
.install-routes strong{font-size:16px;font-weight:680}
.install-routes small{font-size:12px;margin-top:3px;font-weight:500}
.install-routes svg:last-child{margin-left:auto;align-self:flex-start}
.install-routes.hero{max-width:565px;margin:26px 0 0}
.hero a.pc-route{background:white;color:#162a56}
.hero .pc-route small{color:#364db8}
.hero a.nas-route{color:white;background:#17286399;border-color:#d2e4ff80;backdrop-filter:blur(12px)}
.hero .nas-route small{color:#eaf0ff}
.hero a:focus-visible{outline:3px solid white}
@media(hover:hover){.install-routes a:hover{transform:translateY(-3px);box-shadow:0 7px 20px #10154926}}
@media(max-width:1240px){.install-routes:not(.hero){grid-template-columns:1fr}}
@media(max-width:680px){
  .install-routes.hero{grid-template-columns:1fr;gap:9px;margin-top:18px}
  .install-routes a{gap:12px;padding:12px 15px;border-radius:12px}
  .install-routes strong{font-size:15px}
  .install-routes small{margin-top:1px}
  .install-routes svg:last-child{align-self:center}
}
@media(max-width:360px){.install-routes a{gap:9px;padding:11px}.install-routes small{font-size:11px}}
</style>
