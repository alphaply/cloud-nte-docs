<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { Check, Copy, ExternalLink } from '@lucide/vue'
import codes from '../../../data/codes.json'
import RingLoader from './components/RingLoader.vue'
import { groupOf, regions, displayTime, countdown } from '../../../lib/codes.mjs'

const titles = {current:'资料已核对',pending:'待核实',history:'已过期'}
const region = ref(regions[0]), now = ref(__PACKAGED_AT__)
const copied = ref(''), manual = ref(''), notice=ref('')
const key = c => (c.region==='国服'?'cn-':'global-')+c.code
const groups = computed(()=>{
  const result = {current:[],pending:[],history:[]}
  for (const c of codes) if(c.region===region.value) result[groupOf(c,now.value)].push(c)
  return result
})
const tabs = Object.keys(titles)
const switching = ref(false)
let timer, reset, switchTimer
function refresh(){
  now.value = Date.now()
  clearTimeout(timer)
  const next = Math.min(...codes.map(c=>Date.parse(c.expires_at)).filter(t=>t>now.value))
  if (Number.isFinite(next)) timer = setTimeout(refresh, Math.min(1000, next-now.value+10))
}
async function focusCode(){
  if(location.hash==='#global') return switchRegion('国际服')
  const item = codes.find(c=>'#'+key(c)===location.hash)
  if(!item) return
  clearTimeout(switchTimer)
  switching.value=false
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
onUnmounted(()=>{
  clearTimeout(timer)
  clearTimeout(reset)
  clearTimeout(switchTimer)
  document.removeEventListener('visibilitychange',refresh)
  window.removeEventListener('pageshow',refresh)
  window.removeEventListener('hashchange',focusCode)
})
function switchRegion(value){
  if(region.value === value) return
  clearTimeout(switchTimer)
  switching.value=true
  switchTimer=setTimeout(()=>{switching.value=false},160)
  region.value=value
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
  <div class="codes-desk">
    <div class="region-line">
      <div role="group" aria-label="选择区服" class="regions">
        <button v-for="r in regions" :key="r" :aria-pressed="region===r" @click="switchRegion(r)">{{r}}</button>
      </div>
      <span class="date-short">截止时间按 UTC+8 显示</span>
    </div>
    <span class="sr-note" role="status">{{notice}}</span>
    <RingLoader v-if="switching" skeleton :label="'切换到' + region"/>
    <div v-else>
    <section v-for="type in tabs" :key="type" :class="'bucket '+type">
      <h2>{{titles[type]}} <small>{{groups[type].length}}</small></h2>
      <div v-if="!groups[type].length" class="no-codes">
        {{ type==='current' ? '暂无已核对且未过期的兑换码。' : type==='pending' ? '没有待核实的记录。' : '暂无历史记录。' }}
      </div>
      <article v-for="c in groups[type]" :key="key(c)" :id="key(c)" class="code-line glass lift">
        <div class="code-main">
          <strong>{{c.code}}</strong><span>{{c.event}}</span>
          <button v-if="type!=='history'" :class="{copied:copied===key(c)}" class="copy-code"
              :aria-label="'复制 '+c.code" @click="copy(c)">
            <Check v-if="copied===key(c)" :size="15"/><Copy v-else :size="15"/>{{copied===key(c)?'已复制':'复制'}}
          </button>
        </div>
        <div v-if="manual===key(c)" class="manual"><label>请手动复制<input readonly :id="'manual-'+key(c)" :value="c.code" @focus="$event.target.select()"></label></div>
          <p>{{c.rewards}}</p>
          <div class="code-meta">
            <span class="countdown">{{ countdown(c,now) }}</span>
            <span v-if="c.expires_at">截止 {{ displayTime(c.expires_at) }}</span>
            <span>查阅于 {{c.verified_at}}</span>
            <a v-for="s in c.sources" :key="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">{{s.name}} <ExternalLink :size="12"/></a>
          </div>
      </article>
    </section>
    </div>
  </div>
</template>
