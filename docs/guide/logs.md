# 看运行结果

1. 「运行与统计 → 任务记录」筛选账号、日期，打开执行详情。
2. 看「执行结果」里的逐项回执。领奖、赠礼或扣费结果不明时，先回游戏核对，不要直接重跑。
3. 需要排查时，到「录像与导出」下载日志或录像。分享前去掉账号、链接和口令。

<ShowcaseFrame src="/images/run-files.png" step="03" caption="录像需要事先开启。只查询官网云时长的任务没有游戏画面。"/>

「系统设置」里可以调整录像保留期，在「消息通知」设置 Server 酱、PushPlus 或 Webhook。

## 本地诊断台 {#console}

日常任务用主 WebUI。需要手动看游戏或试用游戏 Agent 时：

1. 停止占用同一数据目录的服务，核对账号和云时长。在助手源码目录按[诊断说明](https://github.com/alphaply/cloud-nte-script/blob/main/docs/live-debugging.md)启动 `uv run cloud-nte console`（支持该命令的版本）。
2. 打开本次本机控制链接。默认只看；点「接管键鼠」，等显示「交还控制」再操作。按 F8 交还。
3. 已配置[游戏 Agent](https://github.com/alphaply/cloud-nte-script/blob/main/docs/game-agent.md)时，可在同页右侧对话框输入短目标，例如「和面前的角色对话」。随时停止或接管，结束后点「结束诊断」。

不要分享控制链接。使用外部视觉模型前，先确认游戏画面可以发给该服务。
