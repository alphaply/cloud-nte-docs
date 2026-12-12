# 电脑安装与更新

从 [v0.1.4.28 源码 ZIP](https://github.com/alphaply/cloud-nte-script/archive/refs/tags/v0.1.4.28.zip) 或 [正式版本列表](https://github.com/alphaply/cloud-nte-script/tags) 下载，完整解压到一个可写、方便长期保留的目录。第一次会联网准备 Python、网页、Chrome 和识别模型，先保留启动窗口。

## Windows {#windows}

1. 使用 Windows 64 位系统。打开解压后的项目文件夹，确认能看到 `start.bat` 和 `pyproject.toml`。
2. 双击 `start.bat`，等待终端显示管理页面地址。
3. 如果浏览器没有自动打开，手动输入终端中的地址，通常是 `http://127.0.0.1:8765`。

## Apple Silicon Mac {#mac}

适用于 macOS 14 或更新的 Apple Silicon 设备。在「终端」输入 `cd` 和一个空格，拖入解压目录并回车，然后运行下面的命令。

```sh
sh start.sh
```

Intel Mac 可以使用 [Docker 部署](./docker.md)。

## Linux {#linux}

源码方式适用于 x86_64、glibc 系统。在解压目录用普通用户运行 `sh start.sh`。Debian 或 Ubuntu 首次补装 Chrome 系统库时可能会要求管理员授权。无桌面服务器可优先考虑 Docker。

## 更新已安装的版本

从 v0.1.4.19 起，ZIP 启动入口会自动检查正式版本。保留原来的目录和数据目录，等待任务结束后，再用原启动入口运行。若长时间停在下载阶段，记录卡住的组件名称，查看 [下载问题](./faq.md#downloads)。

在「系统设置 → 环境与监控」核对应用版本和资源状态，再去 [登录并运行](./login.md)。

[项目部署说明](https://github.com/alphaply/cloud-nte-script/blob/v0.1.4.28/docs/deployment.md)
