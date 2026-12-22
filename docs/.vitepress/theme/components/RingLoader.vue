<script setup>
defineProps({ label: { type:String, default:'正在加载' }, skeleton:Boolean })
</script>

<template>
  <div class="loader" role="status">
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="24" cy="24" r="17" stroke-width="3" opacity=".18"/>
      <circle cx="24" cy="24" r="17" stroke-width="3" stroke-dasharray="58 49" stroke-linecap="round"/>
      <ellipse cx="24" cy="24" rx="23" ry="8" transform="rotate(-32 24 24)"/>
      <circle cx="41" cy="24" r="3.5" fill="currentColor"/>
    </svg>
    {{ label }}
    <span v-if="skeleton" aria-hidden="true"/>
  </div>
</template>

<style scoped>
.loader{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--vp-c-brand-1);padding:12px 0}
svg{width:32px;height:32px;animation:orbit 1.3s linear infinite}
span{flex:1;background:linear-gradient(105deg,var(--vp-c-bg-soft) 35%,var(--tint) 50%,var(--vp-c-bg-soft) 65%);background-size:250% 100%;height:32px;border-radius:9px;animation:shimmer 1s linear infinite}
@keyframes orbit{to{transform:rotate(360deg)}}@keyframes shimmer{to{background-position:200% 0}}
</style>
