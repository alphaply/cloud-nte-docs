<script setup>
import { withBase } from 'vitepress'
import { Orbit, Feather, AudioLines, MoonStar, ChevronRight } from '@lucide/vue'
import characters from '../../../data/characters.json'
import {profiles} from '../../../data/profiles.json'
import { roleName } from './roles.js'
defineProps({ compact:Boolean })
const icons = { yiluoyi:Orbit, heiyu:Feather, mingyinlin:AudioLines, anhunqu:MoonStar }
const rows = characters.map(c=>({...c,...profiles.find(p=>p.character === c.name)}))
</script>

<template>
  <div class="role-list" :class="{compact}">
    <a v-for="(row,i) in rows" :key="row.slug" :href="withBase('/strategies/'+row.slug+'.html')">
      <span class="tile" :class="'tone'+[1,2,3,0][i]"><component :is="icons[row.slug]" :size="22"/></span>
      <div class="role-name"><strong>{{row.name}}</strong><small>{{roleName[row.role]}}</small></div>
      <div class="method"><span>{{row.skill_order.join(' → ').toUpperCase()}}</span>{{row.tip}}</div>
      <ChevronRight :size="17" class="go"/>
    </a>
  </div>
</template>
