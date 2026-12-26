---
layout: page
title: 兑换码速查
description: 按区服查看异环兑换码、奖励、资料出处和截止时间。
---

<script setup>
import { withBase } from 'vitepress'
import CodeDesk from '../.vitepress/theme/CodeDesk.vue'
</script>

<main class="codes-page">
  <h1>兑换码速查</h1>
  <p>选区服，复制兑换码。打开游戏里的手机，点头像旁的「··· → 兑换码」，粘贴后去邮箱领奖。</p>
  <aside><strong>用助手领取</strong>　在工作台选账号，点「兑换码中心 → 同步最新兑换码」。「一键去游戏领取」会提交这个账号全部待领的国服码，包括筛选后隐藏的码。自己兑过的可标记已领。<a :href="withBase('/strategies/settings.html#sync')">同步遇到问题？</a></aside>
  <p>「资料已核对」表示已核对来源，能否领取要看游戏内的兑换结果。</p>
  <CodeDesk/>
</main>
