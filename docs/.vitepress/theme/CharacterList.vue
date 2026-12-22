<script setup>
import { computed, reactive } from 'vue'
import { withBase } from 'vitepress'
import { Check, ChevronRight, Plus } from '@lucide/vue'
import { profiles, roleName, matches } from '../../../lib/roster.mjs'
import { element_ring } from '../../../data/synergies.json'
const props = defineProps({ compact:Boolean, selected:Array })
defineEmits(['pick'])
const filters = reactive({ element:'', role:'', rarity:'' })
const roles = [...new Set(profiles.map(p => p.role))]
const rows = computed(() => profiles.filter(p => props.compact ? p.verified === 'live' : matches(p,filters)))
const picked = p => props.selected?.includes(p.id)
</script>

<template>
  <div v-if="!compact" class="filter-bar" role="group" aria-label="筛选角色">
    <select v-model="filters.element" aria-label="属性"><option value="">全部属性</option><option v-for="e in element_ring" :key="e">{{ e }}</option></select>
    <select v-model="filters.role" aria-label="定位"><option value="">全部定位</option><option v-for="r in roles" :key="r" :value="r">{{ roleName[r] }}</option></select>
    <select v-model="filters.rarity" aria-label="稀有度"><option value="">全部稀有度</option><option>S</option><option>A</option></select>
    <small role="status">{{ rows.length }} 位</small>
    <button type="button" @click="filters.element=filters.role=filters.rarity=''">重置</button>
  </div>
  <div class="roster" :class="{compact, picker:selected}">
    <component v-for="(p,i) of rows" :key="p.id" :is="selected ? 'button' : 'a'"
      class="character-card glass lift" :data-element="p.element" :style="{'--i':i%6}"
      v-bind="selected ? {id:p.id, type:'button', 'aria-pressed':picked(p), disabled: selected.length === 4 && !picked(p)} : {href:withBase('/'+p.guide_path)}"
      @click="selected && $emit('pick', p.id)">
      <span class="sigil">{{ p.element }}</span>
      <span class="bio"><strong>{{ p.character }}</strong><small>{{ p.rarity }} · {{ p.arc }} <b>{{ roleName[p.role] }}</b></small></span>
      <small v-if="compact" class="order">{{ p.skill_order.join(' → ').toUpperCase() }}</small>
      <component :is="!selected ? ChevronRight : picked(p) ? Check : Plus" :size="16" class="go"/>
      <small v-if="!selected && !compact" class="summary">{{ p.summary }}</small>
    </component>
  </div>
  <p v-if="!rows.length">没有符合条件的角色，试试重置筛选。</p>
</template>

<style scoped>
.filter-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:20px 0 14px}
select,.filter-bar button{color:var(--vp-c-text-1);background:var(--paper);padding:7px 10px;border:1px solid var(--vp-c-divider);border-radius:9px;min-height:38px;font-size:14px;cursor:pointer}
select{appearance:auto;min-width:0}.filter-bar button{color:var(--vp-c-brand-1);border:0;background:var(--tint)}
.filter-bar small{margin-left:auto}
.roster{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:12px}
.roster.compact{grid-template-columns:minmax(0,1fr);gap:10px}
.character-card{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px 12px;padding:15px;color:var(--vp-c-text-1);text-align:left;line-height:1.5;text-decoration:none;min-width:0}
.compact .character-card{grid-template-columns:auto minmax(0,1fr) auto auto;padding:14px 18px}
.bio strong{font-weight:650;font-size:16px}.character-card small{display:block;font-size:12px;color:var(--vp-c-text-2);font-weight:400;margin-top:3px}
.bio b{font-weight:550;font-size:11px;margin-left:3px;padding:2px 5px;background:var(--vp-c-bg-soft);border-radius:5px;white-space:nowrap}
.summary{grid-column:1/-1;align-self:start}.order{font-family:var(--vp-font-family-mono)}
.picker{grid-template-columns:repeat(auto-fill,minmax(min(180px,100%),1fr));gap:9px}
.picker button{padding:10px;gap:8px}.picker .sigil{width:31px;height:35px;font-size:15px}
.picker button[aria-pressed=true]{border-color:var(--vp-c-brand-1);background:var(--tint)}
.picker .bio strong{font-size:14px}.picker button:disabled{opacity:.53;cursor:not-allowed}
@media(max-width:570px){.picker{grid-template-columns:repeat(2,minmax(0,1fr))}.picker button{grid-template-columns:auto minmax(0,1fr);padding:9px 7px}.picker .go{display:none}.picker .bio small{font-size:11px}.picker .bio b{display:block;margin:3px 0 0;width:fit-content}.compact .character-card{padding:13px}.filter-bar{gap:6px}select{flex:1 1 86px;padding:7px 3px;font-size:13px}.filter-bar small{margin-left:0}}
@media(max-width:370px){.picker .sigil{width:24px;height:29px}.picker .bio strong{font-size:12px}.picker button{gap:5px}.compact .order{display:none}.compact .character-card{grid-template-columns:auto 1fr auto}}
</style>
