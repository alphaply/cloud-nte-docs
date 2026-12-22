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
  <p>选区服并复制 → 游戏手机菜单，头像旁「··· → 兑换码」 → 粘贴提交，查收邮件。</p>
  <aside><strong>用 Cloud NTE？</strong> 支持在线目录的主 WebUI 在「兑换码中心」点「一键同步」，选账号和区服查看未兑换、已兑换或已失效。手动兑换后可标记结果，暂时不用的码可忽略。记录按账号保存在本机，更新目录不会清空历史。<a :href="withBase('/strategies/settings.html#sync')">检查连通性 →</a></aside>
  <p>「资料已核对」指比对过公开来源，不代表已试兑。倒计时用设备时间，实际奖励以游戏为准。</p>
  <CodeDesk/>
</main>
