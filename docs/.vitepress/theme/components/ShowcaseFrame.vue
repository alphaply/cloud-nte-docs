<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { Expand, X } from '@lucide/vue'
const props = defineProps({
  src:{type:String,required:true}, caption:{type:String,required:true},
  step:String, phone:Boolean, width:Number, height:Number, defer:Boolean, mobileSrc:String
})
const frame = ref(null)
const dialog = ref(null)
const near = ref(!props.defer)
const expanded = ref(false)
let observer
onMounted(() => {
  if (near.value) return
  if (!window.IntersectionObserver) {
    near.value = true
    return
  }
  observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    near.value = true
    observer.disconnect()
  }, { rootMargin:'80px' })
  observer.observe(frame.value)
})
onUnmounted(() => observer?.disconnect())

function expand(event) {
  if (!dialog.value?.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  expanded.value = true
  dialog.value.showModal()
}
</script>

<template>
  <figure ref="frame" class="frame surface" :class="{phone,product:mobileSrc}">
    <a class="preview" :href="withBase(src)" target="_blank" rel="noopener" :aria-label="'放大截图 ' + (step || '') + '，' + caption" @click="expand">
      <span v-if="!mobileSrc" class="chrome"><b v-if="step">{{ step }}</b><i aria-hidden="true"/><Expand :size="16"/></span>
      <picture>
        <!-- Do not fetch off-screen previews on first paint. Keep the real fallback for no-JS readers. -->
        <source v-if="!near" media="(scripting: enabled)" srcset="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'/%3E">
        <source v-if="mobileSrc" media="(max-width: 600px)" :srcset="withBase(mobileSrc)" width="880" height="1960">
        <img loading="lazy" decoding="async" :width="width" :height="height" :src="withBase(src)" :alt="caption">
      </picture>
    </a>
    <figcaption v-if="!mobileSrc">{{ caption }}</figcaption>
    <dialog ref="dialog" :aria-label="caption" @click.self="dialog.close()" @close="expanded=false">
      <div class="bar">{{ caption }}<button aria-label="关闭大图" type="button" autofocus @click="dialog.close()"><X :size="22"/></button></div>
      <img v-if="expanded" :src="withBase(src)" :alt="caption" @click="dialog.close()">
    </dialog>
  </figure>
</template>

<style scoped>
.frame{margin:22px auto;overflow:hidden}.frame.phone{max-width:330px;border-radius:26px;padding:5px}
.frame .preview{width:100%;cursor:zoom-in;display:block;text-decoration:none}.preview:focus-visible{outline-offset:-3px}
.preview::after{display:none}
.chrome,.bar{display:flex;justify-content:space-between;align-items:center;color:var(--vp-c-text-2);background:var(--vp-c-bg-alt);padding:9px 15px;gap:14px}
.chrome b{font:600 12px var(--vp-font-family-mono);color:var(--vp-c-brand-1)}
.chrome i{height:7px;width:7px;margin-right:auto;background:var(--vp-c-divider);box-shadow:12px 0 var(--vp-c-divider),24px 0 var(--vp-c-divider);border-radius:50%}
.phone .chrome i{width:26%;border-radius:10px;margin-inline:auto;box-shadow:none}
.frame img{display:block;width:100%;margin:0;border:0;border-radius:0}
.frame.product{margin:0 auto;border-radius:20px;box-shadow:0 16px 44px -14px var(--glow)}
.product .preview img{aspect-ratio:1320/918}
@media(max-width:600px) {
  .frame.product{max-width:400px;border-radius:16px}
  .product .preview img{aspect-ratio:440/980}
}
figcaption{font-size:13px;padding:10px 16px;color:var(--vp-c-text-2);line-height:1.65}
dialog{background:var(--paper);padding:0;border:none;color:var(--vp-c-text-1);border-radius:14px;max-width:95vw;max-height:92dvh;overflow:auto;margin:auto}
dialog::backdrop{background:#050a20c9}
.bar{font-size:14px;position:sticky;top:0;left:0;line-height:1.5}.bar button{padding:11px}
.frame dialog img{cursor:zoom-out;width:auto;min-width:min(87vw,640px);max-width:min(92vw,1500px)}
@media(max-width:700px){.frame:not(.phone) dialog img{max-width:none;width:850px}}
</style>
