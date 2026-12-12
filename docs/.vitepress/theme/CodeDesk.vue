<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Check, Copy, Clock3, ExternalLink, ArrowRight } from '@lucide/vue'
import { withBase, useRoute } from 'vitepress'
import codes from '../../../data/codes.json'
import { groupOf, regions, displayTime } from '../../../lib/codes.mjs'

const props = defineProps({compact:Boolean})
const emit = defineEmits(['region'])
const route = useRoute()
const titles = {current:'资料已核对',pending:'待核实',history:'已过期'}
const region = ref(regions[0]), now = ref(__PACKAGED_AT__)
const copied = ref(''), manual = ref(''), notice=ref('')
const key = c => (c.region==='国服'?'cn-':'global-')+c.code
const groups = computed(()=>{
  const result = {current:[],pending:[],history:[]}
  for (const c of codes) if(c.region===region.value) result[groupOf(c,now.value)].push(c)
  return result
})
const current = computed(()=>groups.value.current.slice(0,3))
const tabs = computed(()=>props.compact ? ['current'] : ['current','pending','history'])
let timer, reset
function refresh(){
  now.value = Date.now()
  clearTimeout(timer)
  const next = Math.min(...codes.map(c=>Date.parse(c.expires_at)).filter(t=>t>now.value))
  timer = setTimeout(refresh, Math.min(60000, next-now.value+50))
}
async function focusCode(){
  if(props.compact) return
  if(location.hash==='#global') return switchRegion('国际服')
  const item = codes.find(c=>'#'+key(c)===location.hash)
  if(!item) return
  region.value=item.region
  await nextTick()
  document.getElementById(key(item))?.scrollIntoView({block:'center'})
}
onMounted(()=>{
  refresh()
  focusCode()
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('pageshow',refresh)
  window.addEventListener('hashchange',focusCode)
})
watch(()=>route.hash,()=>focusCode())
onUnmounted(()=>{
  clearTimeout(timer)
  clearTimeout(reset)
  document.removeEventListener('visibilitychange',refresh)
  window.removeEventListener('pageshow',refresh)
  window.removeEventListener('hashchange',focusCode)
})
function switchRegion(value){
  region.value=value
  emit('region',value)
  copied.value=manual.value=notice.value=''
}
async function copy(c){
  clearTimeout(reset)
  copied.value=manual.value=''
  try{
    if(!navigator.clipboard?.writeText) throw Error()
    await navigator.clipboard.writeText(c.code)
    copied.value=key(c)
    notice.value='已复制 '+c.code+'，请在游戏内兑换'
    reset=setTimeout(()=>{copied.value=notice.value=''},2400)
  }catch{
    manual.value=key(c)
    notice.value='未能自动复制，请手动复制选中的兑换码'
    await nextTick()
    const el=document.getElementById('manual-'+key(c))
    el?.focus()
    el?.select()
  }
}
</script>

<template>
  <div class="codes-desk" :class="{compact}">
    <div class="region-line">
      <div role="group" aria-label="选择区服" class="regions">
        <button v-for="r in regions" :key="r" :aria-pressed="region===r" @click="switchRegion(r)">{{r}}</button>
      </div>
      <span v-if="compact && current.length && current.every(c=>c.expires_at===current[0].expires_at)" class="date-short">
        <Clock3 :size="14"/>{{current[0].expires_at ? displayTime(current[0].expires_at).slice(5,16)+' 截止 · 东八区' : '有效期未知'}}
      </span>
      <span v-else-if="!compact" class="date-short">截止时间按 UTC+8 显示</span>
    </div>
    <span class="sr-note" role="status">{{notice}}</span>
    <section v-for="type in tabs" :key="type" :class="'bucket '+type">
      <h2 v-if="!compact">{{titles[type]}} <small>{{groups[type].length}}</small></h2>
      <div v-if="!groups[type].length" class="no-codes">
        {{ type==='current' ? '暂无已核对且未过期的兑换码。' : type==='pending' ? '没有待核实的记录。' : '暂无历史记录。' }}
        <a v-if="compact" :href="withBase('/codes/')+(region==='国际服'?'#global':'')">查看兑换记录 <ArrowRight :size="14"/></a>
      </div>
      <article v-for="c in compact ? current : groups[type]" :key="key(c)" :id="key(c)" class="code-line">
        <div class="code-main">
          <strong>{{c.code}}</strong><span>{{c.event}}</span>
          <button v-if="type!=='history'" :class="{copied:copied===key(c)}" class="copy-code"
              :aria-label="'复制 '+c.code" @click="copy(c)">
            <Check v-if="copied===key(c)" :size="15"/><Copy v-else :size="15"/>{{copied===key(c)?'已复制':'复制'}}
          </button>
        </div>
        <div v-if="manual===key(c)" class="manual"><label>请手动复制<input readonly :id="'manual-'+key(c)" :value="c.code" @focus="$event.target.select()"></label></div>
        <template v-if="!compact">
          <p>{{c.rewards}}</p>
          <div class="code-meta">
            <span>{{ c.expires_at?'截止 '+displayTime(c.expires_at):'有效期未知' }}</span>
            <span>查阅于 {{c.verified_at}}</span>
            <a v-for="s in c.sources" :key="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">{{s.name}} <ExternalLink :size="12"/></a>
          </div>
        </template>
        <small v-else-if="!current.every(x=>x.expires_at===current[0].expires_at)">{{displayTime(c.expires_at)}}</small>
      </article>
    </section>
    <p v-if="compact" class="desk-note">依据公开资料整理，是否领取成功以游戏内邮件为准。</p>
  </div>
</template>
