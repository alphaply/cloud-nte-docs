<script setup>
import { computed, ref } from 'vue'
import { Clock3, Monitor, Server, Ticket } from '@lucide/vue'
import AmbientHero from './AmbientHero.vue'
import { afterPass, allowance, freeBudget } from '../../../../lib/preset-planner.mjs'

const days = ref(7)
const firstDay = ref(1)
const passDays = ref(7)
const devices = [
  { id:'pc', icon:Monitor, duration:'2 年以上' },
  { id:'nas', icon:Server, duration:'约 14 周' }
]
const rows = computed(() => devices.map(device => {
  const budget = freeBudget(device.id, days.value, firstDay.value)
  return { ...device, ...budget, restored:afterPass(budget.balance, passDays.value) }
}))
</script>

<template>
  <section class="budget" aria-label="时长预算对比">
    <div class="free surface">
      <div class="toolbar">
        <h2><Clock3 :size="19" aria-hidden="true"/>免费时长预算</h2>
        <div class="controls" role="group" aria-label="预算周期">
          <button v-for="n in [7,30]" :key="n" type="button" :aria-pressed="days === n"
                  @click="days=n">{{ n }} 天</button>
        </div>
      </div>
      <div class="income">
        <span>新人底仓 {{ allowance.initial }} 分钟，每天领 {{ allowance.daily }} 分钟，<b>{{ days }} 天共领 {{ rows[0].earned }} 分钟</b>。</span>
        <label v-if="days===30">起始日
          <select v-model="firstDay">
            <option v-for="(day,i) in '一二三四五六日'" :key="day" :value="i+1">周{{ day }}</option>
          </select>
        </label>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div v-for="r in rows" :key="r.id" class="row" :class="r.id">
          <h3><component :is="r.icon" :size="18" aria-hidden="true"/>{{ r.id.toUpperCase() }}</h3>
          <span class="usage">用时 <b>{{ r.used }}</b> 分</span>
          <span class="cost">净耗 <b>{{ r.spent }}</b> 分</span>
          <div class="track" aria-hidden="true">
            <i :style="{width:r.balance / allowance.initial * 100 + '%'}"/>
          </div>
          <span class="balance">剩 {{ r.balance }} 分</span>
          <span class="duration">{{ allowance.initial }} 分钟可跑 {{ r.duration }}</span>
        </div>
      </div>
    </div>

    <div class="pass surface">
      <div class="skyline" aria-hidden="true"><AmbientHero/></div>
      <div class="toolbar">
        <h2><Ticket :size="20" aria-hidden="true"/>畅玩卡回血</h2>
        <div class="controls" role="group" aria-label="畅玩卡天数">
          <button v-for="n in [7,28]" :key="n" type="button" :aria-pressed="passDays===n"
                  @click="passDays=n">{{ n }} 天</button>
        </div>
      </div>
      <p class="gain">最多攒回 <strong>{{ passDays * allowance.daily }}</strong> 分钟</p>
      <p>用卡期间照领，免费时长上限 {{ allowance.cap }} 分钟。</p>
      <div class="estimate" aria-live="polite" aria-atomic="true">
        <p>零氪跑 {{ days }} 天，再用卡 {{ passDays }} 天</p>
        <div v-for="r in rows" :key="r.id">
          <b>{{ r.id.toUpperCase() }}</b>
          <span>{{ r.balance }} → <b>{{ r.restored }}</b> 分钟</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.budget { display:grid; grid-template-columns:minmax(0,2fr) minmax(344px,1fr); gap:16px }
.surface { padding:18px 22px; font-size:14px; color:var(--vp-c-text-2) }
.toolbar,h2,h3,.controls,.income,.estimate div { display:flex; align-items:center }
.toolbar,.income,.estimate div { justify-content:space-between; gap:6px }
h2 { font-size:18px; font-weight:670; gap:8px; color:var(--vp-c-text-1) }
h2 svg { color:var(--vp-c-brand-1) }
.controls { gap:2px; border-radius:10px; padding:3px; background:var(--vp-c-bg-soft) }
button,select { padding:6px 12px; font-size:14px; border-radius:8px; font-weight:600; line-height:20px; cursor:pointer }
button[aria-pressed=true],select { color:var(--vp-c-brand-1); background:var(--paper); box-shadow:0 1px 4px #00103618 }
button:hover { color:var(--vp-c-brand-1) }
.income { flex-wrap:wrap; margin:8px 0 14px }
.income b { white-space:nowrap }
select { appearance:auto; border:1px solid var(--vp-c-divider); padding:3px 6px }
b { color:var(--vp-c-text-1); font-weight:630 }
.row { display:grid; grid-template-columns:80px 1fr 112px; align-items:center; gap:6px 12px; padding-top:12px; border-top:1px solid var(--vp-c-divider) }
.row+.row { margin-top:14px }
h3 { font-size:16px; gap:7px; font-weight:670; color:var(--ink) }
.usage b,.cost b { font-size:18px }
.cost { text-align:right }
.cost b,.balance { color:var(--ink) }
.track { grid-column:1/3; height:9px; background:var(--vp-c-bg-soft); border-radius:8px }
.track i { display:block; height:100%; background:var(--tone); border-radius:inherit }
.balance { font-weight:600; text-align:right }
.duration { grid-column:1/-1; font-size:13px }
.pass {
  position:relative;
  isolation:isolate;
  overflow:hidden;
  display:flex;
  flex-direction:column;
  background:linear-gradient(135deg,color-mix(in srgb,var(--tone) 14%,var(--paper)),var(--paper));
  border-color:color-mix(in srgb,var(--tone) 38%,var(--paper));
}
.skyline { position:absolute; inset:0 -12% 32% 38%; z-index:-1; pointer-events:none }
.skyline :deep(.ambient::before),.skyline :deep(.tracks) { display:none }
.skyline :deep(.city) { width:145%; bottom:4%; opacity:.21; color:var(--tone) }
.pass h2,.pass h2 svg,.gain,.estimate span b { color:var(--ink) }
.gain { margin:12px 0 6px; line-height:1.3; font-size:17px; font-weight:600 }
.gain strong { font-size:36px; letter-spacing:-.04em; font-weight:720 }
.estimate { margin-top:auto; padding-top:14px }
.estimate p { border-top:1px solid var(--vp-c-divider); padding-top:10px; margin-bottom:6px }
.estimate div { line-height:1.85 }
.estimate span b { font-size:16px }
@media(max-width:940px) {
  .budget { grid-template-columns:minmax(0,1fr); gap:12px }
  .pass { display:grid; grid-template-columns:1fr 1fr; gap:0 24px }
  .pass .toolbar { grid-column:1/-1 }
  .estimate { grid-area:2/2/4/3; margin-top:0 }
  .estimate p { border:0; padding-top:0 }
  .skyline { inset:0 44% 0 10% }
}
@media(max-width:680px) {
  .surface { font-size:13px; padding:14px 16px }
  .pass { display:block }
  .estimate p { border-top:1px solid var(--vp-c-divider); padding-top:10px }
  .skyline { inset:0 -10% 30% 30% }
  h2 { font-size:16px; gap:6px }
  h3 { font-size:14px; gap:5px }
  button { font-size:13px; padding:6px 9px }
  .income { margin:8px 0 10px }
  .row { grid-template-columns:60px 1fr 94px; gap:5px 8px; padding-top:8px }
  .usage { text-align:center }
  .usage b,.cost b { font-size:16px }
  .row+.row { margin-top:9px }
  .gain { margin:8px 0 3px }
  .gain strong { font-size:29px }
}
@media(max-width:370px) {
  .surface { padding:12px }
  button { padding-inline:7px }
  .row { grid-template-columns:54px 1fr 83px; font-size:12px; gap:5px }
  .row b { font-size:14px }
}
</style>
