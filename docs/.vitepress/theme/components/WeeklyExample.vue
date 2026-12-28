<script setup>
import { Calendar } from '@lucide/vue'
import AmbientHero from './AmbientHero.vue'
import { free, moduleLabel } from '../../../../lib/preset-planner.mjs'

const days = [...'一二三四五六日'].map((day,index) => {
  const slot = free.slots.find(s => s.weekdays.includes(index + 1))
  return { day, tasks:slot.modules.map(moduleLabel) }
})
</script>

<template>
  <div class="plan-stage">
    <AmbientHero/>
    <section class="schedule-example" aria-label="每周计划示例">
      <header>
        <Calendar :size="20" aria-hidden="true"/>
        <h2>每周计划示例 · 零氪</h2>
      </header>
      <div class="week" role="radiogroup" aria-label="选择星期">
        <template v-for="({day, tasks}, index) in days" :key="day">
          <input :id="'weekday-' + index" class="sr-note" type="radio" name="weekday" :aria-label="'周' + day"
                 :checked="index === 0" :aria-controls="'plan-' + index">
          <label :for="'weekday-' + index">{{ day }}</label>
          <div :id="'plan-' + index" class="day-plan">
            <div class="slot">
              <time datetime="08:30">08:30</time>
              <strong>周{{ day }}日常</strong>
            </div>
            <ol>
              <li v-for="task in tasks" :key="task">{{ task }}</li>
            </ol>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<style scoped>
.plan-stage {
  position: relative;
  isolation: isolate;
  width: min(100%, 448px);
  justify-self: center;
}
.schedule-example {
  --from: 255 255 255;
  --to: 247 250 255;
  --rule: #526eaa33;
  position: relative;
  padding: 25px 28px 20px;
  border: 1px solid var(--rule);
  border-radius: 28px;
  color: #14233d;
  background: linear-gradient(145deg, rgb(var(--from)), rgb(var(--to)) 78%);
  box-shadow: inset 0 1px 0 #ffffff42, 0 22px 55px #22376d24;
}
.dark .schedule-example {
  --from: 45 64 108;
  --to: 23 36 69;
  --rule: #b1caf137;
  color: #f4f7ff;
  box-shadow: inset 0 1px 0 #ffffff30, 0 22px 55px #07102840;
}
@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  @media(min-width:960px) and (hover:hover) and (pointer:fine) {
    .schedule-example {
      background: linear-gradient(145deg, rgb(var(--from) / 94%), rgb(var(--to) / 88%) 78%);
      -webkit-backdrop-filter: blur(12px) saturate(125%);
      backdrop-filter: blur(12px) saturate(125%);
    }
  }
}
@supports (mask-composite: exclude) {
  .schedule-example::before {
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    padding: 1px;
    background: linear-gradient(130deg, #fff9, transparent 45%, #96dff45c);
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
    pointer-events: none;
  }
}
@media(prefers-reduced-transparency: reduce), (prefers-reduced-motion: reduce), (forced-colors: active), (scripting: none) {
  .schedule-example {
    background: var(--paper);
    color: var(--vp-c-text-1);
    --rule: var(--vp-c-divider);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: none;
  }
  .schedule-example::before { display: none }
}
header,.slot,li { display:flex; align-items:center; gap:10px }
header svg,li::before { color: var(--action) }
header h2 { font-size:19px; font-weight:680 }
.week { position:relative; display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); column-gap:7px; margin-top:20px }
.week label {
  border:1px solid var(--rule); border-radius:10px;
  display:grid; place-items:center; grid-row:1; min-height:42px; font-size:15px;
  cursor:pointer; user-select:none; transition:background .15s, color .15s, border-color .15s;
}
.week input:checked + label { border-color:transparent; background:var(--action); color:var(--on-action); font-weight:700 }
.week input:focus-visible + label { outline:2px solid var(--action); outline-offset:2px }
@media(hover:hover) and (pointer:fine) {
  .week label:hover { border-color:var(--action); color:var(--action); background:var(--tint) }
}
@media(forced-colors:active) {
  .week input:checked + label { border:2px solid Highlight; text-decoration:underline }
}
/* Native radio controls keep the whole week usable before hydration and without JavaScript. */
.day-plan { display:none; grid-column:1/-1; grid-row:2; margin-top:20px }
input:checked + label + .day-plan { display:block; animation:show-plan .18s ease-out }
@keyframes show-plan { from { opacity:.5; transform:translateY(3px) } }
.slot { padding:16px 0; border-block:1px solid var(--rule); gap:14px }
time { font-size:29px; letter-spacing:-.045em; line-height:1.1; font-weight:700 }
.slot strong { font-size:15px; font-weight:650 }
ol { display:grid; padding:10px 0 0; counter-reset:task }
li { font-size:14px; min-height:29px; counter-increment:task }
li::before { content:counter(task,decimal-leading-zero); font:500 13px var(--vp-font-family-mono) }
@media(max-width:959px) {
  .schedule-example { padding:18px 18px 15px; border-radius:20px }
  .week,.day-plan { margin-top:14px }
  .week { column-gap:5px }
  .week label { min-height:40px; border-radius:8px; font-size:14px }
  header h2 { font-size:16px }
  .slot { padding:12px 0; gap:10px }
  .slot strong,li { font-size:14px }
  time { font-size:24px }
  li { min-height:32px }
  ol { padding-top:8px }
}
@media(max-width:360px) {
  .schedule-example { padding-inline:14px }
  .slot,header { gap:6px }
  time { font-size:21px }
}
</style>
