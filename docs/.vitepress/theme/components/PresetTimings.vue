<script setup>
import { withBase } from 'vitepress'
import { frequency, plans, timings } from '../../../../lib/preset-planner.mjs'

const longest = Math.max(...Object.values(timings).flatMap(t => [t.pc,t.nas]))
const columns = { pc:'家用 PC', nas:'NAS' }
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
              {{ plan.id==='pass'?'畅玩卡':'零氪' }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in rows" :key="t.kind">
            <th scope="row">{{ t.name }}<template v-if="t.kind==='stamina'">（240）</template><template v-if="t.kind==='bagel'">（可选）</template></th>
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
    <p>每个时段含一次进场。周一另开排球时段已计二次登录。呗果日常会公开发帖，与 100 活跃无关，两套方案默认都不跑。</p>
    <p>周日 1-1 按 1 倍、每局 18 点估算。五连胜余 140 点跑 8 局。四胜一负余 152 点约需 PC 5.6 / NAS 6.4 分钟。双倍活动周或已耗尽时，读到 0 直接跳过，约需 PC 1.2 / NAS 1.4 分钟。</p>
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
thead th:first-child { width:21% }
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
.when span { display:inline-block; text-wrap:balance; min-width:55px; padding:1px 7px; border-radius:5px; color:var(--ink); font-weight:570; background:color-mix(in srgb,var(--tone) 11%,var(--paper)) }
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
  thead th:first-child { width:32%; text-align:left }
  thead th:nth-child(2),thead th:nth-child(3) { width:13% }
  .time { justify-content:center; margin:0 }
  .time span { width:auto; text-align:center }
  .when { font-size:11px }
  .when span { min-width:0; padding:1px 2px }
}
@media(max-width:370px) {
  .surface { padding-inline:6px }
  thead th,tbody th,table { font-size:11px }
  .when span { padding:1px; line-height:1.5 }
}
</style>
