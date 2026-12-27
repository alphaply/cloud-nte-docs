<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { X } from '@lucide/vue'
import { compose, profiles, roleName } from '../../../../lib/roster.mjs'
import { comboText } from '../../../../lib/kits.mjs'
import CharacterList from '../CharacterList.vue'
import CharacterAvatar from './CharacterAvatar.vue'
import PackExport from './PackExport.vue'
import RingLoader from './RingLoader.vue'
import TeamTimeline from './TeamTimeline.vue'

const panel = ref(null)
const preview = ref(null)
const selected = ref([]), mainId = ref(''), pending = ref(false)
const team = computed(() => selected.value.map(id => profiles.find(p => p.id === id)))
const mains = computed(() => team.value.filter(p => p.role === 'main_dps'))
const result = computed(() => team.value.length ? compose(team.value, mainId.value) : null)
const title = computed(() => result.value?.main?.id ?? '')
function pick(id) {
  if (selected.value.includes(id)) selected.value = selected.value.filter(i => i !== id)
  else if (selected.value.length < 4) selected.value = [...selected.value,id]
}
function loadHash() {
  const row = profiles.find(p => '#' + p.id === location.hash)
  if (row) selected.value = [row.id]
  else {
    const ids = new URLSearchParams(location.search).get('team')?.split(',') ?? []
    if (ids.length && ids.length <= 4 && new Set(ids).size === ids.length && ids.every(id => profiles.some(p => p.id === id))) selected.value = ids
  }
}
onMounted(() => {
  loadHash()
  window.addEventListener('hashchange',loadHash)
})
onUnmounted(() => window.removeEventListener('hashchange',loadHash))
watch(selected, async ids => {
  if (!ids.includes(mainId.value)) mainId.value = ''
  if (ids.length === 4) {
    await nextTick()
    panel.value?.scrollIntoView({block:'start'})
    panel.value?.focus({preventScroll:true})
  }
})
watch([selected,mainId], (_,__,cleanup) => {
  pending.value = selected.value.length === 4
  if (!pending.value) return
  const timer = setTimeout(() => { pending.value = false }, 170)
  cleanup(() => clearTimeout(timer))
})
const purpose = { sustain:'先保全队', buffer:'铺增益', sub_dps:'接爆发', main_dps:'持续输出', support:'辅助', balanced:'补位' }
</script>

<template>
  <section ref="panel" class="team" tabindex="-1" aria-label="配队模拟器">
    <div class="team-head">
      <strong role="status">已选 {{ team.length }} / 4</strong>
      <button v-if="team.length && team.length < 4" type="button" @click="preview?.scrollIntoView({block:'start'})">查看 {{ team.length }} 人排轴</button>
      <button type="button" @click="mainId='';selected=['yiluoyi','yeermu','zero','mingyinlin']">试试盈蓄队</button>
      <button type="button" :disabled="!team.length" @click="selected=[]">清空</button>
    </div>
    <div class="slots">
      <template v-for="n in 4" :key="n">
        <button v-if="team[n-1]" type="button" :aria-label="'移除'+team[n-1].character" @click="pick(team[n-1].id)">
          <CharacterAvatar :profile="team[n-1]"/>
          <span>{{ team[n-1].character }}</span><X :size="15" aria-hidden="true"/>
        </button>
        <span v-else>＋ {{ n }} 号位</span>
      </template>
    </div>
    <p v-if="team.some(p => p.is_protagonist)" class="notice">零 = 你的主角。请在助手当前账号绑定游戏昵称，男女主角共用此档案。</p>
    <div v-show="team.length < 4"><CharacterList :selected="selected" @pick="pick"/></div>
    <template v-if="result">
      <p v-if="mains.length > 1" class="choice">
        <label>主输出 <select :value="title" @change="mainId=$event.target.value"><option v-for="p in mains" :key="p.id" :value="p.id">{{ p.character }}</option></select></label>
        其他主输出改用短轮换。点上方队员即可换人。
      </p>
      <p v-else-if="!mains.length" class="notice">没有主输出，按技能轮换。需要长时间驻场时，可换入一名主输出。</p>
      <small v-else>点上方队员移除，再选新角色。</small>
      <div ref="preview" class="preview" aria-live="polite" :aria-busy="pending">
        <RingLoader v-if="pending" label="正在排轴" skeleton/>
        <div v-else class="rotation">
          <h2>0+1 自动出招顺序</h2>
          <div class="sequence">
            <a v-for="(p,i) in result.timeline" :key="p.id" class="surface lift" :href="withBase('/'+p.guide_path)">
              <small>0{{ i+1 }} · {{ purpose[p.role] }}</small>
              <strong><CharacterAvatar :profile="p"/>{{ p.character }}</strong>
              <span class="skills">{{ comboText(p) }}</span>
            </a>
          </div>
          <h3>可触发的环合</h3>
          <div class="links">
            <span v-for="r in result.reactions" :key="r.name" class="reaction" :class="{advanced:r.elements.length===3}">
              <b>{{ r.elements.length === 3 ? '进阶' : '基础' }} · {{ r.name }}</b>
              <i v-for="e in r.elements" :key="e" :data-element="e">{{ e }}</i>
            </span>
            <small v-if="!result.reactions.length">属性未凑齐环合。试着搭配光、灵、相或暗、魂、咒。</small>
          </div>
          <TeamTimeline :rows="result.timeline" :total="result.total"/>
          <h3>为什么这样排？</h3>
          <p v-if="!team.some(p => p.role === 'sustain')" class="notice">没有生存位。续航不够时，考虑换入治疗或护盾角色。</p>
          <p class="explain" v-for="p in result.timeline" :key="p.id">
            <b>{{ p.character }} · {{ roleName[p.role] }}</b>　{{ p.demoted ? '改用副输出节奏，关键动作结束后再交接。' : p.summary }}
          </p>
        </div>
      </div>
      <PackExport :pack="result.pack"/>
    </template>
  </section>
</template>

<style scoped>
.team{margin:24px 0;line-height:1.6;scroll-margin-top:calc(var(--vp-nav-height) + 62px)}.team-head,.choice,.links,.reaction,.slots>*{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.preview{scroll-margin-top:calc(var(--vp-nav-height) + 62px)}
.team-head strong{margin-right:auto}.team-head button,.choice select{background:var(--tint);color:var(--vp-c-brand-1);padding:8px 14px;font-size:14px;border-radius:10px;appearance:auto;cursor:pointer}
.team-head button:disabled{opacity:.5}.slots,.sequence{display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr));margin:14px 0}
.slots>*{font-size:14px;border-radius:12px;min-height:51px;border:1px dashed var(--vp-c-divider);color:var(--vp-c-text-2);justify-content:center;gap:6px}
.slots button{--avatar-size:32px;flex-wrap:nowrap;min-width:0;padding:8px;border:1px solid var(--vp-c-brand-2);background:var(--tint);color:var(--vp-c-brand-1);font-weight:600}
.slots button svg{flex:none}
.team p,summary{font-size:14px}.choice,small,.explain{color:var(--vp-c-text-2)}.notice{background:var(--vp-c-bg-soft);padding:12px 15px;border-radius:12px}
.sequence a{display:grid;gap:4px;padding:14px 12px;color:var(--vp-c-text-1);text-decoration:none;font-size:14px}
.sequence .skills{font:600 13px/1.6 var(--vp-font-family-mono);color:var(--vp-c-brand-1)}
.sequence strong{--avatar-size:32px;display:flex;align-items:center;gap:9px;font-size:16px;margin-block:4px}
.links{margin:16px 0}.reaction{background:var(--vp-c-bg-soft);padding:8px 12px;gap:12px;font-size:13px;border-radius:12px}.advanced{background:var(--tint)}
.reaction i{font-style:normal;border:2px solid var(--element);border-radius:50%;width:26px;line-height:22px;text-align:center;position:relative}
.reaction i+i::before{content:'';position:absolute;width:12px;right:calc(100% + 2px);height:2px;background:var(--vp-c-text-3);top:10px}
.explain b{color:var(--vp-c-text-1)}summary{cursor:pointer;color:var(--vp-c-brand-1);margin-top:14px}
@media(max-width:720px){.sequence,.slots{grid-template-columns:repeat(2,minmax(0,1fr))}.team-head button{padding:8px;font-size:13px}.team-head{gap:6px}.slots>*{min-height:48px}.team-head strong{font-size:14px}}
@media(max-width:380px){
  .slots button{--avatar-size:28px;padding:6px;gap:4px;font-size:13px}
  .sequence a{padding:12px 9px}
  .sequence strong{--avatar-size:28px;gap:6px;font-size:14px}
}
</style>
