<script setup>
import { withBase } from 'vitepress'
import {
  ArrowRight, ChevronDown, ChevronRight, CloudCheck, Coffee, Download, Gavel, Gift,
  LogIn, Monitor, Server, Store, Ticket, Volleyball, Zap
} from '@lucide/vue'
import PresetBudget from './components/PresetBudget.vue'
import PresetTimings from './components/PresetTimings.vue'
import { byId, minutes, plans, timings, weekdayLabel } from '../../../lib/preset-planner.mjs'

const steps = [
  [LogIn, '登录游戏'],
  [Zap, '清体力、击敌'],
  [Coffee, '一咖舍领钱'],
  [Gift, '收家具收益']
]
const cards = {
  pc: {
    icon:Monitor,
    text:'每天兑码、送礼。礼物从背包扣，先选好角色。'
  },
  nas: {
    icon:Server,
    text:'省去赠礼和物流，周日再兑码。照搬 PC 方案，平日就要 ' +
      minutes(byId['free-pc-daily'],'nas') + ' 分钟。'
  },
  pass: {
    icon:Ticket,
    text:'呗果会公开发帖。周一把排球分开跑，NAS 连跑可能超过 1 小时。'
  }
}
const specials = [
  [Gavel, byId['auction-collection'], '周三、周六收展柜。只收菜就删掉竞价。竞价可能亏钱，先查支出上限和出售授权。'],
  [Volleyball, byId['volleyball-weekly'], '周一单跑，选「周常联赛」，最多场数留空。零氪周日版已有排球，不用再排。'],
  [Store, byId['city-vitality-fast'], '周六在「店长特供」开启「自动配置挂机队并营业」，设好轮数和时长上限。']
]
const order = slot => slot.modules.map(({kind,params}) => {
  const name = timings[kind].name
  if (kind !== 'stamina' || params?.stamina_budget == null) return name
  const mode = params.auto_weekly_first ? '周本优先，' : params.prefer_game_cultivation ? '跟随培养，' : ''
  return `${name}（${mode}最多 ${params.stamina_budget} 点）`
}).join(' → ')
</script>

<template>
  <main class="presets">
    <header>
      <h1>日常方案与时长规划</h1>
      <a :href="withBase('/guide/week.html#presets')">在助手里排班 <ArrowRight :size="16" aria-hidden="true"/></a>
    </header>

    <PresetBudget/>

    <section class="activity surface" aria-labelledby="activity">
      <div class="goal">
        <h2 id="activity">不锄大地也能满活跃</h2>
        <p>差一点就送礼或派物流</p>
      </div>
      <ol>
        <li v-for="[icon,name] in steps" :key="name">
          <span><component :is="icon" :size="19" aria-hidden="true"/></span>
          <b>{{ name }}</b>
          <ChevronRight :size="16" aria-hidden="true"/>
        </li>
      </ol>
      <div class="score"><strong>100</strong>活跃度</div>
    </section>

    <section aria-labelledby="plans">
      <h2 id="plans">一周怎么排</h2>
      <div class="plans">
        <article v-for="plan in plans" :key="plan.id" :class="plan.id" class="surface">
          <h3><component :is="cards[plan.id].icon" :size="19" aria-hidden="true"/>{{ plan.name }}</h3>
          <p>{{ cards[plan.id].text }}</p>
          <details v-for="(slot,i) in [plan.daily,plan.extra]" :id="slot.id" :key="slot.id">
            <summary>
              <span>{{ weekdayLabel(slot.weekdays) }}</span>
              <b v-if="plan.id==='pass'">PC {{ minutes(slot,'pc') }} · NAS {{ minutes(slot,'nas') }} 分</b>
              <b v-else>{{ minutes(slot,plan.id,i===1) }} 分钟</b>
              <ChevronDown :size="15" aria-hidden="true"/>
            </summary>
            <div class="sequence">
              <h4>{{ slot.name }}</h4>
              <p>{{ order(slot) }}</p>
            </div>
          </details>
        </article>
      </div>
    </section>

    <PresetTimings/>

    <div class="guides">
      <section class="surface" aria-labelledby="cloud">
        <h2 id="cloud"><CloudCheck :size="20" aria-hidden="true"/>自动领时长和畅玩卡</h2>
        <ol>
          <li>在「账号设置 → 常用模块默认 → 云游戏检查」勾选「领取每日免费时长」。把它排在最前，官网领取不耗云时长。</li>
          <li>勾选「云游戏自动兑换畅玩卡 / 礼包」只领赠品，<b>不会扣款或续费</b>。没开自动兑换，就选「领取临期礼包」，设好提前几天领。</li>
          <li>卡到期前查余额。攒下的时长不够用，就换回零氪方案。</li>
        </ol>
        <a :href="withBase('/guide/login.html#cloud')">查看账号设置 <ArrowRight :size="15" aria-hidden="true"/></a>
      </section>
      <section class="surface" aria-labelledby="special">
        <h2 id="special">单独跑的任务</h2>
        <div v-for="[icon,slot,tip] in specials" :id="slot.id" :key="slot.id" class="special">
          <component :is="icon" :size="18" aria-hidden="true"/>
          <div><h3>{{ slot.name }}</h3><p>{{ tip }}</p></div>
        </div>
        <a :href="withBase('/guide/modules.html#auction')">竞价怎么设 <ArrowRight :size="15" aria-hidden="true"/></a>
      </section>
    </div>
    <footer>
      <p>本站的四键清单不同步预设，可以照着方案<a :href="withBase('/guide/week.html#custom')">手动排班</a>。</p>
      <a :href="withBase('/downloads/presets.json')" download><Download :size="15" aria-hidden="true"/>下载预设 JSON</a>
    </footer>
  </main>
</template>

<style scoped>
.presets {
  --blue:#5378df; --teal:#19a49e; --purple:#9270d8; --red:#bd412f;
  --pc-ink:#385cc5; --nas-ink:#087d78; --pass-ink:#7550bb;
  width:min(1140px,100% - 80px);
  margin:auto;
  padding:24px 0 48px;
  line-height:1.6;
  font-variant-numeric:tabular-nums;
  font-synthesis:weight;
}
.dark .presets {
  --blue:#81a1ff; --teal:#45c6bf; --purple:#b295f8; --red:#ff997b;
  --pc-ink:#95afff; --nas-ink:#66d8cf; --pass-ink:#c6afff;
}
.presets :deep(.pc) { --tone:var(--blue); --ink:var(--pc-ink) }
.presets :deep(.nas) { --tone:var(--teal); --ink:var(--nas-ink) }
.presets :deep(.pass) { --tone:var(--purple); --ink:var(--pass-ink) }
header,.activity,.activity ol,.activity li,.activity li span,summary,h2,h3,footer { display:flex; align-items:center }
header,footer { justify-content:space-between; gap:10px; flex-wrap:wrap }
header { margin-bottom:16px }
h1 { font-size:30px; line-height:1.4; font-weight:720; letter-spacing:-.03em }
h2 { font-size:19px; font-weight:670; gap:8px }
h3 { font-size:17px; font-weight:660; gap:8px }
p,li { font-size:14px; line-height:1.75; color:var(--vp-c-text-2) }
a { display:inline-flex; align-items:center; gap:6px; font-size:14px; color:var(--vp-c-brand-1); font-weight:580 }
a:hover { text-decoration:underline; text-underline-offset:3px }
.activity { padding:19px 24px; margin:16px 0 0; gap:24px }
.goal { padding-right:24px; border-right:1px solid var(--vp-c-divider) }
.goal p { margin-top:3px }
.activity h2 { font-size:17px }
.activity ol { flex:1; gap:18px }
.activity li { flex:1 0 auto; gap:9px }
.activity li span { width:36px; height:36px; justify-content:center; background:var(--tint); color:var(--vp-c-brand-1); border-radius:12px }
.activity li>svg { margin-left:auto; color:var(--vp-c-text-3) }
.activity b { font-size:15px; font-weight:620; color:var(--vp-c-text-1) }
.activity p { font-size:13px }
.score {
  display:grid;
  align-content:center;
  width:68px;
  height:68px;
  text-align:center;
  line-height:1.25;
  color:var(--nas-ink);
  font-size:12px;
  font-weight:560;
  border-radius:50%;
  border:4px solid var(--teal);
  background:color-mix(in srgb,var(--teal) 9%,var(--paper));
}
.score strong { font-size:24px; letter-spacing:-.04em; font-weight:710 }
#plans { margin:26px 0 12px }
.plans,.guides { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; align-items:start }
article { padding:18px 20px 6px; background:linear-gradient(160deg,color-mix(in srgb,var(--tone) 9%,var(--paper)),var(--paper) 57%) }
article h3,summary b { color:var(--ink) }
article>p { margin:10px 0 14px; min-height:3.5em; text-wrap:balance }
details { border-top:1px solid var(--vp-c-divider) }
details:target,.special:target { outline:2px solid var(--vp-c-brand-1); outline-offset:3px; border-radius:6px }
summary { cursor:pointer; gap:5px; list-style:none; min-height:45px; font-size:13px; line-height:1.6; padding-block:6px; font-weight:560 }
summary::-webkit-details-marker { display:none }
summary:hover { color:var(--ink) }
summary span { text-wrap:balance }
summary b { margin-left:auto; font-weight:640; white-space:nowrap }
summary svg { color:var(--vp-c-text-3); flex-shrink:0 }
details[open] summary svg { transform:rotate(180deg) }
.sequence { padding:0 0 13px; font-size:13px }
.sequence p { margin-top:6px; font-size:13px }
.sequence h4 { font-weight:640 }
.guides { grid-template-columns:repeat(2,minmax(0,1fr)); align-items:stretch; margin-top:26px }
.guides section { display:flex; flex-direction:column; padding:20px 24px }
.guides h2 { font-size:18px }
.guides h2 svg,.special svg { color:var(--vp-c-brand-1) }
.guides ol { margin:12px 0 0; padding-left:1.4em; list-style:decimal }
.guides li+li { margin-top:10px }
.guides li::marker { color:var(--vp-c-brand-1); font-weight:630 }
.guides b { color:var(--vp-c-text-1) }
.guides a { align-self:flex-start; margin-top:auto; padding-top:16px }
.special { display:flex; gap:10px; margin-top:13px }
.special h3 { font-size:15px }
.special p { margin-top:3px }
.special svg { margin-top:3px; flex-shrink:0 }
footer { padding-top:20px }
footer p,footer a { font-size:13px }
@media(max-width:1120px) {
  .activity { gap:14px; padding:16px }
  .goal { padding-right:12px }
  .activity ol { gap:8px }
  .activity li { gap:6px }
  .activity li span { width:30px; height:30px; border-radius:9px }
  .activity li>svg { width:12px }
  .activity b { font-size:14px }
  article { padding:16px 14px 5px }
  .plans { gap:12px }
  summary { font-size:12px }
}
@media(max-width:960px) {
  .presets { width:calc(100% - 48px) }
  .activity { flex-wrap:wrap }
  .goal { display:flex; align-items:center; width:100%; gap:10px; border:none }
  .activity ol { gap:12px }
  .activity p { font-size:12px }
  .score { width:60px; height:60px }
  .score strong { font-size:21px }
  .plans { grid-template-columns:1fr }
  article { padding:15px 18px 6px }
  article>p { min-height:0; margin:6px 0 10px }
  summary { font-size:14px }
}
@media(max-width:740px) {
  .presets { width:calc(100% - 32px); padding:20px 0 32px }
  header { gap:6px; margin-bottom:12px }
  h1 { font-size:clamp(21px,5.9vw,26px) }
  h2 { font-size:18px }
  header a { font-size:12px; gap:3px }
  .activity { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:12px; margin-top:12px; padding:13px 16px 16px }
  .goal { display:block; padding:0 }
  .goal p { margin:0 }
  .activity ol { grid-area:2 / 1 / 3 / -1; display:grid; grid-template-columns:1fr 1fr; gap:12px 8px }
  .activity li>svg { display:none }
  .activity li { gap:8px }
  .score { grid-area:1/2; width:56px; height:56px; border-width:3px; font-size:11px }
  .score strong { font-size:19px }
  #plans { margin:20px 0 10px }
  .plans,.guides { gap:12px }
  article { padding-inline:16px }
  article h3 { font-size:16px }
  article>p,.guides p,.guides li,summary { font-size:13px }
  .guides { margin-top:14px; grid-template-columns:minmax(0,1fr) }
  .guides section { padding:16px }
  .guides h2 { font-size:16px }
  .guides a { font-size:13px }
}
@media(max-width:370px) {
  .activity li { gap:5px }
  .activity li span { width:25px; height:28px }
  .activity li b { font-size:13px }
  summary { font-size:12px }
}
</style>
