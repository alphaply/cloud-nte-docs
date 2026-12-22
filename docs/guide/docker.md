# Docker 与 NAS

适用于支持 `linux/amd64` 或 `linux/arm64` 的设备。需要 Docker Compose v2。

1. 在固定目录保存 <a href="../downloads/compose.yaml" download="compose.yaml">助手 compose.yaml</a>。默认自动选择架构，使用 `latest` 镜像。
2. 在这个目录启动，等 `docker compose ps` 显示健康。
3. 宿主机打开 `http://127.0.0.1:8765`，然后[添加账号](./login.md)。

```sh
docker compose up -d --pull always --wait app
docker compose ps
```

## 手机访问

| 设置 | 示例 |
| --- | --- |
| 先设管理口令 | 填写 `CLOUD_NTE_AUTH_PASSWORD`，至少 8 位，启用项留空 |
| 改宿主机地址 | 把端口映射改为 `192.168.1.20:8765:8765`，替换成你的 NAS 地址 |
| 重新执行启动命令 | 手机连同一可信网络，打开 `http://192.168.1.20:8765` |

不要公开管理端口、诊断台或带口令的文件。更新时等任务结束，保留原项目名与数据卷，在原目录重跑上面的命令。
