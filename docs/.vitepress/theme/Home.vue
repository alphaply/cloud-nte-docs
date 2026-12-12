<script setup>
import {withBase} from 'vitepress'
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChevronRight, Monitor, Server, Swords, Zap, ListChecks } from '@lucide/vue'
import release from '../../../data/release.json'
import CharacterList from './CharacterList.vue'

const shortcuts = [
  {title:'电脑安装',desc:'Windows / macOS',icon:Monitor,path:'/guide/desktop.html'},
  {title:'Docker 部署',desc:'服务器与 NAS',icon:Server,path:'/guide/docker.html'},
  {title:'每周计划',desc:'按模块安排一周',icon:CalendarDays,path:'/guide/week.html'},
  {title:'清体力',desc:'材料、关卡与周本',icon:Zap,path:'/guide/stamina.html'}
]
const guides=[
  ['添加账号并完成第一次运行','云时长、登录验证与手动试跑','/guide/login.html'],
  ['选出适合自己的日常模块','17 个模块的用途与建议频率','/guide/modules.html'],
  ['为队伍配置角色出招策略','选择主输出、合并旧档案并导入 JSON','/strategies/builder.html'],
  ['查看运行结果与通知','核对领奖回执，下载录像和日志','/guide/logs.html']
]
</script>
<template>
  <main class="portal">
    <section class="skyline">
      <img :src="withBase('/images/harbor.webp')" alt="" width="2172" height="724" fetchpriority="high">
      <div class="sky-copy">
        <div class="edition"><i></i> CLOUD NTE <span>{{release.version}}</span></div>
        <h1>云异环助手使用手册</h1>
        <p>从安装登录到日常任务，一步步配好周计划和战斗队伍。</p>
        <div class="hero-controls">
          <a :href="withBase('/guide/')" class="hero-main"><BookOpen :size="18"/>快速上手<ArrowRight :size="16"/></a>
          <a :href="withBase('/strategies/')" class="hero-more">配队教程<ArrowUpRight :size="16"/></a>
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
        <div class="section-heading"><ListChecks :size="23"/><h2>常用教程</h2><a :href="withBase('/guide/faq.html')">常见问题<ArrowRight :size="15"/></a></div>
        <div class="role-list tutorial-list">
          <a v-for="([title,desc,url],i) in guides" :key="url" :href="withBase(url)">
            <span class="number">0{{i+1}}</span><span class="role-name"><strong>{{title}}</strong><small>{{desc}}</small></span>
            <ChevronRight :size="17" class="go"/>
          </a>
        </div>
      </section>
      <section>
        <div class="section-heading"><Swords :size="22"/><h2>角色出招策略</h2><a :href="withBase('/strategies/builder.html')">生成策略档案<ArrowRight :size="15"/></a></div>
        <CharacterList compact/>
      </section>
    </div>
  </main>
</template>
<style scoped>
.number{font:600 15px/1.5 var(--vp-font-family-mono);color:var(--vp-c-brand-1);padding:0 8px}
.tutorial-list strong{white-space:normal}
@media(max-width:640px){.number{padding:0 4px}.tutorial-list small{font-size:11px}.tutorial-list strong{font-size:14px}.sky-copy h1{font-size:clamp(23px,7.8vw,38px)}}
</style>
