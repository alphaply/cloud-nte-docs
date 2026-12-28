<script setup>
import { withBase } from 'vitepress'
import { frequency, minutes, plans, timings } from '../../../../lib/preset-planner.mjs'

const longest = Math.max(...Object.values(timings).flatMap(t => [t.pc,t.nas]))
const pcOnNas = minutes(plans.find(plan => plan.id==='pc').daily,'nas')
const columns = { pc:'家用 PC', nas:'NAS' }
const labels = { pc:' PC', nas:' NAS', pass:'全清' }
const rows = Object.entries(timings).map(([kind,t]) => ({
  kind, ...t, schedule:plans.map(plan => ({ id:plan.id, when:frequency(plan,kind) }))
}))
</script>

<template>
  <section aria-labelledby="timings">
    <header>
      <h2 id="timings">模块用时估算（分钟）</h2>
      <a :href="withBase('/guide/login.html#trial')">用临时清单试跑 →</a>
    </header>
    <div class="surface">
      <table>
        <thead>
          <tr>
            <th scope="col">模块</th>
            <th v-for="(name,device) in columns" :key="device" scope="col">
              <span class="wide">{{ name }}</span>
              <span class="narrow">{{ device==='pc'?'PC':'NAS' }}</span>
            </th>
            <th v-for="plan in plans" :key="plan.id" :class="plan.id" scope="col">
              {{ plan.id==='pass'?'畅玩卡':'零氪' }}<br class="narrow">{{ labels[plan.id] }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in rows" :key="t.kind">
            <th scope="row">{{ t.name }}</th>
            <td v-for="(_,device) in columns" :key="device" :class="device">
              <div class="time">
                <span>{{ t[device].toFixed(1) }}</span>
                <div aria-hidden="true"><i :style="{width:t[device]/longest*100+'%'}"/></div>
              </div>
            </td>
            <td v-for="{id,when} in t.schedule" :key="id" class="when" :class="id">
              <span v-if="when!=='—'">{{ when }}</span>
              <template v-else>—</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>每个时段计一次进场，官网检查不耗云时长。NAS 每天查码按 {{ timings.redeem.nas }} 分钟估算。若在 NAS 上跑零氪 PC 的平日任务，预计需 {{ pcOnNas }} 分钟，实际用时以试跑为准。</p>
  </section>
</template>

<style scoped>
section { margin-top:26px }
header { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap }
h2 { font-size:19px; font-weight:670 }
a { font-size:14px; color:var(--vp-c-brand-1); font-weight:600 }
p { font-size:13px; line-height:1.75; color:var(--vp-c-text-2) }
a:hover { text-decoration:underline }
.surface { padding:4px 22px 6px; margin:12px 0 10px }
table { width:100%; table-layout:fixed; border-collapse:collapse; font-size:13px; text-align:left }
thead th { padding:11px 0; color:var(--vp-c-text-2); font-size:13px; font-weight:610 }
thead th:first-child { width:17% }
thead th:nth-child(2),thead th:nth-child(3) { width:23% }
thead th:nth-child(n+4),.when { text-align:center; color:var(--ink) }
tbody tr { border-top:1px solid var(--vp-c-divider) }
tbody tr:hover { background:var(--vp-c-bg-soft) }
tbody th { font-size:14px; font-weight:550; padding:7px 0 }
.time { display:flex; align-items:center; gap:10px; margin-right:12% }
.time span { width:4ch; text-align:right; font-weight:570 }
.time div { flex:1; height:7px; background:var(--vp-c-bg-soft); border-radius:5px }
.time i { display:block; height:100%; border-radius:5px; background:var(--tone) }
.when { color:var(--vp-c-text-3); font-size:12px }
.when span { display:inline-block; min-width:55px; padding:1px 7px; border-radius:5px; color:var(--ink); font-weight:570; background:color-mix(in srgb,var(--tone) 11%,var(--paper)) }
.narrow { display:none }
@media(max-width:850px) {
  .surface { padding-inline:16px }
  thead th:first-child { width:19% }
  thead th:nth-child(2),thead th:nth-child(3) { width:20% }
}
@media(max-width:680px) {
  section { margin-top:18px }
  h2 { font-size:18px }
  a { font-size:12px }
  .surface { padding:2px 10px 4px; margin:9px 0 }
  .wide,.time div { display:none }
  .narrow { display:revert }
  thead th,tbody th,table { font-size:12px }
  thead th { text-align:center; line-height:1.45 }
  thead th:first-child { width:28%; text-align:left }
  thead th:nth-child(2),thead th:nth-child(3) { width:13% }
  .time { justify-content:center; margin:0 }
  .time span { width:auto; text-align:center }
  .when { font-size:11px }
  .when span { min-width:0; padding:1px 2px }
}
@media(max-width:370px) {
  .surface { padding-inline:6px }
  thead th,tbody th,table { font-size:11px }
  .when span { padding:1px; font-size:10px }
}
</style>
