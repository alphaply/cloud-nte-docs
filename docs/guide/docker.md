# 用 Docker 部署到服务器或 NAS

这里部署的是云异环助手。仅托管这份静态手册时，请使用[文档站部署说明](https://github.com/alphaply/cloud-nte-docs#nas)。

## 检查设备

设备需要支持 Linux 容器、`linux/amd64` 以及带 `--wait` 的 Docker Compose v2。ARM 设备需要可用的 amd64 仿真支持。先确认 NAS 的容器管理工具能拉取并运行对应架构的镜像。

## 第一次启动

1. 在 NAS 上创建一个固定目录，保存 <a href="../downloads/compose.yaml" download="compose.yaml">compose.yaml</a>。该文件来自[助手发布标签](https://github.com/alphaply/cloud-nte-script/blob/v0.1.4.28/compose.yaml)，默认跟踪发布镜像的 `latest`。
2. 在该目录打开终端，执行下方命令。使用 NAS 图形界面时，选择以 Compose 文件创建项目。

```sh
docker compose up -d --pull always --wait app
docker compose ps
```

3. 确认状态为 healthy。在宿主机访问 `http://127.0.0.1:8765`。要在手机或另一台电脑上访问，继续下面的步骤。

## 手机从局域网访问

默认只允许宿主机访问。先在 Compose 文件中为 `CLOUD_NTE_AUTH_PASSWORD` 填写自己的管理口令，保留 `CLOUD_NTE_AUTH_ENABLED` 为空。再把端口映射的宿主地址改成 NAS 的实际局域网 IP。

假设 NAS 地址是 `192.168.1.20`，把 `127.0.0.1:8765:8765` 改为 `192.168.1.20:8765:8765`。重新执行启动命令，在同一局域网的手机上打开 `http://192.168.1.20:8765`。

::: warning 保护管理入口
请在自己信任的局域网内使用。避免将控制台、诊断窗口或数据卷直接暴露到公网。改过口令的 Compose 文件请保留在私人设备上。
:::

## 更新与数据保留

任务空闲时在原目录重新执行启动命令，保留原项目名与数据卷。更新后到「系统设置 → 环境与监控」检查应用版本和浏览器，再核对账号与周计划。低功耗 NAS 可以从单并发、低占用 OCR 开始。

[下一步，登录助手](./login.md) · [部署参数与 NAS 性能](https://github.com/alphaply/cloud-nte-script/blob/v0.1.4.28/docs/deployment.md)
