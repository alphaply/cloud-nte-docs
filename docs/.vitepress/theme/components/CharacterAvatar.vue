<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { withBase } from 'vitepress'

const props = defineProps({ profile:{type:Object,required:true}, lazy:Boolean })
const image = ref(null)
const failed = ref('')
let retry
function recover(img) {
  if (!img || img !== image.value) return
  if (img.dataset.retry) {
    failed.value = props.profile.id
    return
  }
  // Give a dropped connection one retry after the initial burst of requests.
  img.dataset.retry = '1'
  retry = setTimeout(() => {
    if (image.value === img) img.src = img.src
  }, 350)
}
// An image can fail before Vue attaches the error handler.
onMounted(() => {
  if (image.value?.complete && !image.value.naturalWidth) recover(image.value)
})
onUnmounted(() => clearTimeout(retry))
</script>

<template>
  <span class="character-avatar" :data-element="profile.element" aria-hidden="true">
    <img v-if="failed !== profile.id" ref="image" :key="profile.id"
      :src="withBase('/images/characters/' + profile.id + '.webp')" alt="" width="160" height="160"
      :loading="lazy ? 'lazy' : 'eager'" decoding="async" @error="recover($event.target)">
    <span v-else>{{ profile.element }}</span>
  </span>
</template>

<style scoped>
.character-avatar {
  display:inline-grid;
  flex:none;
  place-items:center;
  width:var(--avatar-size,56px);
  aspect-ratio:1;
  overflow:hidden;
  border-radius:25%;
  border:1px solid var(--element);
  box-shadow:0 0 0 2px color-mix(in srgb,var(--element) 14%,transparent);
  background:linear-gradient(135deg,#fff,var(--tone));
  color:#15213b;
  font:700 calc(var(--avatar-size,56px) * .42)/1 var(--vp-font-family-base);
}
.character-avatar img { display:block; width:100%; height:100%; object-fit:cover; margin:0 }
.dark .character-avatar { background:color-mix(in srgb,var(--element) 25%,var(--paper)); color:var(--tone) }
</style>
