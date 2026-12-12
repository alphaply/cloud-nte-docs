<script setup>
import {computed,onMounted,ref} from 'vue'
import {Download,FolderOpen,RotateCcw} from '@lucide/vue'
import {prepareTeam,mergeProfiles,validatePack,packLimit,canonical} from '../../../lib/pack.mjs'
import builtins from '../../../data/profiles.json'
import teams from '../../../data/teams.json'
import characters from '../../../data/characters.json'
import {roleName} from './roles.js'

const allNames=builtins.profiles.map(p=>p.character)
const chosen=ref([...allNames]), teamId=ref('standard'), replace=ref([])
const backup=ref(null), mode=ref('merge'), loadError=ref(''), fileName=ref(''), reading=ref(false), result=ref('')
const team=computed(()=>teams.find(t=>t.id===teamId.value))
const proposed=computed(()=>prepareTeam(builtins,team.value))
const selection=computed(()=>({...proposed.value,profiles:proposed.value.profiles.filter(p=>chosen.value.includes(p.character))}))
const merged=computed(()=>{
  try{return mergeProfiles(backup.value,selection.value,replace.value)}
  catch(e){return {error:e.message}}
})
const ready=computed(()=>!reading.value && chosen.value.length>0 && !merged.value.error && (mode.value==='new'||!!backup.value))
const missedChanges=computed(()=>{
  const warnings=[]
  for(const [name,changes] of Object.entries(team.value.changes)){
    const final=merged.value.pack?.profiles.find(p=>canonical(p.character)===name)
    if(final && Object.entries(changes).every(([k,v])=>JSON.stringify(final[k])===JSON.stringify(v)))continue
    if(!chosen.value.includes(name))warnings.push('此方案调整的是'+name+'。你没有勾选'+name+'，这项调整不会写入文件。')
    else if(final)warnings.push('已保留'+name+'的旧档案。若要应用此方案，请核对下方差异并勾选替换。')
  }
  return warnings
})
const labels={role:'定位',field_seconds:'普通驻场',skill_order:'技能顺序',priority:'优先级',burst_seconds:'Q 后驻场',
  ultimate_lock_seconds:'Q 重按间隔',cooldown_recheck_seconds:'回场复查',repeat_e_during_burst:'爆发期重复 E',
  enhanced_e_after_q:'Q 后强化 E',e_settle_seconds:'E 后等待',q_settle_seconds:'Q 后等待',e_hold_seconds:'E 按住时间',
  q_hold_seconds:'Q 按住时间',mechanics:'特殊机制',character:'角色名'}
function show(value){
  if(value===undefined)return '默认'
  if(typeof value==='boolean')return value?'开':'关'
  if(typeof value==='string')return roleName[value]||value
  if(Array.isArray(value))return value.join(' → ').toUpperCase()
  return JSON.stringify(value)
}
onMounted(()=>{
  const person=characters.find(c=>'#'+c.slug===location.hash)
  if(person)chosen.value=[person.name]
})
function resetDiff(){replace.value=[];result.value=''}
function resetFile(next='merge'){
  backup.value=null
  mode.value=next
  fileName.value=loadError.value=''
  resetDiff()
}
async function openFile(e){
  const file=e.target.files?.[0]
  e.target.value=''
  if(!file)return
  resetFile()
  reading.value=true
  try{
    if(file.size>packLimit)throw Error('文件超过 128 KiB。')
    let value
    try{value=JSON.parse(await file.text())}catch{throw Error('无法解析文件，请使用助手导出的 JSON。')}
    backup.value=validatePack(value)
    fileName.value=file.name
  }catch(err){loadError.value=err.message}
  finally{reading.value=false}
}
function save(){
  if(!ready.value)return
  const file=new Blob([JSON.stringify(merged.value.pack)],{type:'application/json'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(file)
  link.download='cloud-nte-'+teamId.value+(backup.value?'-merged':'')+'.json'
  link.click()
  result.value='已生成 '+link.download+'。回到原时段导入，核对名单后再保存。'
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
</script>

<template>
  <section class="pack-box" aria-label="生成 Cloud NTE 策略档案">
    <h3>1　选一套出招方案</h3>
    <div class="options">
      <button v-for="t in teams" :key="t.id" type="button" :aria-pressed="t.id===teamId"
        @click="teamId=t.id;resetDiff()">{{ t.name }}</button>
    </div>
    <p>{{team.intro}}</p>
    <small>{{team.id==='standard'?'来源为助手内置参数':'教学调整方案，已校验格式，未实机测算输出'}} · 只写入勾选的角色</small>
    <div class="members">
      <label v-for="p in proposed.profiles" :key="p.character">
        <input type="checkbox" v-model="chosen" :value="p.character" :aria-label="p.character" @change="resetDiff">
        <span><b>{{p.character}}</b> · {{roleName[p.role]}}<small>{{p.skill_order.join(' → ').toUpperCase()}}　驻场 {{p.field_seconds}} 秒</small></span>
      </label>
    </div>
    <p v-for="warning in missedChanges" :key="warning" class="warn" role="status">{{warning}}</p>
    <h3>2　保留这个时段的原配置</h3>
    <div class="options">
      <button type="button" :disabled="reading" :aria-pressed="mode==='merge'" @click="mode!=='merge' && resetFile()">合并已有档案</button>
      <button type="button" :disabled="reading" :aria-pressed="mode==='new'" @click="mode!=='new' && resetFile('new')">当前没有自定义档案</button>
    </div>
    <template v-if="mode==='merge'">
      <p>选择从目标时段「导出 JSON」得到的完整备份。文件只在当前页面处理，刷新后清除。</p>
      <label class="pick-file"><FolderOpen :size="17"/>{{backup?'重新选择备份':'选择备份 JSON'}}
        <input type="file" accept=".json,application/json" :disabled="reading" @change="openFile">
      </label>
      <p role="alert" v-if="loadError">{{ loadError }}</p>
      <div v-if="backup" class="loaded">{{fileName}} · 已读入 {{backup.profiles.length}} 位角色
        <button type="button" @click="resetFile()"><RotateCcw :size="14"/>移除备份</button>
      </div>
      <div class="conflict" v-for="row in merged.conflicts" :key="row.name">
        <b>{{row.name}} · {{replace.includes(row.name)?'将用新方案':'保留原参数'}}</b>
        <div v-for="d in row.diff" :key="d.field" class="change">{{labels[d.field]||d.field}}　{{show(d.old)}} → {{show(d.next)}}</div>
        <label><input type="checkbox" v-model="replace" :value="row.name" @change="result=''">用新方案替换{{row.name}}整条档案</label>
      </div>
    </template>
    <p v-else class="warn">新文件只包含勾选角色。v0.1.4.29 起可以在助手里合并。旧版会替换整份表单，已有自定义角色时请使用「合并已有档案」。</p>
    <h3>3　核对后下载</h3>
    <p v-if="merged.error" role="alert">{{merged.error}}</p>
    <p v-else-if="!chosen.length">请至少选择一个角色。</p>
    <template v-else-if="ready">
      <p v-if="backup">原档案 {{backup.profiles.length}} 位，新增 {{merged.added}} 位，替换 {{merged.conflicts.filter(c=>replace.includes(c.name)).length}} 位。</p>
      <p>文件共 {{merged.pack.profiles.length}} 位角色 · {{merged.pack.profiles.map(p=>p.character).join('、')}}</p>
    </template>
    <p v-else>请选择原文件，或确认当前时段没有自定义档案。</p>
    <button class="save-pack" type="button" :disabled="!ready" @click="save"><Download :size="17"/>下载 Cloud NTE 策略 JSON</button>
    <p role="status" v-if="result">{{result}}</p>
  </section>
</template>

<style scoped>
.pack-box{border:1px solid var(--vp-c-divider);border-radius:16px;background:var(--paper);padding:20px 22px;margin:22px 0;overflow-wrap:anywhere}
.pack-box h3{margin:26px 0 14px;font-size:18px}
.pack-box h3:first-child{margin-top:0}
.pack-box p{font-size:14px;line-height:1.8;margin:12px 0}
.options,.loaded,.loaded button,.pick-file,.save-pack,.conflict label,.members label{display:flex;align-items:center;gap:9px}
.options,.loaded{flex-wrap:wrap}
.options button,.pick-file,.save-pack{border:1px solid var(--vp-c-divider);padding:9px 13px;font-size:14px;line-height:1.55;border-radius:9px}
.options button[aria-pressed=true],.pick-file{color:var(--vp-c-brand-1);border-color:var(--vp-c-brand-1);background:var(--tint)}
small,.loaded{display:block;font-size:13px;color:var(--vp-c-text-2)}
.members{display:grid;gap:10px;grid-template-columns:repeat(2,1fr);margin-top:16px}
.members label{border-radius:10px;background:var(--vp-c-bg-soft);padding:12px;font-size:14px}
input[type=checkbox]{width:17px;height:17px;accent-color:var(--vp-c-brand-1);flex-shrink:0;appearance:auto}
label{cursor:pointer}
.pick-file,.save-pack{display:inline-flex;position:relative}
.pick-file input{position:absolute;width:100%;height:100%;opacity:0;inset:0;cursor:pointer}
.pick-file:focus-within{outline:2px solid var(--vp-c-brand-2);outline-offset:3px}
.loaded{display:flex;margin-top:10px}.loaded button{color:var(--vp-c-brand-1)}
.conflict,.warn{margin:10px 0;font-size:14px;line-height:1.9;border-radius:8px;background:var(--vp-c-warning-soft);padding:12px}
.change{color:var(--vp-c-text-2)}
.conflict label{margin-top:6px}
.save-pack{background:var(--vp-c-brand-3);border:0;color:white;font-weight:600;min-height:44px}
.save-pack:disabled{opacity:.54;cursor:default}
[role=alert]{color:var(--vp-c-danger-1)}
@media(max-width:600px){.pack-box{padding:16px}.members{grid-template-columns:1fr}.options button{flex-grow:1}.save-pack{display:flex;width:100%;justify-content:center}}
</style>
