<script setup>
import { onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { ArrowRight, CalendarDays, Download, Monitor, Server } from '@lucide/vue'
import { desktopVersion } from '../../../lib/desktop.mjs'
import pinned from '../../../data/desktop.json'
import { version } from '../../../data/calendar.json'
import WeeklyExample from './components/WeeklyExample.vue'
import DesktopDownload from './components/DesktopDownload.vue'
import ProductGallery from './components/ProductGallery.vue'

const desktopPage = __DESKTOP_PAGE__
const client = ref(false)
const copyState = ref('')
onMounted(() => { client.value = true })

async function copyLink() {
  try {
    await navigator.clipboard.writeText(desktopPage)
    copyState.value = 'copied'
  } catch {
    copyState.value = 'manual'
  }
}
</script>

<template>
  <main class="portal">
    <section class="home-hero" aria-labelledby="hero-title">
      <div class="home-wrap hero-layout">
        <div class="hero-copy">
          <p class="edition">异环<span>国服云游戏助手</span></p>
          <h1 id="hero-title">收菜、清体力，<br><span>到点自动跑。</span></h1>
          <p class="benefit">早上领邮件、派物流，周末打周本。<br>在电脑或 NAS 上排好一周就行。</p>
          <div class="hero-actions">
            <a class="primary desktop-action" href="#download"><Download :size="19" aria-hidden="true"/>下载桌面版</a>
            <button v-if="client" class="primary phone-action" type="button" @click="copyLink">复制电脑下载页链接</button>
            <a v-else class="primary phone-action" :href="withBase('/guide/desktop.html')">电脑下载页链接</a>
            <a class="nas-link" :href="withBase('/guide/docker.html#start')">NAS 部署指南<ArrowRight :size="19" aria-hidden="true"/></a>
          </div>
          <div class="hero-meta">
            <p class="desktop-meta">{{ desktopVersion(pinned) }}　·　Windows / macOS / Linux</p>
            <div class="phone-meta" role="status">
              <template v-if="copyState === 'manual'">
                <label>手动复制链接，或<a :href="withBase('/guide/desktop.html')">打开下载页</a>
                  <input readonly :value="desktopPage" aria-label="电脑下载页链接" @focus="$event.target.select()">
                </label>
              </template>
              <template v-else-if="copyState === 'copied'">链接已复制，发到电脑上就能下载。</template>
              <template v-else-if="client">电脑装好后，手机也能管日常。</template>
              <template v-else>长按复制链接，发到电脑上下载。</template>
            </div>
          </div>
          <div class="home-tools">
            <a :href="withBase('/presets/')">日常方案</a>
            <a :href="withBase('/calendar/')"><CalendarDays :size="16" aria-hidden="true"/>{{ version.number }} 活动日历</a>
            <a :href="withBase('/strategies/')">0+1 自动出招</a>
            <a :href="withBase('/codes/')">兑换码</a>
          </div>
        </div>
        <WeeklyExample/>
      </div>
    </section>

    <DesktopDownload id="download" home class="home-wrap"/>
    <ProductGallery/>

    <section id="devices" class="home-wrap home-section" aria-label="选择运行设备">
      <a class="device surface lift" :href="withBase('/guide/desktop.html#tray')">
        <Monitor aria-hidden="true"/>
        <h2>在电脑上跑</h2>
        <p>关窗口后留在托盘，电脑休眠时暂停。</p>
        <strong>设置开机自启 <ArrowRight :size="17" aria-hidden="true"/></strong>
      </a>
      <a class="device surface lift" :href="withBase('/guide/docker.html#start')">
        <Server aria-hidden="true"/>
        <h2>交给常开的 NAS</h2>
        <p>电脑关机也能按时跑，用手机就能改排班。</p>
        <strong>复制 Compose 配置 <ArrowRight :size="17" aria-hidden="true"/></strong>
      </a>
    </section>
  </main>
</template>

<style>
.portal {
  --action: #354bd1;
  --on-action: #fff;
  line-height: 1.6;
  padding-bottom: 64px;
}
.dark .portal { --action: #9bebe3; --on-action: #101a34 }
.Layout:has(.portal) .VPLocalNav.empty { display:none }
.home-wrap { width: min(1140px,100% - 80px); margin-inline: auto }
.home-hero { overflow: clip }
.hero-layout { display:grid; grid-template-columns:47% 53%; align-items:center; min-height:600px; padding-block:72px 78px }
.hero-copy { position:relative; z-index:1 }
.edition { color:var(--action); font-size:13px; font-weight:660; letter-spacing:.07em }
.edition { display:flex; align-items:center; gap:11px }
.edition::before { content:""; width:8px; height:8px; border-radius:50%; background:#28756a }
.dark .edition::before { background:#ffcb84 }
.edition span { padding-left:12px; border-left:1px solid var(--vp-c-text-3); line-height:1 }
.hero-copy h1 {
  margin:24px 0 19px;
  font-size:clamp(44px,4.4vw,62px);
  line-height:1.26;
  font-weight:760;
  letter-spacing:-.025em;
}
.hero-copy h1 span { color:var(--action) }
.benefit,.hero-meta,.device p { color:var(--vp-c-text-2) }
.benefit { font-size:17px; line-height:1.95 }
.hero-actions { display:flex; flex-wrap:wrap; gap:16px; margin-top:30px }
.hero-actions a,.hero-actions button {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:12px;
  min-height:52px;
  border:1px solid transparent;
  border-radius:14px;
  padding:10px 23px;
  font-size:16px;
  font-weight:630;
  transition:transform .16s;
}
.hero-actions .primary { color:var(--on-action); background:var(--action) }
.hero-actions .nas-link { border-color:var(--vp-c-divider) }
.hero-actions :active { transform:scale(.985); transition-duration:80ms }
.hero-meta { margin-top:22px; font-size:14px; line-height:1.9 }
.home-tools { display:flex; flex-wrap:wrap; gap:6px 20px; margin-top:12px; font-size:14px; color:var(--action) }
.home-tools a { display:flex; align-items:center; gap:6px; font-weight:600; min-height:32px }
.home-tools a:hover { text-decoration:underline; text-underline-offset:4px }
.hero-actions .phone-action,.phone-meta { display:none }
.home-section { margin-top:88px; scroll-margin-top:calc(var(--vp-nav-height) + 16px) }
.gallery-top h2,.portal .desktop-download h2 { font-size:clamp(26px,2.4vw,32px); line-height:1.35; font-weight:710; letter-spacing:-.02em }
#devices { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:22px }
.device {
  display:grid; grid-template-columns:auto 1fr; align-items:center; column-gap:14px;
  padding:26px 30px; border-radius:20px;
}
.device svg,.device strong,.phone-meta a { color:var(--action) }
.device h2 { font-size:21px; font-weight:660 }
.device p,.device strong { grid-column:2; font-size:15px }
.device p { margin:6px 0 18px }
.device strong { display:flex; align-items:center; gap:6px; font-weight:630 }
.phone-meta a { text-decoration:underline; text-underline-offset:3px }
@media(hover:hover) and (pointer:fine) {
  .hero-actions .primary:hover:not(:active) { transform:translateY(-2px) }
  .hero-actions .nas-link:hover { border-color:var(--action) }
}
@media(max-width:959px) {
  .home-wrap { width:calc(100% - 48px) }
  .hero-layout { grid-template-columns:1fr 1fr; gap:22px; padding-block:56px; min-height:0 }
  .hero-copy h1 { font-size:clamp(36px,4.9vw,45px) }
  .benefit { font-size:15px }
  .hero-actions { gap:10px; margin-top:22px }
  .hero-actions a,.hero-actions button { font-size:14px; gap:6px; min-height:46px; padding:9px 13px }
  .hero-meta { font-size:13px; margin-top:15px }
  .device { padding:22px }
  .home-section { margin-top:60px }
}
@media(max-width:680px), (hover:none) and (pointer:coarse) {
  .hero-actions .desktop-action,.desktop-meta { display:none }
  .hero-actions .phone-action { display:flex; flex:1 }
  .phone-meta { display:block }
  .phone-meta input { display:block; padding:8px; background:var(--paper); border:1px solid var(--vp-c-divider); border-radius:8px; font-size:16px; width:100%; color:var(--vp-c-text-1) }
}
@media(max-width:680px) {
  .home-wrap { width:min(100% - 40px,500px) }
  .hero-layout { grid-template-columns:minmax(0,1fr); padding-block:32px 36px; gap:24px }
  body:has(#nl-badge-frame) .home-hero { padding-bottom:calc(64px + env(safe-area-inset-bottom)) }
  .hero-copy h1 { margin:13px 0 12px; font-size:clamp(32px,9.55vw,42px); line-height:1.32 }
  .benefit { line-height:1.82 }
  .hero-actions { gap:9px; margin-top:20px }
  .hero-actions a,.hero-actions button { padding-inline:10px; border-radius:12px; gap:5px }
  .hero-actions svg { width:16px }
  .home-section { margin-top:48px }
  #devices { grid-template-columns:minmax(0,1fr); gap:12px }
  .device { padding:20px; border-radius:16px; column-gap:9px }
  .device h2 { font-size:18px }
  .device p,.device strong { grid-column:1/-1; font-size:14px }
  .device p { margin:8px 0 14px }
  .portal { padding-bottom:36px }
}
@media(max-width:359px) {
  .home-wrap { width:calc(100% - 32px) }
  .portal .desktop-download h2 { font-size:23px }
  .hero-actions a,.hero-actions button { padding-inline:7px; font-size:13px }
  .hero-actions .nas-link svg { display:none }
}
</style>
