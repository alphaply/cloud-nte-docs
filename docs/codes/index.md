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
  <p>复制本服的码，打开游戏手机，点头像旁的「··· → 兑换码」。兑换后去邮箱领奖。</p>
  <aside>在工作台选账号，点「兑换码中心 → 同步最新兑换码」。兑过的先标记已领。<strong>「一键去游戏领取」会提交全部待领国服码，包括筛选时隐藏的码。</strong> <a :href="withBase('/strategies/settings.html#sync')">同步失败？</a></aside>
  <CodeDesk/>
</main>
