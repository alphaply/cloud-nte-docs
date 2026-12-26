import { onMounted, ref } from 'vue'
import { browserPlatform } from '../../../lib/desktop.mjs'

export function usePlatform() {
  const detected = ref('unknown')
  onMounted(async () => { detected.value = await browserPlatform(navigator) })
  return detected
}
