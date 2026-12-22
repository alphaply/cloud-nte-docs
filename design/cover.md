# 首页封面

`docs/.vitepress/theme/components/AmbientHero.vue` 用本地 SVG 绘制城市、窗口、轨道和六个环合节点。渐变按明暗主题分别配置，窄屏把标题移到光环下方。粒子位置由序号固定，服务端和浏览器首次渲染一致。

`style.css` 的 `prefers-reduced-motion` 规则同时停用轨道旋转、粒子漂浮和入场动效。封面没有远程素材或视频请求。
