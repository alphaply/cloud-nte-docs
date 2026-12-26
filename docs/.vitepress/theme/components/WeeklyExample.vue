<script setup>
import { Calendar } from '@lucide/vue'
import AmbientHero from './AmbientHero.vue'

const check = ['云游戏检查', '领免费时长']
const mail = ['领取邮件', '收取附件']
const shop = ['一咖舍领钱', '店铺收益']
const courier = ['物流派遣', '收取并派出']
const furniture = ['异象家具收菜', '家具收益']
const gifts = ['羁遇赠礼', '优先送给指定角色']
const rewards = ['活跃度奖励', '领取今日奖励']
const days = [
  ['一', '08:30', '早间日常', [check, mail, shop, courier, ['清体力', '保留 60 体力']]],
  ['二', '08:30', '日常与赠礼', [check, mail, shop, courier, gifts]],
  ['三', '12:30', '午间收菜', [check, shop, furniture, ['即刻落槌收益', '收展览柜收益']]],
  ['四', '08:30', '日常与材料', [check, mail, shop, courier, ['清体力', '刷硬币记']]],
  ['五', '18:30', '晚间补给', [check, mail, ['自动领兑换码', '兑换可用礼包'], courier, rewards]],
  ['六', '08:00', '周末全清', [['周本', '审判官'], furniture, ['锄大地', '警车版'], gifts]],
  ['日', '20:00', '专项挂机', [['即刻落槌收益', '收展览柜收益'], ['即刻落槌竞价', '小吱 · 藏品优先'], rewards]]
]
</script>

<template>
  <div class="plan-stage">
    <AmbientHero/>
    <section class="schedule-example" aria-label="每周计划示例">
      <header>
        <Calendar :size="20" aria-hidden="true"/>
        <h2>每周计划</h2><span>示例排班</span>
      </header>
      <div class="week" role="radiogroup" aria-label="选择星期">
        <template v-for="([day, time, title, tasks], index) in days" :key="day">
          <input :id="'weekday-' + index" class="sr-note" type="radio" name="weekday" :aria-label="'周' + day"
                 :checked="index === 0" :aria-controls="'plan-' + index">
          <label :for="'weekday-' + index">{{ day }}</label>
          <div :id="'plan-' + index" class="day-plan">
            <div class="slot">
              <time :datetime="time">{{ time }}</time>
              <strong>{{ title }}</strong><span>周{{ day }}定时</span>
            </div>
            <ol>
              <li v-for="[task, detail] in tasks" :key="task">{{ task }}<small>{{ detail }}</small></li>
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
  --muted: #485875;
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
  --muted: #c7d5ed;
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
    --muted: var(--vp-c-text-2);
    --rule: var(--vp-c-divider);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: none;
  }
  .schedule-example::before { display: none }
}
header,.slot,li { display:flex; align-items:center; gap:10px }
header svg,.slot span:last-child,li::before { color: var(--action) }
header h2 { font-size:19px; font-weight:680 }
header span,.week label { border:1px solid var(--rule); border-radius:10px }
header span { margin-left:auto; padding:3px 10px; font-size:13px; color:var(--muted) }
.week { position:relative; display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); column-gap:7px; margin-top:20px }
.week label {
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
.slot span:last-child,small { margin-left:auto; font-size:13px }
ol { display:grid; grid-auto-rows:1fr; min-height:180px; padding:10px 0 0; counter-reset:task }
li { font-size:14px; min-height:34px; counter-increment:task }
li::before { content:counter(task,decimal-leading-zero); font:500 13px var(--vp-font-family-mono) }
small { color:var(--muted) }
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
  ol { min-height:168px; padding-top:8px }
}
@media(max-width:360px) {
  .schedule-example { padding-inline:14px }
  .slot,header { gap:6px }
  time { font-size:21px }
}
</style>
