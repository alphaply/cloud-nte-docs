# 电脑安装与更新

1. 在[正式版本列表](https://github.com/alphaply/cloud-nte-script/tags)下载最新版 ZIP，完整解压到固定的可写目录。
2. 按下表启动。首次联网准备 Python、浏览器和识别模型，保留启动窗口。
3. 打开终端显示的地址，通常是 `http://127.0.0.1:8765`，然后[登录助手](./login.md)。

## Windows {#windows}

64 位系统双击 `start.bat`。如果下载被系统阻止，先核实来源，在 ZIP 属性里解除锁定后重新解压。

## Mac {#mac}

Apple Silicon、macOS 14 及以上：打开终端，输入 `cd `，拖入解压目录并回车，再运行 `sh start.sh`。Intel Mac 可用 [Docker](./docker.md)。

## Linux {#linux}

x86_64、glibc 系统：用普通用户在解压目录执行 `sh start.sh`，按提示补装浏览器依赖。

## 更新

等任务结束，用原入口重启即可检查更新。保留原目录和账号数据。卡在下载时先看[排查方法](./faq.md#downloads)。
