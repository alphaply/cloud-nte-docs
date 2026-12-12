# 第一次使用云异环助手

Cloud NTE 在电脑或服务器上运行，通过浏览器操作国服云游戏。安装完成后，手机也能打开你自己部署的控制台。本手册依据助手 [v0.1.4.29](https://github.com/alphaply/cloud-nte-script/tree/v0.1.4.29) 编写。

## 选一个安装入口

| 设备 | 推荐方式 | 第一步 |
| --- | --- | --- |
| Windows 64 位 | [源码启动](./desktop.md#windows) | 解压后双击 `start.bat` |
| Apple Silicon Mac | [源码启动](./desktop.md#mac) | 在解压目录运行 `sh start.sh` |
| Linux x86_64 | [源码启动](./desktop.md#linux) | 准备图形依赖 |
| Intel Mac、服务器、NAS | [Docker Compose](./docker.md) | 检查是否支持 linux/amd64 |

## 用一个小任务跑通流程

1. 打开启动器打印的地址。默认端口是 8765，使用自定义端口时以实际设置为准。
2. [添加账号并完成验证](./login.md)。第一次先点「更新数据」，确认免费与付费云时长。
3. [在每周计划中](./week.md)为今天添加一个手动时段，先用一个模块核对运行流程。
4. 在[任务与日志](./logs.md)查看执行结果。确认账号、时间和执行内容都正确后再开启定时。

## 接下来，给队伍配置出招

先看[四人配队教程](../strategies/index.md)，分清游戏队伍编号和角色出招参数。在时段编辑器点「获取角色策略」选择主输出，也可以[生成策略 JSON](../strategies/builder.md)，带到另一台设备上导入。

::: tip 已经装好助手了？
直接查 [17 个模块](./modules.md)、[清体力与周本](./stamina.md)、[角色出招策略](../strategies/index.md) 或 [兑换码](../codes/index.md)。
:::

本网站只提供公开资料，不登录游戏、不读取你的控制台。需要扫码、短信验证或输入管理口令时，请先核对地址是否为自己部署的服务。
