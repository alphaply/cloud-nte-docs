<script setup>
import { withBase } from 'vitepress'
import { profiles, roleName } from '../../../lib/roster.mjs'
import characters from '../../../data/characters.json'
import { reactions } from '../../../data/synergies.json'
import CharacterAvatar from './components/CharacterAvatar.vue'
const props = defineProps({ slug:{type:String,required:true} })
const info = characters.find(c => c.slug === props.slug)
const p = profiles.find(p => p.id === props.slug)
const actions = { e:'E', q:'Q', attack:'普攻', heavy:'长按普攻', jump_attack:'跳击', dodge:'闪避' }
const values = [
  ['优先技能',p.skill_order.map(k => (p[k+'_mode'] === 'hold' ? '长按 ' : '') + actions[k]).join(' → ')],
  ['普通驻场',p.field_seconds+' 秒'], ['Q 后窗口',p.burst_seconds ? p.burst_seconds+' 秒' : '无额外窗口'],
  ['回场复查',p.cooldown_recheck_seconds+' 秒'], ['Q 重按间隔',p.ultimate_lock_seconds+' 秒'], ['开场优先级',p.priority]
]
const wiki = 'https://www.ntestation.com/' + encodeURIComponent(info.name === '黑羽' ? '黑羽（角色）' : info.name)
</script>

<template>
  <div class="profile-header surface" :data-element="p.element">
    <CharacterAvatar :profile="p"/>
    <div><strong>{{ p.rarity }} 级 · {{ p.element }} · {{ p.arc }} · {{ roleName[p.role] }}</strong>
      <small>{{ p.verified === 'live' ? '实机基础参数' : '社区方案' }}</small></div>
    <a :href="withBase('/strategies/builder.html#'+p.id)">加入模拟器 →</a>
  </div>
  <p v-if="p.is_protagonist">男女主角共用「零」。昵称只填在助手账号里，不要填到公开档案中。</p>
  <h2>出场后怎么打</h2>
  <p>{{ info.detail }}</p>
  <p class="sequence">{{ p.burst_macro.map(a => (p[a+'_mode'] === 'hold' ? '长按 ' : '') + actions[a]).join(' → ') }}</p>
  <p v-if="p.role_variants.as_sub_dps">副输出方案：普通驻场 {{ p.role_variants.as_sub_dps.field_seconds }} 秒，{{ p.role_variants.as_sub_dps.quick_swap_after_skills ? '交完技能就准备换人。' : '留出强化技能的时间。' }}</p>
  <dl class="timings"><div v-for="[key,value] in values" :key="key"><dt>{{ key }}</dt><dd>{{ value }}</dd></div></dl>
  <h2>搭配与注意事项</h2>
  <p>{{ reactions.filter(r => r.elements.includes(p.element)).map(r => `${r.name}（${r.elements.join(' + ')}）`).join(' · ') }}</p>
  <p>{{ info.check }}</p>
  <small>实战中，助手会根据技能冷却和队友状态调整出招。</small>
  <p><a :href="withBase('/strategies/')">全部角色</a> · <a :href="withBase('/strategies/settings.html')">同步与备份</a> · <a :href="wiki" target="_blank" rel="noreferrer">百科技能资料 ↗</a></p>
</template>

<style scoped>
.profile-header{--avatar-size:80px;display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:18px;margin-top:20px}
small{display:block;color:var(--vp-c-text-2);font-size:13px;line-height:1.8}
.profile-header a{margin-left:auto;font-size:14px}.sequence{color:var(--vp-c-brand-1);font-weight:600}
.timings{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px}
.timings div{border-radius:12px;padding:13px;background:var(--vp-c-bg-soft)}dt{font-size:13px;color:var(--vp-c-text-2)}dd{font-weight:650;margin:4px 0 0}
@media(max-width:430px){.timings{grid-template-columns:repeat(2,minmax(0,1fr))}dd{font-size:14px}}
@media(max-width:560px){
  .profile-header{--avatar-size:64px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;padding:14px;font-size:14px}
  .profile-header .character-avatar{grid-row:span 2}
  .profile-header a{margin:0;justify-self:start}
  .profile-header small{font-size:12px}
}
</style>
