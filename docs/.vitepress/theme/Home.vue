<script setup>
import {withBase} from 'vitepress'
import {ref} from 'vue'
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Gift, Monitor, Server, Swords, Zap } from '@lucide/vue'
import release from '../../../data/release.json'
import CodeDesk from './CodeDesk.vue'
import CharacterList from './CharacterList.vue'

const region = ref('国服')
const shortcuts = [
  {title:'电脑安装',desc:'Windows / macOS',icon:Monitor,path:'/guide/desktop.html'},
  {title:'Docker 部署',desc:'服务器与 NAS',icon:Server,path:'/guide/docker.html'},
  {title:'每周计划',desc:'按模块安排一周',icon:CalendarDays,path:'/guide/week.html'},
  {title:'清体力',desc:'材料、关卡与周本',icon:Zap,path:'/guide/stamina.html'}
]
</script>

<template>
  <main class="portal">
    <section class="skyline">
      <img :src="withBase('/images/harbor.webp')" alt="" width="2172" height="724" fetchpriority="high">
      <div class="sky-copy">
        <div class="edition"><i></i> CLOUD NTE <span>{{release.version}}</span></div>
        <h1>云异环助手指南</h1>
        <p>从首次安装到日常计划，查兑换码、配关卡、看角色出招。</p>
        <div class="hero-controls">
          <a :href="withBase('/guide/')" class="hero-main"><BookOpen :size="18"/>快速上手<ArrowRight :size="16"/></a>
          <a :href="withBase('/guide/modules.html')" class="hero-more">查看全部模块<ArrowUpRight :size="16"/></a>
        </div>
      </div>
    </section>
    <nav aria-label="常用指南" class="shortcuts">
      <a v-for="(item,i) in shortcuts" :key="item.title" :href="withBase(item.path)">
        <span class="tile" :class="'tone'+i"><component :is="item.icon" :size="24" :stroke-width="1.8"/></span>
        <div><strong>{{ item.title }}</strong><small>{{ item.desc }}</small></div>
        <ArrowUpRight :size="17" class="go"/>
      </a>
    </nav>
    <div class="resource-grid">
      <section>
        <div class="section-heading"><Gift :size="22"/><h2>兑换码速查</h2><a :href="withBase('/codes/')+(region==='国际服'?'#global':'')">全部兑换码<ArrowRight :size="15"/></a></div>
        <CodeDesk compact @region="region=$event"/>
      </section>
      <section>
        <div class="section-heading"><Swords :size="22"/><h2>角色出招策略</h2><a :href="withBase('/strategies/')">轮换说明<ArrowRight :size="15"/></a></div>
        <CharacterList compact/>
      </section>
    </div>
  </main>
</template>
