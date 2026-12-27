<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { ArrowRight, ArrowUpRight, CalendarDays, ChartNoAxesGantt, Clock3, Gift, List, Zap } from '@lucide/vue'
import AmbientHero from './components/AmbientHero.vue'
import CalendarTimeline from './components/CalendarTimeline.vue'
import data from '../../../data/calendar.json'
import codes from '../../../data/codes.json'
import { groupOf } from '../../../lib/codes.mjs'
import { cnTime, endTime, eventGroups, nextCycle, remaining, status, timelineAxis } from '../../../lib/calendar.mjs'

const now = ref(__PACKAGED_AT__)
const selected = ref('全部')
const chart = ref(true)
const tabs = ['全部','限时活动','卡池']
const labels = { event:'活动', character:'角色', weapon:'弧盘' }
const modules = { stamina:'清体力', trackless_realm:'轨外之境', anomaly_chess:'异象竞逐', volleyball:'排球联赛', bagel:'呗果日常', city_vitality:'清都市活力' }
const stamp = time => time.slice(5,16).replace('-','/').replace('T',' ')
const range = item => stamp(item.start_at) + ' – ' + stamp(item.end_at)
const axis = timelineAxis(data.version, data.events)

function view(item) {
  const state = status(item, now.value)
  const upcoming = state === '即将开始'
  const target = upcoming ? Date.parse(item.start_at) : endTime(item)
  const urgent = state === '进行中' && target - now.value <= 3 * 86400000
  const short = remaining(target, now.value, true)
  return {
    ...item, label:labels[item.kind], moduleName:modules[item.module], urgent,
    state:urgent ? '即将结束' : state, left:remaining(target,now.value),
    countdown:upcoming ? short + '后开始' : state === '已结束' ? state : '剩 ' + short
  }
}
const version = computed(() => view(data.version))
const events = computed(() => data.events.map(view))
const groups = computed(() => eventGroups(events.value, selected.value))
const filtered = computed(() => selected.value === '全部' ? events.value : groups.value.flatMap(group => group.items))
const active = computed(() => filtered.value.filter(e => e.state !== '已结束'))
const ended = computed(() => filtered.value.filter(e => e.state === '已结束'))
const cycles = computed(() => data.cycles.map(c => ({ ...c, ...nextCycle(c,now.value) })))
const currentCodes = computed(() => codes.filter(c => c.region === '国服' && groupOf(c,now.value) === 'current'))

let timer
function refresh() {
  now.value = Date.now()
  clearTimeout(timer)
  timer = setTimeout(refresh, 60_000 - now.value % 60_000)
}
onMounted(() => {
  refresh()
  document.addEventListener('visibilitychange', refresh)
})
onUnmounted(() => {
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', refresh)
})
</script>

<template>
  <main class="calendar-page">
    <header>
      <h1>活动日历</h1>
      <p>国服 · 北京时间</p>
      <time class="updated" :datetime="data.updated_at">{{ stamp(data.updated_at) }} 更新</time>
    </header>
    <section class="version surface" aria-label="当前版本">
      <div class="skyline" aria-hidden="true"><AmbientHero/></div>
      <div>
        <a :href="version.source" target="_blank" rel="noreferrer">
          <b>{{ version.number }}</b>{{ version.name }}<ArrowUpRight :size="17" aria-hidden="true"/>
        </a>
        <p>{{ range(version) }}</p>
      </div>
      <div class="deadline" :class="{urgent:version.urgent}">
        <Clock3 :size="17" aria-hidden="true"/>
        <template v-if="version.state === '已结束'">本期已结束</template>
        <template v-else>
          {{ version.state === '即将开始' ? '距开服约' : '版本剩余' }} <strong>{{ version.left }}</strong>
        </template>
      </div>
    </section>

    <section aria-label="活动和卡池">
      <div class="tools">
        <div class="filters" role="group" aria-label="类型筛选">
          <button v-for="tab in tabs" :key="tab" type="button" :aria-pressed="selected === tab" @click="selected=tab">{{ tab }}</button>
        </div>
        <div class="views" role="group" aria-label="切换视图">
          <button type="button" :aria-pressed="chart" @click="chart=true"><ChartNoAxesGantt :size="17" aria-hidden="true"/>甘特图</button>
          <button type="button" :aria-pressed="!chart" @click="chart=false"><List :size="17" aria-hidden="true"/>列表</button>
        </div>
      </div>
      <CalendarTimeline v-if="chart" :key="selected" :axis="axis" :groups="groups" :now="now"/>
      <template v-else>
        <ul class="surface">
          <li v-for="item in active" :key="item.kind + item.name">
            <div>
              <a :href="item.source" target="_blank" rel="noreferrer">
                <span class="type">{{ item.label }}</span>
                {{ item.name }}{{ item.rerun ? ' · 返场' : '' }}
                <ArrowUpRight :size="14" aria-hidden="true"/>
              </a>
              <p>{{ range(item) }}</p>
              <span v-if="item.module" class="support"><Zap :size="13" aria-hidden="true"/>可自动跑<template v-if="item.moduleName !== item.name"> · {{ item.moduleName }}</template></span>
            </div>
            <div class="count" :class="{urgent:item.urgent}">
              <small>{{ item.state }}</small>
              <strong>{{ item.left }}</strong>
            </div>
          </li>
          <li v-if="!active.length">{{ ended.length ? '本期已全部结束' : '本期暂无安排' }}</li>
        </ul>
        <details v-if="ended.length">
          <summary>已结束 · {{ ended.length }} 项</summary>
          <a v-for="item in ended" :key="item.kind + item.name" :href="item.source" target="_blank" rel="noreferrer">{{ item.name }} · {{ range(item) }} ↗</a>
        </details>
      </template>
    </section>

    <aside>
      <section class="surface">
        <h2><CalendarDays :size="18" aria-hidden="true"/>周期刷新</h2>
        <div class="cycles">
          <div v-for="c in cycles" :key="c.name" class="cycle">
            <div class="cycle-title">
              <a :href="c.source" target="_blank" rel="noreferrer">
                {{ c.name }}<template v-if="c.season"> · 第 {{ c.season }} 期</template><ArrowUpRight :size="14" aria-hidden="true"/>
              </a>
              <p>{{ c.season ? c.title || '预计赛期' : '每周一 05:00' }}</p>
            </div>
            <strong>{{ remaining(c.next,now) }}</strong>
            <p>{{ stamp(cnTime(c.next)) }} {{ c.season ? '预计换期' : '重置' }}</p>
            <span v-if="c.module" class="support"><Zap :size="13" aria-hidden="true"/>可自动跑<template v-if="modules[c.module] !== c.name"> · {{ modules[c.module] }}</template></span>
          </div>
        </div>
      </section>
      <section class="surface codes">
        <h2><Gift :size="18" aria-hidden="true"/>国服兑换码</h2>
        <p v-if="!currentCodes.length">暂无已核实的兑换码</p>
        <a v-for="code in currentCodes" :key="code.code" :href="withBase('/codes/#cn-'+code.code)">{{ code.code }}</a>
        <a :href="withBase('/codes/')">查看全部兑换码 <ArrowRight :size="15" aria-hidden="true"/></a>
      </section>
    </aside>
  </main>
</template>

<style scoped>
.calendar-page {
  width:min(1140px,100% - 80px);
  margin:auto;
  padding:24px 0 48px;
  font-variant-numeric:tabular-nums;
  font-synthesis:weight;
}
header,.version,.tools,.filters,.views,button,li,a,h2,.deadline,.support { display:flex; align-items:center }
.version,.tools,li { justify-content:space-between; gap:12px }
h1 { font-weight:720; font-size:30px; line-height:1.4; letter-spacing:-.03em }
p,small,summary { font-size:13px; line-height:1.7; color:var(--vp-c-text-2) }
header p { margin-left:16px }
.updated { margin-left:auto; color:var(--vp-c-text-3); font-size:13px }
a { gap:6px; width:fit-content; font-weight:600; line-height:1.6; overflow-wrap:anywhere }
a:hover,summary:hover { color:var(--vp-c-brand-1); text-decoration:underline; text-underline-offset:3px }
a svg { color:var(--vp-c-text-3); flex-shrink:0 }
.version {
  position:relative;
  isolation:isolate;
  overflow:hidden;
  margin:14px 0 16px;
  background:var(--tint);
  padding:12px 24px;
}
.skyline { position:absolute; inset:0 25%; z-index:-1; pointer-events:none }
.skyline :deep(.ambient::before),.skyline :deep(.tracks) { display:none }
.skyline :deep(.city) { width:min(100%,410px); bottom:-58%; transform:translateX(-50%); color:var(--vp-c-brand-2); opacity:.14 }
.version a { font-size:20px; gap:9px }
.version b,.deadline,.support,.count strong,.cycle strong,h2 svg { color:var(--vp-c-brand-1) }
.version p,li p { margin-top:3px }
.deadline { font-size:14px; gap:8px; font-weight:550 }
.deadline strong { font-size:19px; font-weight:650 }
.tools { margin-bottom:12px }
.filters { gap:4px }
button { padding:8px 15px; font-size:14px; line-height:20px; border-radius:8px; font-weight:560; gap:6px; color:var(--vp-c-text-2) }
.filters button[aria-pressed=true] { background:var(--vp-c-brand-3); color:white }
.filters button:hover:not([aria-pressed=true]),.views { background:var(--vp-c-bg-soft) }
.views { padding:3px; gap:2px; border-radius:10px }
.views button { padding:6px 13px }
.views button[aria-pressed=true] { color:var(--vp-c-brand-1); background:var(--paper); box-shadow:0 1px 4px #00103614 }
.views button:hover { color:var(--vp-c-brand-1) }
ul { padding-inline:22px }
li { padding:16px 0 }
li+li { border-top:1px solid var(--vp-c-divider) }
.type { flex-shrink:0; font-size:12px; line-height:21px; padding-inline:7px; border-radius:5px; background:var(--tint); color:var(--vp-c-brand-1) }
.count { display:grid; text-align:right; flex-shrink:0 }
.count strong { line-height:1.6; font-size:15px }
.deadline.urgent,.urgent strong,.urgent small { color:var(--vp-c-danger-1) }
.support { font-size:12px; margin-top:5px; gap:4px }
summary { margin-top:16px; cursor:pointer }
aside { display:grid; grid-template-columns:2fr 1fr; gap:18px; margin-top:20px }
aside section { padding:20px 24px; min-width:0 }
h2 { gap:8px; font-size:17px; font-weight:650 }
.cycles { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); margin-top:14px }
.cycle+.cycle { border-left:1px solid var(--vp-c-divider); padding-left:24px }
.cycle strong { display:block; margin:6px 0 1px; font-weight:650 }
.cycle-title { display:flex; gap:0 10px; align-items:baseline; flex-wrap:wrap }
.cycle a { font-size:15px }
.codes p,.codes a,details a { margin-top:12px }
.codes a,details a { font-size:14px; color:var(--vp-c-brand-1) }
.codes a svg { color:inherit }
@media(max-width:960px) {
  .calendar-page { width:calc(100% - 48px); padding-top:22px }
  .version,aside section { padding:14px 18px }
  .skyline { inset-inline:28% 34% }
  .skyline :deep(.city) { bottom:-23% }
  .cycle-title { display:block }
  .cycle+.cycle { padding-left:16px }
}
@media(max-width:740px) {
  .calendar-page { width:calc(100% - 32px); padding:20px 0 36px }
  h1 { font-size:26px }
  header { flex-wrap:wrap; gap:0 10px }
  header p,.updated { font-size:12px }
  header p { margin:0 }
  .version { flex-direction:column; align-items:flex-start; margin:12px 0; gap:8px; padding:12px 16px }
  .skyline { inset-inline:40% 0 }
  .skyline :deep(.city) { bottom:-8% }
  .version a { font-size:18px }
  .version p,li p,small { font-size:12px }
  .deadline,.count strong { font-size:13px }
  .deadline strong { font-size:15px }
  .tools,.filters { gap:2px }
  .tools { margin-bottom:9px; flex-wrap:wrap }
  button,.views button { padding:7px 10px; font-size:13px; gap:4px }
  .views button { padding:5px 8px }
  aside { grid-template-columns:minmax(0,1fr); gap:12px; margin-top:12px }
  aside section { padding:16px }
  ul { padding-inline:14px }
  li { gap:6px; padding:14px 0 }
  li a { font-size:15px; gap:4px }
  .type { font-size:11px; padding-inline:5px }
}
@media(max-width:420px) {
  li p { font-size:11px }
  .count strong,.cycle p { font-size:12px }
  .cycle a,.cycle strong { font-size:14px }
  .cycle+.cycle { padding-left:12px }
}
@media(max-width:360px) {
  .views svg { display:none }
  .count { flex-shrink:1; min-width:80px }
  li a { flex-wrap:wrap }
  .cycles { grid-template-columns:1fr; gap:12px }
  .cycle+.cycle { border-left:0; padding:12px 0 0; border-top:1px solid var(--vp-c-divider) }
}
</style>
