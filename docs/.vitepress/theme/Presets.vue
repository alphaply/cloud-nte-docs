<script setup>
import { withBase } from 'vitepress'
import { ArrowRight, ChevronDown, CloudCheck, Coffee, Download, LogIn, Store, Ticket, Timer, Zap } from '@lucide/vue'
import PresetBudget from './components/PresetBudget.vue'
import PresetTimings from './components/PresetTimings.vue'
import { city, minutes, moduleLabel, plans, weekdayLabel, weekMinutes } from '../../../lib/preset-planner.mjs'

const steps = [
  [LogIn, '登录游戏', 20],
  [Coffee, '一咖舍收取 1 次方斯', 30],
  [Zap, '累计消耗 180 点体力', 60]
]
const aliases = { 'free-pc-daily':'free-nas-daily', 'free-pc-sunday':'free-nas-sunday' }
</script>

<template>
  <main class="presets">
    <header>
      <h1>日常方案与时长规划</h1>
      <a :href="withBase('/guide/week.html#presets')">在助手里排班 <ArrowRight :size="16" aria-hidden="true"/></a>
    </header>

    <PresetBudget/>

    <section class="activity surface" aria-labelledby="activity">
      <h2 id="activity">三项拿满 100 活跃</h2>
      <ol>
        <li v-for="[icon,name,score] in steps" :key="name">
          <component :is="icon" :size="17" aria-hidden="true"/>
          {{ name }} <b>+{{ score }}</b>
        </li>
      </ol>
      <strong>合计 110</strong>
      <p>普通本每次 40 点，双倍 80 点。预算设 180 只能用掉 160，少了 +60 可能停在 90，漏领 100 档环石。两套方案都设 <b>240</b>。</p>
    </section>

    <section aria-labelledby="plans">
      <h2 id="plans">两套整周方案</h2>
      <p>周一优先打 3 次周本。周日物流派遣后跑一咖舍 1-1，清剩余都市活力，余额为 0 自动跳过。</p>
      <div class="plans">
        <article v-for="plan in plans" :id="'plan-'+plan.id" :key="plan.id" :class="plan.id" class="surface">
          <h3 :id="plan.id==='free'?'plan-pc':undefined">
            <component :is="plan.id==='free'?Timer:Ticket" :size="19" aria-hidden="true"/>{{ plan.name }}
          </h3>
          <p :id="plan.id==='free'?'plan-nas':undefined">{{ plan.summary }}</p>
          <div class="columns">
            <span>时段（分钟）</span><span>PC</span><span>NAS</span>
          </div>
          <details v-for="slot in plan.slots" :id="slot.id" :key="slot.id">
            <summary :id="aliases[slot.id]">
              <span>{{ weekdayLabel(slot.weekdays) }}<template v-if="slot.id==='volleyball-weekly'"> · 排球</template><template v-else-if="slot.id==='pass-monday'"> · 日常</template></span>
              <b><span class="sr-note">PC </span>{{ minutes(slot,'pc').toFixed(1) }}</b>
              <b><span class="sr-note">NAS </span>{{ minutes(slot,'nas').toFixed(1) }}</b>
              <ChevronDown :size="15" aria-hidden="true"/>
            </summary>
            <p class="sequence">{{ slot.modules.map(moduleLabel).join(' → ') }}</p>
          </details>
          <div class="columns total">
            <span>全周合计</span>
            <span>{{ weekMinutes(plan,'pc').toFixed(1) }}</span>
            <span>{{ weekMinutes(plan,'nas').toFixed(1) }}</span>
          </div>
        </article>
      </div>
      <p>换方案前用「方案存档」保存当前排班。在「套用推荐预设」选「替换当前账号整周草稿」，核对后点「保存周计划」。</p>
    </section>

    <PresetTimings/>

    <div class="guides">
      <section class="surface" aria-labelledby="cloud">
        <h2 id="cloud"><CloudCheck :size="20" aria-hidden="true"/>自动领时长和畅玩卡</h2>
        <ol>
          <li>在「账号设置 → 常用模块默认 → 云游戏检查」勾选「领取每日免费时长」。官网领取不耗云时长。</li>
          <li>勾选「云游戏自动兑换畅玩卡 / 礼包」只领赠品，<b>不会扣款或续费</b>。也可选「领取临期礼包」，设好提前几天领。</li>
          <li>98 元畅玩卡有效期 28 天，到期后可从存档切回零氪方案。</li>
        </ol>
        <a :href="withBase('/guide/login.html#cloud')">查看账号设置 <ArrowRight :size="15" aria-hidden="true"/></a>
      </section>
      <section class="surface" aria-labelledby="special">
        <h2 id="special">按需单独安排</h2>
        <div :id="city.id" class="special">
          <Store :size="18" aria-hidden="true"/>
          <div>
            <h3>{{ city.name }}</h3>
            <p>想提前清都市活力，可在「店长特供」选 1-1，开启「自动配置挂机队并营业」，设好轮数和时长上限。周日兜底会先查余额。</p>
          </div>
        </div>
        <p id="auction-collection">只收展柜选「即刻落槌收益」。想竞价再单独加模块。</p>
        <a :href="withBase('/guide/modules.html#auction')">查看收益和竞价的区别 <ArrowRight :size="15" aria-hidden="true"/></a>
      </section>
    </div>
    <footer>
      <p>旧版显示的日程片段与整周方案不同，可对照上表<a :href="withBase('/guide/week.html#custom')">手动调整</a>。</p>
      <a :href="withBase('/downloads/presets.json')" download><Download :size="15" aria-hidden="true"/>下载兼容预设 JSON（9 条片段）</a>
    </footer>
  </main>
</template>

<style scoped>
.presets {
  --blue:#5378df; --teal:#19a49e; --purple:#9270d8;
  --pc-ink:#385cc5; --nas-ink:#087d78; --pass-ink:#7550bb;
  width:min(1140px,100% - 80px);
  margin:auto;
  padding:24px 0 48px;
  line-height:1.6;
  font-variant-numeric:tabular-nums;
  font-synthesis:weight;
}
.dark .presets {
  --blue:#81a1ff; --teal:#45c6bf; --purple:#b295f8;
  --pc-ink:#95afff; --nas-ink:#66d8cf; --pass-ink:#c6afff;
}
.presets :deep(.free),.presets :deep(.pc) { --tone:var(--blue); --ink:var(--pc-ink) }
.presets :deep(.nas) { --tone:var(--teal); --ink:var(--nas-ink) }
.presets :deep(.pass) { --tone:var(--purple); --ink:var(--pass-ink) }
header,.activity,.activity ol,.activity li,h2,h3,footer { display:flex; align-items:center }
header,footer { justify-content:space-between; gap:10px; flex-wrap:wrap }
header { margin-bottom:16px }
h1 { font-size:30px; line-height:1.4; font-weight:720; letter-spacing:-.03em }
h2 { font-size:19px; font-weight:670; gap:8px }
h3 { font-size:17px; font-weight:660; gap:8px }
p,li { font-size:14px; line-height:1.75; color:var(--vp-c-text-2) }
a { display:inline-flex; align-items:center; gap:6px; font-size:14px; color:var(--vp-c-brand-1); font-weight:580 }
a:hover { text-decoration:underline; text-underline-offset:3px }
.presets :deep([id]) { scroll-margin-top:calc(var(--vp-nav-height) + 16px) }
.activity { padding:16px 22px; margin-top:16px; gap:10px 28px; flex-wrap:wrap; justify-content:space-between }
.activity h2 { font-size:17px }
.activity ol { flex:1; justify-content:space-evenly; gap:12px }
.activity li { gap:7px; font-weight:550; color:var(--vp-c-text-1) }
.activity svg,.activity b { color:var(--vp-c-brand-1) }
.activity strong { color:var(--nas-ink); font-size:18px; font-weight:670 }
.activity p { border-top:1px solid var(--vp-c-divider); padding-top:10px; width:100% }
#plans { margin:24px 0 6px }
.plans,.guides { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px }
.plans { margin:12px 0; align-items:start }
article { padding:18px 20px 6px; background:linear-gradient(160deg,color-mix(in srgb,var(--tone) 9%,var(--paper)),var(--paper) 57%) }
article h3,summary b { color:var(--ink) }
article>p { margin:8px 0 10px; min-height:3.5em }
details { border-top:1px solid var(--vp-c-divider) }
article:target,details:target,details:has(:target),.special:target,#auction-collection:target { outline:2px solid var(--vp-c-brand-1); outline-offset:3px; border-radius:6px }
.columns,summary { display:grid; grid-template-columns:1fr 18% 18% 15px; gap:8px; align-items:center }
.columns { padding-block:4px; font-size:13px; color:var(--vp-c-text-2) }
.total { color:var(--ink); font-size:14px; font-weight:650; border-top:1px solid var(--vp-c-divider); padding-block:10px }
.columns span:not(:first-child),summary b { text-align:right }
summary { cursor:pointer; list-style:none; min-height:44px; font-size:14px; padding-block:6px; font-weight:560 }
summary::-webkit-details-marker { display:none }
summary:hover { color:var(--ink) }
summary b { font-weight:640 }
summary svg { color:var(--vp-c-text-3) }
details[open] summary svg { transform:rotate(180deg) }
.sequence { padding:0 0 13px; font-size:13px; text-wrap:pretty }
.guides { margin-top:26px }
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
#auction-collection { margin-top:13px }
.special svg { margin-top:3px; flex-shrink:0 }
footer { padding-top:20px }
footer p,footer a { font-size:13px }
@media(max-width:1000px) {
  .presets { width:calc(100% - 48px) }
  .activity ol { order:1; flex-basis:100%; justify-content:space-between }
  .activity p { order:2 }
}
@media(max-width:800px) {
  .presets { width:calc(100% - 32px); padding:20px 0 32px }
  header { gap:6px; margin-bottom:12px }
  h1 { font-size:clamp(21px,5.9vw,26px) }
  h2 { font-size:18px }
  header a { font-size:12px; gap:3px }
  .activity { gap:9px; margin-top:12px; padding:13px 16px }
  .activity ol { flex-direction:column; gap:4px; align-items:stretch }
  .activity li b { margin-left:auto }
  .activity h2,.activity strong { font-size:16px }
  #plans { margin:20px 0 10px }
  .plans,.guides { grid-template-columns:minmax(0,1fr); gap:12px }
  article { padding:15px 16px 5px }
  article h3 { font-size:16px }
  article>p { min-height:0 }
  p,li,summary { font-size:13px }
  .guides { margin-top:14px }
  .guides section { padding:16px }
  .guides h2 { font-size:16px }
  .guides a { font-size:13px }
}
</style>
