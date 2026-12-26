<script setup>
import { withBase } from 'vitepress'
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChevronRight, Gift, Orbit, Swords, Zap } from '@lucide/vue'
import characters from '../../../data/characters.json'
import CharacterList from './CharacterList.vue'
import AmbientHero from './components/AmbientHero.vue'
import InstallRoutes from './components/InstallRoutes.vue'
const shortcuts = [
  ['每周计划','预设与定时运行', CalendarDays,'/guide/week.html'],
  ['清体力','材料与周本预算', Zap,'/guide/stamina.html'],
  ['配队模拟器','选四人，看出招', Orbit,'/strategies/builder.html'],
  ['兑换码','查区服与截止时间',Gift,'/codes/']
]
const guides = [
  ['首次登录与运行','游戏账号、塔吉多签到与试跑','/guide/login.html'],
  ['选择常用模块','日常、周本与即刻落槌','/guide/modules.html'],
  ['在线同步角色策略','测连通性，绑定主角昵称','/strategies/settings.html'],
  ['结果与诊断','查回执，按需接管游戏','/guide/logs.html']
]
</script>

<template>
  <main class="portal">
    <section class="skyline">
      <AmbientHero/>
      <div class="sky-copy">
        <div class="edition"><i/> CLOUD NTE <span>国服云游戏 · 非官方</span></div>
        <h1>云异环助手</h1>
        <p>双击安装，扫码登录。选好预设，定时收菜。</p>
        <InstallRoutes hero/>
        <p class="hero-note">桌面版首启自动下载环境，关窗留在托盘，可开机自启。</p>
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
