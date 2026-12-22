<script setup>
import { ref } from 'vue'
import { withBase } from 'vitepress'
import { Expand, X } from '@lucide/vue'
const props = defineProps({ src:{type:String,required:true}, caption:{type:String,required:true}, step:String, phone:Boolean })
const dialog = ref(null)
</script>

<template>
  <figure class="frame glass" :class="{phone}">
    <button class="preview" type="button" :aria-label="'放大：' + caption" @click="dialog.showModal()">
      <span class="chrome"><b v-if="step">{{ step }}</b><i aria-hidden="true"/><Expand :size="16"/></span>
      <img loading="lazy" :src="withBase(props.src)" :alt="caption">
    </button>
    <figcaption>{{ caption }}</figcaption>
    <dialog ref="dialog" :aria-label="caption" @click.self="dialog.close()">
      <div class="bar">{{ caption }}<button aria-label="关闭大图" type="button" autofocus @click="dialog.close()"><X :size="22"/></button></div>
      <img loading="lazy" :src="withBase(props.src)" :alt="caption" @click="dialog.close()">
    </dialog>
  </figure>
</template>

<style scoped>
.frame{margin:22px auto;overflow:hidden}.frame.phone{max-width:330px;border-radius:26px;padding:5px}
.preview{width:100%;cursor:zoom-in;display:block}.preview:focus-visible{outline-offset:-3px}
.chrome,.bar{display:flex;justify-content:space-between;align-items:center;color:var(--vp-c-text-2);background:var(--vp-c-bg-alt);padding:9px 15px;gap:14px}
.chrome b{font:600 12px var(--vp-font-family-mono);color:var(--vp-c-brand-1)}
.chrome i{height:7px;width:7px;margin-right:auto;background:var(--vp-c-divider);box-shadow:12px 0 var(--vp-c-divider),24px 0 var(--vp-c-divider);border-radius:50%}
.phone .chrome i{width:26%;border-radius:10px;margin-inline:auto;box-shadow:none}
.frame img{display:block;width:100%;margin:0;border:0;border-radius:0}
figcaption{font-size:13px;padding:10px 16px;color:var(--vp-c-text-2);line-height:1.65}
dialog{background:var(--paper);padding:0;border:none;color:var(--vp-c-text-1);border-radius:14px;max-width:95vw;max-height:92dvh;overflow:auto;margin:auto}
dialog::backdrop{background:#050a20c9;backdrop-filter:blur(5px)}
.bar{font-size:14px;position:sticky;top:0;left:0;line-height:1.5}.bar button{padding:6px}
.frame dialog img{cursor:zoom-out;width:auto;min-width:min(87vw,640px);max-width:min(92vw,1500px)}
@media(max-width:700px){.frame:not(.phone) dialog img{max-width:none;width:850px}}
</style>
