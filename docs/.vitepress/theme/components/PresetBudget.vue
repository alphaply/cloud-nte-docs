<script setup>
import { computed, ref } from 'vue'
import { ArrowDown, Clock3, Monitor, Server, Ticket } from '@lucide/vue'
import AmbientHero from './AmbientHero.vue'
import { freeBudget, plans } from '../../../../lib/preset-planner.mjs'

const days = ref(7)
const sundays = ref(4)
const rows = computed(() => plans.filter(p => p.id !== 'pass').map(plan => ({
  id:plan.id, label:plan.id==='pc'?'家用 PC':'NAS 极简',
  ...freeBudget(plan, days.value, days.value === 7 ? 1 : sundays.value)
})))
const lowReserve = computed(() => rows.value.filter(r => r.left < r.reserve))
const ticks = computed(() => days.value === 7 ? [0, 15, 30, 45, 60, 75, 90, 105] : [0, 90, 180, 270, 360, 450])
const percent = value => value / rows.value[0].limit * 100 + '%'
</script>

<template>
  <section class="budget" aria-label="时长预算对比">
    <div class="free surface">
      <div class="toolbar">
        <h2><Clock3 :size="19" aria-hidden="true"/>免费时长 <span>每天领 15 分钟</span></h2>
        <div class="controls" role="group" aria-label="预算周期">
          <button v-for="n in [7,30]" :key="n" type="button" :aria-pressed="days === n"
                  @click="days=n">{{ n }} 天</button>
        </div>
      </div>
      <div v-if="days === 30" class="month">
        <span>这 30 天里有几个周日？</span>
        <div class="controls" role="group" aria-label="周日次数">
          <button v-for="n in [4,5]" :key="n" type="button" :aria-pressed="sundays === n"
                  @click="sundays=n">{{ n }} 个</button>
        </div>
      </div>
      <div class="chart" aria-live="polite" aria-atomic="true">
        <div class="ruler">
          <span>零氪方案</span>
          <div class="ticks">
            <span v-for="n in ticks" :key="n" :style="{left:percent(n)}">{{ n }}<template v-if="n===rows[0].limit"> 分钟</template></span>
          </div>
          <span>预计余量</span>
        </div>
        <div class="plot">
          <div class="grid" aria-hidden="true">
            <i v-for="n in ticks" :key="n" :style="{left:percent(n)}"/>
          </div>
          <div v-for="r in rows" :key="r.id" class="row" :class="r.id">
            <div class="identity">
              <component :is="r.id==='pc'?Monitor:Server" :size="18" aria-hidden="true"/>
              <b>{{ r.label }}</b>
              <span>预计用 {{ r.used }} 分</span>
            </div>
            <div class="track">
              <span class="daily" :style="{width:percent(r.daily)}">日常 {{ r.daily }}</span>
              <span class="extras" :style="{width:percent(r.extras)}"><span class="sr-note">周日加项</span>+{{ r.extras }}</span>
              <span class="reserve" :style="{width:percent(Math.min(r.left,r.reserve))}" aria-hidden="true"></span>
            </div>
            <div class="left">余 <strong>{{ r.left }}</strong> 分</div>
          </div>
        </div>
      </div>
      <div class="legend" aria-live="polite">
        <span><i class="reserve" aria-hidden="true"/>每天预留 1 分钟，目标 {{ rows[0].reserve }} 分钟</span>
        <span>周日加项含周本、展柜和排球</span>
        <strong v-for="r in lowReserve" :key="r.id">{{ r.id.toUpperCase() }} 预留不足，周赛前请查看累计余额</strong>
      </div>
    </div>
    <div class="pass surface">
      <div class="skyline" aria-hidden="true"><AmbientHero/></div>
      <h2><Ticket :size="21" aria-hidden="true"/>98 元畅玩卡</h2>
      <p class="duration"><strong>28</strong> 天不限时</p>
      <p>有卡也能领免费时长，到期后接着用。</p>
      <a href="#cloud">怎么自动领 <ArrowDown :size="14" aria-hidden="true"/></a>
      <div class="coverage" aria-hidden="true">
        <i v-for="day in days" :key="day" :class="{off:day>28}"/>
      </div>
      <div class="key">
        <template v-if="days>28">
          <span>用卡 28 天</span>
          <span>免费时长补 {{ days-28 }} 天</span>
        </template>
        <span v-else>本周可攒 {{ rows[0].limit }} 分钟</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.budget { display:grid; grid-template-columns:minmax(0,2.2fr) minmax(292px,1fr); gap:16px }
.free,.pass { padding:20px 24px }
.free { --start:130px; --end:96px; --cols:var(--start) minmax(0,1fr) var(--end); min-width:0 }
.toolbar,h2,.controls,.month,.track,.legend,.legend span,.key,.coverage { display:flex; align-items:center }
.toolbar,.key { justify-content:space-between; gap:8px }
h2 { font-size:18px; font-weight:670; gap:8px }
h2 svg { color:var(--vp-c-brand-1) }
h2 span { margin-left:6px; font-weight:500; font-size:13px; color:var(--vp-c-text-2) }
.controls { gap:2px; border-radius:10px; padding:3px; background:var(--vp-c-bg-soft) }
button { padding:6px 14px; font-size:14px; border-radius:8px; font-weight:600; line-height:20px; color:var(--vp-c-text-2) }
button[aria-pressed=true] { color:var(--vp-c-brand-1); background:var(--paper); box-shadow:0 1px 4px #00103618 }
button:hover { color:var(--vp-c-brand-1) }
.month { justify-content:flex-end; gap:12px; font-size:13px; margin-top:8px; color:var(--vp-c-text-2) }
.month button { font-size:13px; padding-block:4px }
.chart { margin-top:14px }
.ruler,.row { display:grid; grid-template-columns:var(--cols); align-items:center }
.ruler { font-size:12px; color:var(--vp-c-text-3); padding-block:3px 7px; border-bottom:1px solid var(--vp-c-divider) }
.ruler>span:last-child,.left { text-align:right }
.plot,.ticks,.track { position:relative }
.ticks span { position:absolute; top:50%; transform:translate(-50%,-50%); white-space:nowrap }
.ticks span:last-child { font-weight:650; color:var(--red) }
.grid { position:absolute; inset:0 var(--end) 0 var(--start); pointer-events:none }
.grid i { position:absolute; height:100%; border-left:1px dashed var(--vp-c-divider) }
.grid i:last-child { border-left:2px solid var(--red); z-index:1 }
.row { min-height:62px }
.identity { display:grid; grid-template-columns:auto 1fr; column-gap:8px; align-items:center; line-height:1.55 }
.identity svg { color:var(--ink); grid-row:1/3 }
.identity b { font-size:15px; font-weight:640 }
.identity span { font-size:12px; color:var(--vp-c-text-2) }
.track { height:25px; font-size:12px; font-weight:620; line-height:25px; text-align:center; background:var(--vp-c-bg-soft); border-radius:6px 0 0 6px }
.track>span { height:100%; white-space:nowrap }
.daily { color:#fff; background:var(--ink); border-radius:6px 0 0 6px }
.dark .daily { color:var(--vp-c-bg) }
.extras { color:var(--vp-c-text-1); background:color-mix(in srgb,var(--tone) 30%,var(--paper)) }
.reserve { background:repeating-linear-gradient(-55deg,var(--vp-c-text-3) 0 1px,transparent 1px 4px) }
.left { font-size:13px; color:var(--vp-c-text-2) }
.left strong { font-size:20px; font-weight:660; color:var(--ink) }
.legend { margin-top:12px; font-size:13px; line-height:1.65; color:var(--vp-c-text-2); gap:4px 18px; flex-wrap:wrap }
.legend i { width:13px; height:13px; margin-right:7px; border-radius:3px; background-color:var(--vp-c-bg-soft) }
.legend strong { color:var(--red); font-weight:600 }
.pass {
  position:relative;
  isolation:isolate;
  overflow:hidden;
  display:flex;
  flex-direction:column;
  background:linear-gradient(135deg,color-mix(in srgb,var(--tone) 14%,var(--paper)),var(--paper));
  border-color:color-mix(in srgb,var(--tone) 38%,var(--paper));
}
.skyline { position:absolute; inset:0 0 17% 24%; z-index:-1; pointer-events:none }
.skyline :deep(.ambient::before),.skyline :deep(.tracks) { display:none }
.skyline :deep(.city) { width:116%; bottom:5%; color:var(--tone); opacity:.24; transform:translateX(-50%) }
.pass h2,.pass h2 svg,.duration { color:var(--ink) }
.pass h2 { min-height:38px }
.duration { margin-top:8px; line-height:1.25; font-size:20px; font-weight:650 }
.duration strong { font-size:42px; letter-spacing:-.04em; font-weight:720 }
.pass p:not(.duration) { font-size:14px; margin-top:9px; line-height:1.7; color:var(--vp-c-text-2) }
.pass a { display:inline-flex; width:fit-content; align-items:center; gap:5px; margin:8px 0 16px; line-height:1.7; color:var(--ink); font-size:13px; font-weight:620 }
.pass a:hover { text-decoration:underline; text-underline-offset:3px }
.coverage { margin-top:auto; gap:3px }
.coverage i { height:14px; flex:1; border-radius:3px; background:var(--tone) }
.coverage .off { background:var(--teal) }
.key { margin-top:7px; font-size:12px; color:var(--vp-c-text-2); line-height:1.65 }
@media(max-width:1080px) {
  .free { --start:110px; --end:84px }
  .free,.pass { padding:16px }
  .identity { column-gap:5px }
}
@media(max-width:940px) {
  .budget { grid-template-columns:minmax(0,1fr); gap:12px }
  .pass { display:grid; grid-template-columns:1fr 1fr; gap:0 24px }
  .pass h2 { min-height:0 }
  .duration { grid-area:2 / 1; margin-top:5px }
  .duration strong { font-size:33px }
  .pass p:not(.duration) { grid-area:3 / 1; margin:5px 0 0 }
  .pass a { grid-area:4 / 1; margin:5px 0 0 }
  .coverage { grid-area:2 / 2; align-self:end }
  .key { grid-area:3 / 2; align-self:start }
  .skyline { inset:0 10% 10% 40% }
}
@media(max-width:680px) {
  .free,.pass { padding:14px 16px }
  h2 { font-size:16px; gap:6px }
  h2 span { margin-left:1px; font-size:12px }
  .controls button { font-size:13px; padding:6px 10px }
  .chart { margin-top:10px }
  .ruler { display:block; padding:0; border:none }
  .ticks { height:25px; font-size:11px }
  .ticks span:first-child { transform:translateY(-50%) }
  .ticks span:last-child { transform:translate(-100%,-50%) }
  .ticks span:nth-last-child(2) { display:none }
  .ruler>span,.grid { display:none }
  .row { grid-template-columns:minmax(0,1fr) auto; gap:4px; padding-block:6px }
  .identity { display:flex; gap:6px }
  .identity b { font-size:14px }
  .identity span { margin-left:2px }
  .track { grid-area:2 / 1 / 3 / -1; height:21px; line-height:21px; font-size:11px }
  .track::after { content:""; position:absolute; right:0; top:-4px; bottom:-4px; border-right:2px solid var(--red) }
  .left strong { font-size:17px }
  .legend { font-size:12px; margin-top:9px; gap:4px 12px }
  .pass { grid-template-columns:auto auto; justify-content:space-between; gap:0 6px; align-items:center }
  .duration { grid-area:1 / 2; font-size:15px; margin:0; text-align:right }
  .duration strong { font-size:25px }
  .pass p:not(.duration),.pass a,.coverage,.key { grid-area:auto / 1 / auto / -1; font-size:12px }
  .pass p:not(.duration) { margin-top:6px }
  .pass a { margin:4px 0 10px }
  .coverage i { height:10px }
  .skyline { inset:0 10% 12% 28% }
}
@media(max-width:410px) {
  h2 span { font-size:11px }
  .controls button { padding-inline:8px }
  .ticks span:nth-child(even):not(:last-child) { display:none }
}
@media(max-width:370px) {
  .toolbar h2 { display:block }
  .toolbar h2 span { display:block }
  .toolbar svg { display:none }
  .track { font-size:10px }
  .identity span { font-size:11px }
}
</style>
