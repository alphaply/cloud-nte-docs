<script setup>
import {computed,ref,watch} from 'vue'
import {Download,FolderOpen,RotateCcw} from '@lucide/vue'
import { mergeProfiles, validatePack, packLimit } from "../../../../lib/pack.mjs"
import { roleName } from "../../../../lib/roster.mjs"
const props = defineProps({ pack:{type:Object,required:true} })
const replace=ref([]), backup=ref(null), loadError=ref(""), fileName=ref(""), reading=ref(false), result=ref("")
const merged=computed(()=>{
  try{return mergeProfiles(backup.value,props.pack,replace.value)}
  catch(e){return {error:e.message}}
})
const ready=computed(()=>!reading.value && !loadError.value && !merged.value.error)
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
function resetDiff(){replace.value=[];result.value=''}
watch(() => props.pack, resetDiff)
function resetFile(){
  backup.value=null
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
  link.download=props.pack.version+(backup.value?'-merged':'')+'.json'
  link.click()
  result.value='已生成 '+link.download+'。回到原时段导入，核对名单后再保存。'
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
</script>

<template>
  <section class="pack-box" aria-label="生成 Cloud NTE 策略档案">
    <h3>导出到助手</h3>
    <p>支持在线目录的版本可直接在主 WebUI 点「一键同步」。要保留这里指定的主输出，请下载 JSON，在目标时段导入。</p>
    <details>
      <summary>合并已有档案（可选）</summary>
      <p>选择从目标时段导出的完整备份，仅在本页处理。同名角色默认保留原参数。</p>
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
      <button v-if="loadError" type="button" @click="resetFile()">放弃备份</button>
    </details>
    <p v-if="merged.error" role="alert">{{merged.error}}</p>
    <p v-if="ready">共 {{merged.pack.profiles.length}} 位 · {{backup ? `新增 ${merged.added} 位，替换 ${replace.length} 位` : "仅含所选角色的基础出招和时间参数"}}</p>
    <button class="save-pack" type="button" :disabled="!ready" @click="save"><Download :size="17"/>下载 Cloud NTE 策略 JSON</button>
    <p role="status" v-if="result">{{result}}</p>
  </section>
</template>

<style scoped>
.pack-box{padding:8px 0;overflow-wrap:anywhere}
.pack-box p,details{font-size:14px;line-height:1.8;margin:12px 0}
summary,.pick-file{cursor:pointer;color:var(--vp-c-brand-1)}
.loaded,.loaded button,.pick-file,.save-pack,.conflict label{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.pick-file,.save-pack{padding:10px 14px;border-radius:10px;display:inline-flex;position:relative;background:var(--tint)}
input[type=checkbox]{width:17px;height:17px;accent-color:var(--vp-c-brand-1);appearance:auto}
.pick-file input{position:absolute;width:100%;height:100%;opacity:0;inset:0;cursor:pointer}
.pick-file:focus-within{outline:2px solid var(--vp-c-brand-2);outline-offset:3px}
.loaded{display:flex;margin-top:10px}.loaded button{color:var(--vp-c-brand-1)}
.conflict,.warn{margin:10px 0;font-size:14px;line-height:1.9;border-radius:8px;background:var(--vp-c-warning-soft);padding:12px}
.change{color:var(--vp-c-text-2)}
.conflict label{margin-top:6px}
.save-pack{background:var(--vp-c-brand-3);border:0;color:white;font-weight:600;min-height:44px}
.save-pack:disabled{opacity:.54;cursor:default}
[role=alert]{color:var(--vp-c-danger-1)}
</style>
