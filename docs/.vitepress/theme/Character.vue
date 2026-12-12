<script setup>
import {withBase} from 'vitepress'
import {roleName} from './roles.js'
import meta from '../../../data/characters.json'
import builtins from '../../../data/profiles.json'
import release from '../../../data/release.json'
const props=defineProps({slug:{type:String,required:true}})
const info = meta.find(c => c.slug===props.slug)
const role = builtins.profiles.find(p => p.character===info.name)
const values = [
 ['技能优先顺序',role.skill_order.join(' → ').toUpperCase()],
 ['普通驻场',role.field_seconds+' 秒'],
 ['Q 爆发驻场',role.burst_seconds ? role.burst_seconds+' 秒' : '无额外窗口'],
 ['回场复查',role.cooldown_recheck_seconds+' 秒'],
 ['Q 最短重按间隔',role.ultimate_lock_seconds+' 秒'],
 ['档案优先级',role.priority]
]
</script>
<template>
  <p class="strategy-kicker">{{roleName[role.role]}} · {{ info.tip }}</p>
  <p>{{info.intro}}</p>
  <p><a :href="withBase('/strategies/builder.html#'+info.slug)">生成{{info.name}}的策略 JSON</a> · <a :href="withBase('/strategies/')">看四人配队教程</a></p>
  <dl class="timings">
    <div v-for="v in values" :key="v[0]"><dt>{{v[0]}}</dt><dd>{{v[1]}}</dd></div>
  </dl>
  <h2>出场后怎么打</h2>
  <p>{{info.detail}}</p>
  <h2>复盘时看什么</h2>
  <p>{{info.check}}</p>
  <p>技能图标、血量和可换人状态由助手在对局中判断。新画面确认技能已用时，动作等待可能提前结束。复查间隔只决定什么时候再看一次。</p>
  <h2>档案来源</h2>
  <p>助手 {{release.version}} · 内置档案 {{builtins.version}}。参数由对应版本的 ProfilePack 校验。原项目有队伍实测记录，本页没有单独验证角色伤害或最优轮换。</p>
  <p><a :href="withBase('/strategies/settings.html')">调整与备份档案</a> · <a :href="release.repo+'/blob/'+release.sha+'/'+builtins.source" target="_blank" rel="noopener">查看内置数据</a></p>
</template>
