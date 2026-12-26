<script setup>
import { ref } from 'vue'
import CharacterAvatar from './CharacterAvatar.vue'
defineProps({ rows:Array, total:Number })
const table = ref(false)
</script>

<template>
  <section class="timeline surface" aria-label="普通驻场时间轴模拟">
    <header><strong>驻场模拟 · {{ total }} 秒</strong><button type="button" :aria-pressed="table" @click="table=!table">{{ table ? '看时间轴' : '看表格' }}</button></header>
    <table v-if="table">
      <thead><tr><th>队员</th><th>起止（秒）</th><th>驻场</th></tr></thead>
      <tbody><tr v-for="p in rows" :key="p.id">
        <td><span class="member"><CharacterAvatar :profile="p"/>{{ p.character }}</span></td>
        <td>{{ p.start }} – {{ p.end }}</td><td>{{ p.field_seconds }} 秒</td>
      </tr></tbody>
    </table>
    <div v-else>
      <div class="row axis" aria-hidden="true"><span>队员</span><div><span>0 秒</span><span>{{ total/2 }}</span><span>{{ total }}</span></div><span>驻场</span></div>
      <div v-for="p in rows" :key="p.id" class="row" role="group" tabindex="0" :aria-label="`${p.character}，第 ${p.start} 到 ${p.end} 秒，共 ${p.field_seconds} 秒`">
        <span class="member"><CharacterAvatar :profile="p"/>{{ p.character }}</span>
        <div class="lane"><i :style="{marginLeft:100*p.start/total+'%',width:100*p.field_seconds/total+'%'}"/></div>
        <b>{{ p.field_seconds }} 秒</b>
        <span role="tooltip"><strong>{{ p.start }} – {{ p.end }} 秒</strong> · {{ p.character }}</span>
      </div>
    </div>
    <small>只计普通驻场，不叠加 Q 后窗口。技能未就绪、血量低或无法换人时，实际顺序和时长会变。</small>
  </section>
</template>

<style scoped>
.timeline{background:var(--paper);margin:24px 0;padding:17px;font-variant-numeric:tabular-nums}
header,.axis div{display:flex;justify-content:space-between;align-items:center}header{margin-bottom:12px;gap:8px;flex-wrap:wrap}header button{color:var(--vp-c-brand-1);font-size:13px;min-height:32px}
.member{--avatar-size:28px;display:flex;align-items:center;gap:8px;white-space:nowrap}
.row{position:relative;display:grid;grid-template-columns:8em 1fr 3.8em;align-items:center;gap:8px;font-size:14px;min-height:44px}
.row b,.axis>span:last-child{text-align:right;font-weight:500}.axis,small{color:var(--vp-c-text-2)}.axis{min-height:24px}
.lane{display:grid;align-items:center;height:100%;border-inline:1px solid var(--vp-c-divider);background:linear-gradient(90deg,transparent calc(50% - .5px),var(--vp-c-divider) 0 calc(50% + .5px), transparent 0)}
.lane i{display:block;height:14px;background:#257de0;border-radius:0 4px 4px 0;box-shadow:0 0 0 2px var(--paper)}
.dark .lane i{background:#338ced}
[role=tooltip]{display:none;position:absolute;bottom:90%;left:50%;transform:translateX(-50%);color:var(--vp-c-text-1);font-size:13px;border:1px solid var(--vp-c-divider);background:var(--paper);border-radius:8px;padding:5px 10px;white-space:nowrap;z-index:1;pointer-events:none}
@media(hover:hover) and (pointer:fine){.row:hover [role=tooltip]{display:block}}
.row:focus-visible [role=tooltip]{display:block}small{display:block;margin-top:12px;line-height:1.6}
.timeline table{font-size:14px;white-space:nowrap}.timeline td,.timeline th{padding:6px 10px}
@media(max-width:480px){
  .timeline{padding:12px}
  .row{font-size:12px;gap:4px;grid-template-columns:7.5em 1fr 3.4em}
  .member{--avatar-size:24px;gap:5px}
  .timeline table{font-size:12px}
  .timeline td,.timeline th{padding:5px}
}
@media(print),(forced-colors:active){.lane i{border:2px solid currentColor;background-image:repeating-linear-gradient(45deg,transparent 0 3px,currentColor 3px 4px)}}
</style>
