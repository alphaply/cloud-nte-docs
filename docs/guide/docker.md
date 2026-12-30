# Docker Compose 与 NAS

用常开的 NAS 或服务器跑日常，电脑就能关机。需要 Docker Compose v2 和 `linux/amd64` 或 `linux/arm64`。只用电脑可以装[桌面版](./desktop.md)。

## 复制配置 {#start}

新建 Compose 项目，把配置贴到编辑器。用终端就保存为 `compose.yaml`。

<div class="compose-file">
  <div class="compose-title">compose.yaml</div>

<<< @/public/downloads/compose.yaml

</div>

## 启动项目 {#run}

默认只允许本机访问。要用手机或另一台电脑管理，先[设管理口令和局域网地址](#lan)。低配 NAS 先开[低占用模式](#low-cpu)。

在容器管理器启动项目，等 `app` 显示健康。用终端时，在配置文件所在目录运行这两条命令。

```sh
docker compose up -d --pull always --wait app
docker compose ps
```

在本机打开 `http://127.0.0.1:8765`，或用设好的 NAS 地址。[登录账号](./login.md)后[排好时间](./week.md)。保持 NAS 和容器在线，到点才会连接游戏。

## 2 核 3G 的低占用设置 {#low-cpu}

先用一个账号，并发设为 1。启动前在 `compose.yaml` 同目录的 `.env` 里加一行，或在 NAS 项目里设同名环境变量。

```ini
CLOUD_NTE_OCR_PROFILE=low_cpu
```

- 默认是 `balanced`。改成 `low_cpu` 后，文字识别只用一个线程。启动后到「系统设置 → 环境与诊断」确认 OCR 为「低占用」。
- 在「系统设置 → 存储与 AI」关掉「保存游戏录像」，点「保存全局设置」。保留 `shm_size: 2gb`。[配置里的 2 核、3 GiB 限额](#start)默认没开。
- 给系统和其他应用留些内存。到「任务记录 → 执行详情 → 性能」查峰值。进场慢或容器重启时，先查宿主机内存和容器日志，再调限额。

## 用手机或另一台电脑访问 {#lan}

手机上的 `127.0.0.1` 指向手机自己。以下用 `192.168.1.20` 举例，操作时换成你的 NAS 内网地址。

1. 在 `compose.yaml` 的 `environment` 下给 `CLOUD_NTE_AUTH_PASSWORD` 设独立强口令（至少 8 位），`CLOUD_NTE_AUTH_ENABLED` 留空。
2. 把 `ports` 下的 `"127.0.0.1:8765:8765"` 改成 `"192.168.1.20:8765:8765"`。只允许可信局域网设备访问。
3. 重新部署。手机连同一网络，打开 `http://192.168.1.20:8765`，用管理口令登录。

别把端口、诊断台、含口令的文件或接管链接公开到互联网。跨网络访问请用受保护的 HTTPS 入口。

## 更新和备份 {#update}

先看[本版更新](./index.md#changes)。等排队任务和诊断会话结束，拉取新镜像并重新部署，或在原目录重跑[启动命令](#run)。**沿用原项目名和 `cloud-nte-data` 数据卷。** 备份时先停服务，再复制整个卷。
