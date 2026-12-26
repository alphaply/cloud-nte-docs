# Docker Compose 与 NAS

让常开的 NAS 或服务器按时跑日常，电脑关机也能继续。设备需支持 `linux/amd64` 或 `linux/arm64` 和 Docker Compose v2。只在电脑上用，可以[安装桌面应用](./desktop.md)。

## 复制配置，粘贴到 NAS {#start}

新建 Compose 项目，点「复制代码」并粘贴到配置编辑器。用终端时，保存为 `compose.yaml` 再[启动项目](#run)。

<div class="compose-file">
  <div class="compose-title">compose.yaml</div>

<<< @/public/downloads/compose.yaml

</div>

## 启动并检查状态 {#run}

默认只允许在运行 Docker 的设备上访问。**需要用手机或另一台电脑管理时，先按[局域网访问](#lan)设置管理口令和地址。** 低配设备可先启用[低占用模式](#low-cpu)。

在容器管理器里启动项目，等 `app` 显示健康。用终端时，在保存文件的目录执行以下命令。Docker 会按设备架构拉取 `latest` 镜像。

```sh
docker compose up -d --pull always --wait app
docker compose ps
```

在运行 Docker 的设备本机打开 `http://127.0.0.1:8765`，或使用设置好的 NAS 地址。[登录游戏账号](./login.md)，再[套用预设并设定时间](./week.md)。容器和 NAS 需要保持运行、联网。全天在线指助手等待排班，到点才连接游戏。

## 2 核 3G 的低占用设置 {#low-cpu}

先跑一个账号，并发设为 1。启动项目前，在 `compose.yaml` 旁的 `.env` 加一行，或在 NAS 的项目环境变量中填写同名选项。

```ini
CLOUD_NTE_OCR_PROFILE=low_cpu
```

- 文件默认使用 `balanced`。切到 `low_cpu` 后，文字识别固定为单线程，给浏览器和视频解码留出余量。启动后在「系统设置 → 环境与诊断」确认 OCR 模式为「低占用」。
- 去「系统设置 → 存储与 AI」关闭「保存游戏录像」，点「保存全局设置」。保留 `shm_size: 2gb`。[上方配置](#start)里有可选的 2 核、3 GiB 容器限额示例，默认未启用。
- **2 核 3G 是单账号参考配置。** 给 NAS 系统和其他应用也留些内存。到「任务记录 → 执行详情 → 性能」看峰值。若进场慢或容器重启，先检查宿主内存与容器日志，再调整限额。

## 用手机或另一台电脑访问 {#lan}

手机上的 `127.0.0.1` 指向手机自己。下面以 NAS 的内网 IP 为 `192.168.1.20` 举例。

1. 在 `compose.yaml` 的 `environment` 下填写 `CLOUD_NTE_AUTH_PASSWORD`，使用独立的强口令（至少 8 位），保持 `CLOUD_NTE_AUTH_ENABLED` 为空。
2. 把 `ports` 下的 `"127.0.0.1:8765:8765"` 改为 `"192.168.1.20:8765:8765"`，换成自己的 NAS 地址。只允许可信局域网设备访问。
3. 重新部署项目。手机连接同一网络，打开 `http://192.168.1.20:8765`，先用管理口令登录。

不要把端口、诊断台、带口令的文件或接管链接公开到互联网。跨网络访问请使用受保护的 HTTPS 入口。

## 更新和备份 {#update}

等排队任务和诊断会话结束，在管理器里拉取新镜像并重新部署，或在原目录重跑上面的启动命令。**保持原项目名和 `cloud-nte-data` 数据卷**。备份请在服务停止后复制整个卷，别只备份数据库。Docker 版通过镜像更新，无需安装桌面应用。
