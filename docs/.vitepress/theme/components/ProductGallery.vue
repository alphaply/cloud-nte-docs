<script setup>
import { computed, onMounted, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import ShowcaseFrame from './ShowcaseFrame.vue'

const screens = [
  {
    id:'workspace', label:'工作台', title:'看进度和体力回满时间',
    alt:'工作台显示两个账号的体力、云游戏余额、签到入口和运行结果'
  },
  {
    id:'week', label:'每周排班', title:'拖动任务调整顺序',
    alt:'每周排班，周一早上八点半依次执行五个任务'
  },
  {
    id:'stamina', label:'清体力与周本', title:'先打周本，再刷材料',
    alt:'清体力设置中选择审判官和硬币记，至少保留 60 体力'
  },
  {
    id:'results', label:'运行记录', title:'查奖励和体力消耗',
    alt:'早间日常的执行结果、体力消耗与各项完成情况'
  }
]
const { isDark } = useData()
const ready = ref(false)
const current = ref(0)
const screen = computed(() => screens[current.value])
const image = (id, mobile = false) => '/images/product/' + id +
  (ready.value && isDark.value ? '-dark' : '') + (mobile ? '-mobile' : '') + '.webp'

onMounted(() => { ready.value = true })

function navigate(event) {
  if (!ready.value) return
  const count = screens.length
  const next = {
    ArrowLeft:(current.value + count - 1) % count, ArrowRight:(current.value + 1) % count,
    Home:0, End:count - 1
  }[event.key]
  if (next == null) return
  event.preventDefault()
  current.value = next
  event.currentTarget.children[next].focus()
}
</script>

<template>
  <section class="product-gallery home-section home-wrap" aria-label="软件界面">
    <div class="gallery-top">
      <h2 aria-live="polite">{{ screen.title }}</h2>
      <div class="screen-picker" :role="ready ? 'tablist' : 'group'" aria-label="选择界面" @keydown="navigate">
        <component :is="ready ? 'button' : 'a'" v-for="(option,index) in screens" :id="'screen-' + option.id" :key="option.id"
          v-bind="ready ? {
            type:'button', role:'tab', 'aria-selected':current === index,
            tabindex:current === index ? 0 : -1, 'aria-controls':'screen-preview'
          } : { href:withBase(image(option.id)) }"
          @click="current=index">{{ option.label }}</component>
      </div>
    </div>
    <div id="screen-preview" :role="ready ? 'tabpanel' : undefined" :aria-labelledby="'screen-' + screen.id">
      <ShowcaseFrame :src="image(screen.id)" :mobile-src="image(screen.id,true)" :caption="screen.alt"
                     :width="1980" :height="1377" defer/>
    </div>
  </section>
</template>

<style scoped>
.gallery-top { display:flex; gap:22px; align-items:center; justify-content:space-between; margin-bottom:24px }
.screen-picker {
  display:flex; gap:3px; align-items:center; flex-shrink:0; padding:5px;
  border-radius:15px; background:var(--vp-c-bg-soft); border:1px solid var(--vp-c-divider);
}
.screen-picker > * {
  padding:10px 17px; border-radius:10px; font-size:15px; font-weight:590;
  color:var(--vp-c-text-2); transition:color .16s,background-color .16s;
}
.screen-picker [aria-selected=true] { color:var(--on-action); background:var(--action) }
@media(hover:hover) and (pointer:fine) {
  .screen-picker > :not([aria-selected=true]):hover { background:var(--paper); color:var(--action) }
}
@media(max-width:959px) {
  .gallery-top { flex-direction:column; text-align:center }
}
@media(max-width:680px) {
  .gallery-top { gap:16px; margin-bottom:16px }
  .gallery-top h2 { font-size:clamp(21px,6vw,26px) }
  .screen-picker { width:100%; max-width:400px; padding:3px; gap:0; border-radius:12px }
  .screen-picker > * { flex:auto; padding:11px 2px; border-radius:9px; font-size:13px }
}
@media(max-width:359px) {
  .screen-picker > * { font-size:12px }
}
</style>
