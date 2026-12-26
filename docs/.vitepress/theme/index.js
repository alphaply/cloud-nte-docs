import { h, ref } from 'vue'
import { withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import RingLoader from './components/RingLoader.vue'
import ShowcaseFrame from './components/ShowcaseFrame.vue'
import './style.css'

const pending = ref(false)
export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'nav-bar-content-before': () => h('a', { class:'nav-guide', href:withBase('/guide/') }, '使用指南'),
    'layout-top': () => pending.value ? h(RingLoader, { class:'route-loader', label:'正在打开页面' }) : null
  }),
  enhanceApp({ app, router }) {
    app.component('ShowcaseFrame', ShowcaseFrame)
    if (import.meta.env.SSR) return
    let timer
    router.onBeforePageLoad = () => {
      clearTimeout(timer)
      timer = setTimeout(() => { pending.value = true }, 100)
    }
    router.onAfterRouteChange = () => {
      clearTimeout(timer)
      pending.value = false
    }
  }
}
