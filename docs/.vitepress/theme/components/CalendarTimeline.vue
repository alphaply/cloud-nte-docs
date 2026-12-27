<script setup>
import { computed, ref } from 'vue'
import { ArrowUpRight, CalendarDays, Tickets, Zap } from '@lucide/vue'
import { cnTime, timelineBar, timePosition } from '../../../../lib/calendar.mjs'

const props = defineProps({ axis:Object, groups:Array, now:Number })
const today = computed(() => props.now >= props.axis.start && props.now < props.axis.end
  ? timePosition(props.now, props.axis) + '%' : null)
const date = computed(() => cnTime(props.now).slice(5,10).replace('-', '/'))
const stamp = value => value.slice(0,16).replace('T',' ')
const key = item => item.kind + '/' + item.name
function barStyle(item) {
  const { from, to, elapsed } = timelineBar(item, props.axis, props.now)
  return { '--from':from + '%', '--to':to + '%', '--elapsed':elapsed + '%' }
}

// Hover previews are temporary. Click, tap or Enter keeps one disclosure open.
const preview = ref(null)
const pinned = ref(null)
function toggle(event, item) {
  event.currentTarget.focus({ preventScroll:true })
  preview.value = null
  pinned.value = pinned.value === key(item) ? null : key(item)
}
function close(event) {
  if (event.type === 'focusout' && event.currentTarget.contains(event.relatedTarget)) return
  if (event.type === 'keydown') event.currentTarget.querySelector('summary').focus()
  preview.value = pinned.value = null
}
</script>

<template>
  <div class="gantt surface" :class="{'has-today':today}" :style="{'--today':today}">
    <div class="ruler">
      <h2>版本时间轴<small>点按查看详情</small></h2>
      <span v-if="today" class="mobile-today">今日 {{ date }}</span>
      <div class="ticks" aria-hidden="true">
        <span v-for="tick in axis.ticks" :key="tick.at" :style="{left:tick.at+'%'}">{{ tick.label }}</span>
      </div>
      <span class="time-label">倒计时</span>
    </div>
    <div class="plot">
      <div class="guides" aria-hidden="true">
        <i v-for="tick in axis.ticks" :key="tick.at" :style="{left:tick.at+'%'}"/>
        <template v-if="today">
          <span class="today-line"/>
          <span class="today-label">今日 {{ date }}</span>
        </template>
      </div>
      <section v-for="group in groups" :key="group.name">
        <h3>
          <component :is="group.name === '卡池' ? Tickets : CalendarDays" :size="17" aria-hidden="true"/>
          {{ group.name }}<small>{{ group.items.length }}</small>
        </h3>
        <details v-for="item in group.items" :key="key(item)"
                 :class="[item.kind, { urgent:item.urgent, ended:item.state === '已结束' }]"
                 :open="(pinned ?? preview) === key(item)"
                 @pointerenter="$event.pointerType === 'mouse' && (preview = key(item))"
                 @pointerleave="preview=null" @focusout="close" @keydown.esc="close">
          <summary :style="barStyle(item)" @click.prevent="toggle($event, item)">
            <span class="identity">
              <span class="type">{{ item.label }}</span>
              <span class="name">{{ item.name }}</span>
              <span v-if="item.rerun" class="rerun">返场</span>
              <span v-if="item.module" class="support">
                <Zap :size="13" aria-hidden="true"/>助手专项<span class="sr-note"> · {{ item.moduleName }}</span>
              </span>
            </span>
            <span class="track" aria-hidden="true"><span class="bar"><i/></span></span>
            <span class="time-left">{{ item.countdown }}</span>
          </summary>
          <div class="detail">
            <span><time :datetime="item.start_at">{{ stamp(item.start_at) }}</time> – <time :datetime="item.end_at">{{ stamp(item.end_at) }}</time></span>
            <a :href="item.source" target="_blank" rel="noreferrer">官方公告<ArrowUpRight :size="14" aria-hidden="true"/></a>
          </div>
        </details>
      </section>
      <p v-if="!groups.length">本期暂无此类项目。</p>
    </div>
  </div>
</template>

<style scoped>
.gantt {
  --title:208px;
  --tail:118px;
  --columns:var(--title) minmax(0,1fr) var(--tail);
  --marker:#c9432c;
  --blue:#5378df;
  --purple:#9270d8;
  --teal:#19a49e;
  padding:0 24px 10px;
  font-size:14px;
}
.dark .gantt {
  --marker:#ff997b;
  --blue:#81a1ff;
  --purple:#b295f8;
  --teal:#45c6bf;
}
.ruler,summary { display:grid; grid-template-columns:var(--columns); align-items:center }
.ruler {
  min-height:44px;
  border-bottom:1px solid var(--vp-c-divider);
  color:var(--vp-c-text-2);
  font-size:13px;
}
h2 { font-weight:600; font-size:14px }
h2 small { font-size:12px; color:var(--vp-c-text-3); margin-left:12px; font-weight:400 }
.time-label { text-align:center }
.mobile-today { display:none }
.ticks,.plot,details { position:relative }
.ticks span { position:absolute; top:50%; transform:translate(-50%,-50%); font-weight:550 }
.guides { position:absolute; inset:0 var(--tail) 0 var(--title); pointer-events:none }
.guides i { position:absolute; top:0; bottom:0; border-left:1px dashed var(--vp-c-divider) }
.guides i:first-child,.guides i:last-of-type { border-left-style:solid }
.today-line,.today-label { position:absolute; z-index:1 }
.today-line {
  left:var(--today);
  top:20px;
  bottom:0;
  width:2px;
  transform:translateX(-1px);
  background:var(--marker);
  box-shadow:0 0 0 1px var(--paper);
}
.today-label {
  left:clamp(34px,var(--today),100% - 34px);
  top:8px;
  transform:translateX(-50%);
  padding:0 8px;
  border-radius:6px;
  white-space:nowrap;
  font-weight:620;
  font-size:12px;
  color:white;
  background:var(--marker);
}
.dark .today-label { color:var(--vp-c-bg) }
h3,.identity,.support,.detail,.detail a { display:flex; align-items:center }
h3 { min-height:40px; font-weight:670; gap:7px; font-size:16px }
h3 svg,.support,.detail a { color:var(--vp-c-brand-1) }
h3 small,.rerun { color:var(--vp-c-text-3); font-size:12px; font-weight:500 }
section+section { margin-top:8px; padding-top:5px; border-top:1px solid var(--vp-c-divider) }
.character { --tone:var(--blue) }
.weapon { --tone:var(--purple) }
.event { --tone:var(--teal) }
summary {
  min-height:36px;
  padding-block:6px;
  border-radius:6px;
  list-style:none;
  cursor:pointer;
}
summary::-webkit-details-marker { display:none }
details[open] summary { background:var(--vp-c-bg-soft) }
.identity { flex-wrap:wrap; gap:4px 8px; padding-right:12px; line-height:1.5 }
.type {
  font-size:12px;
  font-weight:570;
  line-height:21px;
  padding-inline:6px;
  border-radius:5px;
  color:color-mix(in srgb,var(--tone) 45%,var(--vp-c-text-1));
  background:color-mix(in srgb,var(--tone) 14%,var(--paper));
}
.name { font-size:15px; font-weight:560; overflow-wrap:anywhere }
.support { gap:2px; font-size:12px; white-space:nowrap }
.track,.time-left { grid-area:1 / 2; position:relative }
.track { height:18px }
.bar {
  position:absolute;
  inset:0 calc(100% - var(--to)) 0 var(--from);
  background:var(--tone);
  border-radius:5px;
  overflow:hidden;
}
.bar i { display:block; width:var(--elapsed); height:100%; background:color-mix(in srgb,var(--tone) 25%,var(--paper)) }
.time-left {
  justify-self:start;
  left:calc(var(--to) + 10px);
  font-size:13px;
  font-weight:550;
  color:var(--vp-c-text-2);
  background:var(--paper);
  white-space:nowrap;
}
details[open] .time-left { background:var(--vp-c-bg-soft) }
.urgent .time-left { color:var(--vp-c-danger-1) }
.ended .name,.ended .time-left { color:var(--vp-c-text-3) }
.ended .time-left { z-index:2 }
.detail {
  position:absolute;
  z-index:3;
  left:var(--title);
  bottom:100%;
  flex-wrap:wrap;
  gap:4px 16px;
  font-size:13px;
  padding:9px 14px;
  background:var(--paper);
  border:1px solid var(--vp-c-divider);
  border-radius:9px;
  box-shadow:0 4px 18px var(--glow);
}
.detail a { gap:3px; font-weight:600 }
.detail a:hover { text-decoration:underline; text-underline-offset:3px }
@media(max-width:960px) {
  .gantt { --title:186px; --tail:112px; padding-inline:16px }
  .identity { gap:4px 6px; padding-right:6px }
  .name { font-size:14px }
  .type,.support { font-size:11px }
  .time-left,.ruler { font-size:12px }
}
@media(max-width:740px) {
  .gantt { padding:0 14px 6px }
  /* Keep dates beside the visible rows, below VitePress's mobile return bar. */
  .ruler {
    position:sticky;
    top:48px;
    z-index:4;
    grid-template-columns:1fr auto;
    padding:10px 0 6px;
    background:var(--paper);
  }
  summary { scroll-margin-top:120px }
  .ticks { grid-column:1/-1; height:26px; font-size:11px }
  .ticks span:first-child { transform:translateY(-50%) }
  .ticks span:last-child { transform:translate(-100%,-50%) }
  .guides,.time-label { display:none }
  .mobile-today { display:flex; align-items:center; gap:6px; font-weight:600; color:var(--marker) }
  .mobile-today::before { content:""; width:7px; height:7px; border-radius:50%; background:currentColor }
  h3 { min-height:36px; font-size:15px }
  section+section { margin-top:4px }
  summary { grid-template-columns:minmax(0,1fr) auto; row-gap:7px; padding:7px 0 12px }
  .time-left { left:auto; justify-self:end }
  .track { grid-area:2 / 1 / 3 / -1; height:10px; background:var(--vp-c-bg-soft); border-radius:3px }
  .bar { border-radius:3px }
  .has-today .track::after {
    content:"";
    position:absolute;
    pointer-events:none;
    top:-3px;
    bottom:-3px;
    left:var(--today);
    width:2px;
    transform:translateX(-1px);
    background:var(--marker);
    box-shadow:0 0 0 1px var(--paper);
  }
  .detail { position:static; padding:8px 0; border:none; box-shadow:none; font-size:12px }
}
@media(max-width:370px) {
  .ticks span:nth-child(even):not(:last-child) { display:none }
}
</style>
