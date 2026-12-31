---
description: 下载 Windows、macOS 或 Linux 桌面版，设置开机自启、迁移旧账号。
---

<script setup>
import DesktopDownload from '../.vitepress/theme/components/DesktopDownload.vue'
import { version } from '../../data/release.json'
import { downloadRoot } from '../../lib/desktop.mjs'

const checksums = downloadRoot(version) + 'desktop-SHA256SUMS.txt'
</script>

# 桌面版下载与安装

<DesktopDownload/>

**要看新版启动和下载进度，请退出旧版，覆盖安装桌面程序，保留用户数据目录。** 羁遇赠礼和警车巡场的修复可在托盘点「检查更新…」获取。[查看本版更新](./index.md#changes)

## 安装和首次启动 {#start}

1. Windows 双击 `.exe`，Mac 打开 `.dmg` 后拖到「应用程序」，Linux 用 `.deb` 或 `.AppImage`。[打开时被拦住？](#packages)
2. 首次启动会联网下载运行环境，建议留出 **3 GiB**。下载失败就点「重新尝试」。
3. 在「游戏账号」点「添加账号 → 保存并登录」，完成官网验证。可以先[试跑一次](./login.md#trial)，再到「执行计划 → 每周排班」[选预设、开定时](./week.md#presets)。

## 关窗后继续跑 {#tray}

- 在 Windows 任务栏右下角或 Mac 菜单栏点 Cloud NTE，勾选「登录时静默启动」。
- 勾选「设置 → 关闭窗口时隐藏到托盘」。关窗后照常跑，双击应用或点「打开主界面」就能回来。
- 退出时选「安全退出」，等任务结束。卡住时再选「强制退出…」。确认后会取消排队任务，中断执行和诊断。已提交的游戏操作无法撤销，重跑前先核对结果。
- **关屏能跑，休眠会停。** 笔记本合盖通常会休眠。长挂要接电、联网并保持唤醒，或[改用 NAS](./docker.md#start)。

## 选安装包与首次放行 {#packages}

「国内加速下载」走第三方镜像，慢时换「GitHub 直连」。中英文 MSI、Mac 应用 ZIP 和 Linux DEB 在「更多格式」里。

用同版的 <a :href="checksums">desktop-SHA256SUMS.txt</a> 核对安装包。**来源不明、校验不符或系统报毒就停止安装。**

### Windows x64 {#windows}

Windows 10 / 11 选 `windows-x64.exe`，按提示安装到当前用户。缺 WebView2 时按提示补装。批量部署可选 MSI。

安装目录和用户名可以用中文，安装目录也可以有空格。运行环境和账号数据默认保存在当前用户的 `AppData` 下。按 `Win + R`，输入 `%LOCALAPPDATA%\CloudNTE` 就能打开。更改安装目录不会移动这些数据。

安装包尚未签名，首次打开可能遇到 [SmartScreen 提醒](https://learn.microsoft.com/windows/apps/package-and-deploy/publish-first-app)。只在确认来源和校验值后点「更多信息 → 仍要运行」。别关系统防护。

### macOS 14 及以上 {#mac}

在「苹果菜单 → 关于本机」看芯片。Apple M 系列选 `macos-arm64.dmg`，Intel 选 `macos-x64.dmg`。把 **Cloud NTE** 拖进「应用程序」再打开。用同架构的 `.app.zip` 时先解压。

应用尚未公证。确认来源可信、校验一致后，macOS 14 可右键选「打开」。[macOS 15 起](https://developer.apple.com/cn/news/?id=saqachfa)先尝试打开一次，再到「系统设置 → 隐私与安全性」找到应用，按 [Apple 指引](https://support.apple.com/zh-cn/guide/mac-help/mh40616/mac)点「仍要打开」。

::: details 熟悉终端且已核对来源和校验值？
仅当应用确实位于下列路径、问题仅为下载隔离标记时，可单独移除这个应用的标记，再双击打开。若提示恶意软件、文件损坏或签名被篡改，请停止操作并重新核查来源。

```sh
xattr -d com.apple.quarantine "/Applications/Cloud NTE.app"
```
:::

### Linux x64 {#linux}

Debian / Ubuntu 用软件安装器打开 `linux-x64.deb`。用 `linux-x64.AppImage` 时，先在文件属性里允许执行，再双击打开。AppImage 仍需系统提供浏览器依赖。

部分 GNOME 桌面需要 AppIndicator 扩展才能显示托盘。找不到图标就重新打开应用。无桌面环境或 ARM64 服务器请用 [Docker](./docker.md)。

## 更新和存储 {#storage}

在托盘点「检查更新…」。助手会等任务、诊断和签到结束，再更新脚本并重启服务。轻量更新不会替换桌面程序和启动器。

启动时，进度条下方会显示下载来源、已下载大小和最近 2 秒的网速。换源后会从头下载，整体进度条不会回退。展开「启动详情」可查看换源原因。[下载一直没动？](./faq.md#downloads)

| 位置 | 保存内容 |
| --- | --- |
| 应用安装目录 | 桌面程序和启动器，随安装包更换 |
| 用户目录下的 `runtime` | Python、浏览器、识别模型和脚本。脚本更新只替换 `runtime/app` 内受管文件 |
| 用户数据目录，初始为 `data` | 账号、凭据、登录状态、排班、设置和任务记录。备份时复制整个当前数据目录 |

::: details 用户目录和启动日志在哪里？
| 系统 | 默认用户目录 |
| --- | --- |
| Windows | `%LOCALAPPDATA%\CloudNTE` |
| macOS | `~/Library/Application Support/CloudNTE` |
| Linux | `$XDG_DATA_HOME/cloud-nte`，通常为 `~/.local/share/cloud-nte` |

启动失败时展开「启动详情」或点「打开日志」。进入工作台后也可用托盘「设置 → 查看启动日志」，文件位于 `data/logs/desktop.log`。
:::

### 存储与缓存清理 {#cleanup}

先导出要留的录像和日志。等排队、运行、诊断和签到都结束，在「系统设置 → 存储与 AI → 存储与缓存管理」点「刷新」。

1. 勾选「诊断截图、日志与录像」或「下载与依赖缓存」。清缓存会保留在用的 Python、浏览器、识别模型和回滚备份。缺的包会按需重下。
2. 单独勾选「历史运行记录」会删除已结束任务的详情和普通日志，**无法撤销**。账号、登录状态、排班、密钥和防重复执行记录会保留。
3. 点「预览清理」，核对类别、文件数和空间，再点「确认清理」。超过 5 分钟或文件有变化就要重新预览。

缩短录像、截图和日志的保留天数也会影响旧记录，先备份再点「保存全局设置」。

## 从旧版迁移 .data {#migrate}

1. 在原电脑、原系统用户下避开排班时间，等任务结束，退出旧服务、诊断台和相关浏览器。确认旧版 `.data` 有 `cloud-nte.db` 和 `profiles/`，备份整个目录。若设置过 `CLOUD_NTE_DATA_DIR`，先取消覆写并重启桌面应用。
2. 打开桌面应用，等工作台就绪。在托盘选择「设置 → 导入已有 .data…」，选中旧版的 **`.data` 文件夹本身**，核对路径后点「复制并切换」。Mac 的文件选择窗口可按 `Command + Shift + .` 显示隐藏文件。
3. 副本通过自检后，核对账号、云时长、时区和「定时总览」。**已启用的定时会恢复**，不要再同时运行旧版。凭据过期时需要重新登录。

导入后使用新副本 `data-随机标识`。原有两份数据都保留，账号库不会合并。旧截图、录像和 `.env` 不会复制。先留够空间，别上传含凭据的备份。

如所用版本没有导入菜单，可在启动前把 `CLOUD_NTE_DATA_DIR` 设为完整副本的绝对路径。不要放进 `runtime` 或浏览器缓存目录。遇到问题先[检查日志和数据路径](./faq.md#data)，保留备份。
