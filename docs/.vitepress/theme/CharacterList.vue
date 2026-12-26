<script setup>
import { computed, reactive } from 'vue'
import { withBase } from 'vitepress'
import { Check, ChevronRight, Plus } from '@lucide/vue'
import { profiles, roleName, matches } from '../../../lib/roster.mjs'
import { element_ring } from '../../../data/synergies.json'
import CharacterAvatar from './components/CharacterAvatar.vue'
const props = defineProps({ selected:Array })
defineEmits(['pick'])
const filters = reactive({ element:'', role:'', rarity:'' })
const roles = [...new Set(profiles.map(p => p.role))]
const byId = new Map(profiles.map(p => [p.id, p]))
const newestFirst = __CHARACTER_ORDER__.map(id => byId.get(id))
const rows = computed(() => newestFirst.filter(p => matches(p,filters)))
const picked = p => props.selected?.includes(p.id)
</script>

<template>
  <div class="filter-bar" role="group" aria-label="筛选角色">
    <select v-model="filters.element" aria-label="属性"><option value="">全部属性</option><option v-for="e in element_ring" :key="e">{{ e }}</option></select>
    <select v-model="filters.role" aria-label="定位"><option value="">全部定位</option><option v-for="r in roles" :key="r" :value="r">{{ roleName[r] }}</option></select>
    <select v-model="filters.rarity" aria-label="稀有度"><option value="">全部稀有度</option><option>S</option><option>A</option></select>
    <small role="status">{{ rows.length }} 位</small>
    <button type="button" @click="filters.element=filters.role=filters.rarity=''">重置</button>
  </div>
  <div class="roster" :class="{picker:selected}">
    <component v-for="p of rows" :key="p.id" :is="selected ? 'button' : 'a'"
      class="character-card surface lift" :data-element="p.element"
      v-bind="selected ? {id:p.id, type:'button', 'aria-pressed':picked(p), disabled: selected.length === 4 && !picked(p)} : {href:withBase('/'+p.guide_path)}"
      @click="selected && $emit('pick', p.id)">
      <CharacterAvatar :profile="p" lazy/>
      <span class="bio">
        <strong>{{ p.character }}</strong>
        <b>{{ roleName[p.role] }}</b>
        <small>{{ p.rarity }} · {{ p.element }} · {{ p.arc }}</small>
      </span>
      <component :is="!selected ? ChevronRight : picked(p) ? Check : Plus" :size="16" class="go"/>
      <small v-if="!selected" class="summary">{{ p.summary }}</small>
    </component>
  </div>
  <p v-if="!rows.length">没有符合条件的角色，试试重置筛选。</p>
</template>

<style scoped>
.filter-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:20px 0 14px}
select,.filter-bar button{color:var(--vp-c-text-1);background:var(--paper);padding:7px 10px;border:1px solid var(--vp-c-divider);border-radius:9px;min-height:38px;font-size:14px;cursor:pointer}
select{appearance:auto;min-width:0}.filter-bar button{color:var(--vp-c-brand-1);border:0;background:var(--tint)}
.filter-bar small{margin-left:auto}
.roster{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(232px,100%),1fr));gap:12px}
.character-card{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;align-content:start;gap:12px 10px;padding:15px;color:var(--vp-c-text-1);text-align:left;line-height:1.5;text-decoration:none;min-width:0}
.bio{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px}
.bio strong{font-weight:650;font-size:16px}
.character-card small{display:block;font-size:13px;color:var(--vp-c-text-2);font-weight:400}
.bio small{flex-basis:100%;font-size:12px}
.bio b{font-weight:550;font-size:11px;padding:2px 5px;background:var(--vp-c-bg-soft);border-radius:5px;white-space:nowrap}
.summary{grid-column:1/-1;line-height:1.65;text-wrap:balance}
.picker{grid-template-columns:repeat(auto-fill,minmax(min(180px,100%),1fr));gap:9px}
.picker button{--avatar-size:44px;padding:10px;gap:8px;align-content:center}
.picker .bio{gap:2px 5px}
.picker .bio b{order:1}
.picker button[aria-pressed=true]{border-color:var(--vp-c-brand-1);background:var(--tint)}
.picker .bio strong{font-size:14px}.picker button:disabled{opacity:.53;cursor:not-allowed}
@media(max-width:570px){
  .picker{grid-template-columns:repeat(2,minmax(0,1fr))}
  .picker button{grid-template-columns:auto minmax(0,1fr);padding:9px;position:relative}
  .picker .go{display:none}
  .picker [aria-pressed=true] .go{display:block;position:absolute;bottom:6px;right:6px;color:var(--vp-c-brand-1)}
  .picker .bio small{font-size:11px}
  .filter-bar{gap:4px}
  select{flex:1 1 70px;padding:7px 2px;font-size:13px}
  select:last-of-type{flex-basis:84px}
  .filter-bar small{margin:0 2px;font-size:12px}
  .filter-bar button{padding-inline:6px;font-size:13px}
}
@media(max-width:370px){
  .picker button{--avatar-size:34px;gap:6px;padding:8px 6px}
  .picker .bio strong{font-size:13px}
  .filter-bar{display:grid;grid-template-columns:1fr 1fr 1.15fr}
  .filter-bar small{grid-column:span 2}
  .filter-bar button{justify-self:end}
}
</style>
