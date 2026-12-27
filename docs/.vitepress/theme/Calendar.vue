<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { ArrowUpRight, CalendarDays, Clock3, Gift, Zap } from '@lucide/vue'
import data from '../../../data/calendar.json'
import codes from '../../../data/codes.json'
import { groupOf } from '../../../lib/codes.mjs'
import { cnTime, endTime, nextCycle, remaining, status } from '../../../lib/calendar.mjs'

const now = ref(__PACKAGED_AT__)
const selected = ref('全部')
const tabs = ['全部','限时活动','卡池']
const labels = { event:'活动', character:'角色', weapon:'弧盘' }
const modules = { stamina:'清体力', trackless_realm:'轨外之境', anomaly_chess:'异象竞逐', volleyball:'排球联赛', bagel:'呗果日常', city_vitality:'清都市活力' }
const stamp = time => time.slice(5,16).replace('-','/').replace('T',' ')
const range = item => stamp(item.start_at) + ' – ' + stamp(item.end_at)
const view = item => {
  const state = status(item, now.value)
  const target = state === '即将开始' ? Date.parse(item.start_at) : endTime(item)
  const urgent = state === '进行中' && target-now.value <= 3*86400000
  return { ...item, state:urgent ? '即将结束' : state, urgent, left:remaining(target,now.value) }
}
const version = computed(() => view(data.version))
const filtered = computed(() => data.events.filter(item =>
  selected.value === '全部' || (selected.value === '限时活动') === (item.kind === 'event')
).map(view))
const active = computed(() => filtered.value.filter(e => e.state !== '已结束'))
const ended = computed(() => filtered.value.filter(e => e.state === '已结束'))
const cycles = computed(() => data.cycles.map(c => ({ ...c, ...nextCycle(c,now.value) })))
const currentCodes = computed(() => codes.filter(c => c.region === '国服' && groupOf(c,now.value) === 'current'))
let timer
onMounted(() => {
  const refresh = () => { now.value = Date.now() }
  refresh()
  timer = setInterval(refresh, 15000)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <main class="calendar-page">
    <header>
      <h1>活动日历</h1>
      <p>国服 · 北京时间　<span>更新于 {{ data.updated_at.slice(0,16).replace('T',' ') }}</span></p>
    </header>
    <section class="version surface">
      <div>
        <a :href="version.source" target="_blank" rel="noreferrer">
          <b>{{ version.number }}</b>{{ version.name }}<ArrowUpRight :size="17" aria-hidden="true"/>
        </a>
        <p>{{ range(version) }} · 开服以维护结束为准</p>
      </div>
      <div class="deadline"><Clock3 :size="17" aria-hidden="true"/>{{ version.state === '已结束' ? '本期已结束' : '版本剩余 ' + version.left }}</div>
    </section>
    <div class="calendar-body">
      <section class="events" aria-label="活动和卡池">
        <div class="filters" role="group" aria-label="类型筛选">
          <button v-for="tab in tabs" :key="tab" type="button" :aria-pressed="selected === tab" @click="selected=tab">{{ tab }}</button>
          <small>{{ active.length }} 项 · 按截止时间</small>
        </div>
        <ul class="surface">
          <li v-for="item in active" :key="item.kind + item.name">
            <div>
              <a :href="item.source" target="_blank" rel="noreferrer">
                <span class="type" :class="item.kind">{{ labels[item.kind] }}</span>
                {{ item.name }}{{ item.rerun ? ' · 返场' : '' }}
                <ArrowUpRight :size="14" aria-hidden="true"/>
              </a>
              <p>{{ range(item) }}</p>
              <span v-if="item.module" class="support"><Zap :size="13" aria-hidden="true"/>助手专项 · {{ modules[item.module] }}</span>
            </div>
            <div class="count" :class="{urgent:item.urgent}">
              <small>{{ item.state }}</small>
              <strong>{{ item.left }}</strong>
            </div>
          </li>
          <li v-if="!active.length">本期暂无未结束的项目。</li>
        </ul>
        <details v-if="ended.length">
          <summary>已结束 · {{ ended.length }} 项</summary>
          <a v-for="item in ended" :key="item.kind + item.name" :href="item.source" target="_blank" rel="noreferrer">{{ item.name }} · {{ stamp(item.end_at) }} 结束 ↗</a>
        </details>
      </section>
      <aside>
        <section class="surface">
          <h2><CalendarDays :size="19" aria-hidden="true"/>周期刷新</h2>
          <div v-for="c in cycles" :key="c.name" class="cycle">
            <a :href="c.source" target="_blank" rel="noreferrer">{{ c.name }}<ArrowUpRight :size="15" aria-hidden="true"/></a>
            <p v-if="c.season">第 {{ c.season }} 期 · {{ c.title || '特别路线（推算）' }}</p>
            <p v-else>每周一 05:00</p>
            <strong>{{ remaining(c.next,now) }}</strong>
            <p>{{ stamp(cnTime(c.next)) }} {{ c.season ? '预计换期' : '重置' }}</p>
            <span v-if="c.module" class="support"><Zap :size="13" aria-hidden="true"/>助手模块 · {{ modules[c.module] }}</span>
          </div>
        </section>
        <section class="surface codes">
          <h2><Gift :size="19" aria-hidden="true"/>国服兑换码</h2>
          <p v-if="!currentCodes.length">暂无已核实的有效兑换码。</p>
          <a v-for="code in currentCodes" :key="code.code" :href="withBase('/codes/#cn-'+code.code)">{{ code.code }}</a>
          <a :href="withBase('/codes/')">查看全部兑换码 →</a>
        </section>
        <p>点击名称查看来源。倒计时含公告截止的最后一分钟，实际以游戏内时间为准。</p>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.calendar-page{max-width:1088px;margin:auto;padding:44px 32px 72px;font-variant-numeric:tabular-nums}
header,.version,.filters,li,a,h2,.deadline,.support{display:flex;align-items:center}
header,.version,li{justify-content:space-between;gap:12px}
h1{font-weight:720;font-size:30px;line-height:1.4;letter-spacing:-.03em}
p,small,summary{font-size:13px;line-height:1.7;color:var(--vp-c-text-2)}
a{gap:6px;width:fit-content;font-weight:600;line-height:1.6;overflow-wrap:anywhere}
a:hover,summary:hover{color:var(--vp-c-brand-1);text-decoration:underline;text-underline-offset:3px}
a svg{color:var(--vp-c-text-3);flex-shrink:0}
.version{margin:20px 0 28px;background:var(--tint);padding:20px 24px}
.version a{font-size:20px;gap:10px}.version b{color:var(--vp-c-brand-1)}
.version p,li p{margin-top:4px}
.deadline,.count strong,.cycle strong{color:var(--vp-c-brand-1);font-weight:650;gap:8px;font-size:15px}
.calendar-body{display:grid;grid-template-columns:minmax(0,1fr) 285px;gap:28px}
.filters{gap:4px;margin-bottom:14px}
.filters button{padding:8px 15px;font-size:14px;line-height:1.5;border-radius:8px;font-weight:550;color:var(--vp-c-text-2)}
.filters button[aria-pressed=true]{background:var(--vp-c-brand-3);color:#fff}
.filters button:hover:not([aria-pressed=true]){background:var(--vp-c-bg-soft)}
.filters small{margin-left:auto}
ul{padding-inline:22px}li{padding:17px 0}li+li,.cycle+.cycle{border-top:1px solid var(--vp-c-divider)}
.type{flex-shrink:0;margin-right:4px;font-size:12px;font-weight:500;line-height:21px;padding-inline:7px;border-radius:5px;background:var(--vp-c-bg-soft);color:var(--vp-c-text-2)}
.character,.weapon{color:var(--vp-c-brand-1);background:var(--tint)}
.count{display:grid;text-align:right;flex-shrink:0}
.count strong{line-height:1.6}
.urgent strong,.urgent small{color:var(--vp-c-danger-1)}
.support{color:var(--vp-c-brand-1);font-size:12px;margin-top:5px;gap:4px}
aside{display:grid;align-content:start;gap:16px}
aside section{padding:20px}
h2{gap:8px;font-size:17px;font-weight:650}h2 svg{color:var(--vp-c-brand-1)}
.cycle{padding:16px 0}.cycle:last-child{padding-bottom:0}.cycle strong{display:block;margin-top:6px;font-size:17px}
.cycle a{font-size:15px;margin-bottom:2px}
.codes p,.codes a,details a{margin-top:10px}.codes a,details a{font-size:14px;color:var(--vp-c-brand-1)}
summary{margin-top:16px;cursor:pointer}
@media(max-width:800px){
  .calendar-page{padding:26px 20px 52px}.calendar-body{grid-template-columns:minmax(0,1fr);gap:18px}
  header,.version{align-items:flex-start;flex-direction:column;gap:5px}
  h1{font-size:26px}.version{margin:16px 0 20px;padding:16px;gap:8px}
  .version a{font-size:18px}.version p,header p,li p,small{font-size:12px}
  .deadline,.count strong{font-size:14px}.filters{gap:2px;margin-bottom:10px}.filters button{padding:7px 11px}
  ul{padding-inline:14px}li{gap:6px;padding:14px 0}li a{font-size:15px;gap:4px}
  .count strong{font-size:13px}.type{font-size:11px;padding-inline:5px}
}
@media(max-width:420px){
  .calendar-page{padding-inline:15px}.filters button{padding-inline:9px}
  .filters small{font-size:11px}li p{font-size:11px}.count strong{font-size:12px}
}
@media(max-width:355px){
  .filters small{display:none}.count{flex-shrink:1;min-width:80px}
  li a{flex-wrap:wrap}
}
</style>
