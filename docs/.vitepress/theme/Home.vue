<script setup>
import { withBase } from 'vitepress'
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChevronRight, Gift, Orbit, Server, Swords, Zap } from '@lucide/vue'
import release from '../../../data/release.json'
import characters from '../../../data/characters.json'
import CharacterList from './CharacterList.vue'
import AmbientHero from './components/AmbientHero.vue'
const shortcuts = [
  ['安装与更新','电脑 / Docker / NAS', Server,'/guide/'],
  ['每周计划','选时段，排日常', CalendarDays,'/guide/week.html'],
  ['清体力','材料与周本预算', Zap,'/guide/stamina.html'],
  ['兑换码','查区服与截止时间',Gift,'/codes/']
]
const guides = [
  ['首次登录与运行','更新云时长，试跑一次','/guide/login.html'],
  ['选择常用模块','日常、每周和按需任务','/guide/modules.html'],
  ['在线同步角色策略','测连通性，绑定主角昵称','/strategies/settings.html'],
  ['结果与诊断','查回执，按需接管游戏','/guide/logs.html']
]
</script>

<template>
  <main class="portal">
    <section class="skyline">
      <AmbientHero/>
      <div class="sky-copy">
        <div class="edition"><i/> CLOUD NTE <span>{{ release.version }}</span></div>
        <h1>云异环助手指南</h1>
        <p>排好一周日常，给四人小队定出招顺序。</p>
        <div class="hero-controls">
          <a :href="withBase('/guide/')" class="hero-main"><BookOpen :size="18"/>快速上手<ArrowRight :size="16"/></a>
          <a :href="withBase('/strategies/builder.html')" class="hero-more"><Orbit :size="19"/>配队模拟器</a>
        </div>
      </div>
    </section>
    <nav aria-label="快捷入口" class="shortcuts">
      <a v-for="([title,desc,icon,path],i) in shortcuts" :key="title" class="glass lift" :style="{'--i':i}" :href="withBase(path)">
        <span class="tile" :class="'tone'+i"><component :is="icon" :size="23"/></span>
        <span><strong>{{ title }}</strong><small>{{ desc }}</small></span>
        <ArrowUpRight :size="17" class="go"/>
      </a>
    </nav>
    <div class="resource-grid">
      <section>
        <div class="section-heading"><BookOpen :size="21"/><h2>常用教程</h2><a :href="withBase('/guide/faq.html')">常见问题<ArrowRight :size="15"/></a></div>
        <div class="tutorial-list">
          <a v-for="([title,desc,url],i) in guides" :key="url" class="glass lift" :style="{'--i':i}" :href="withBase(url)">
            <span class="number">0{{ i+1 }}</span><span><strong>{{ title }}</strong><small>{{ desc }}</small></span><ChevronRight :size="17" class="go"/>
          </a>
        </div>
      </section>
      <section>
        <div class="section-heading"><Swords :size="21"/><h2>实机档案</h2><a :href="withBase('/strategies/')">全部 {{ characters.length }} 位<ArrowRight :size="15"/></a></div>
        <CharacterList compact/>
      </section>
    </div>
  </main>
</template>
