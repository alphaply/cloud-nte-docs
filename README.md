# Cloud NTE · 云异环助手指南

[打开文档站](https://alphaply.github.io/cloud-nte-docs/) · [助手主项目](https://github.com/alphaply/cloud-nte-script) · [兑换码数据](data/codes.json) · [角色策略](docs/strategies/index.md)

这是面向 Cloud NTE 用户的教程站。[配队教程](https://alphaply.github.io/cloud-nte-docs/strategies/) 解释队伍编号、轮换和技能顺序。[策略档案生成页](https://alphaply.github.io/cloud-nte-docs/strategies/builder.html) 在浏览器内合并已有角色配置，下载可在助手中导入的 JSON。原文件留在本机。搜索索引、插画、示例截图、图标和 Compose 下载随站点发布。

内置参数来自对应助手版本。两种主输出方案是基于内置数据的教学调整，维护在 [data/teams.json](data/teams.json)。CI 会用助手的 ProfilePack 校验生成的三套档案，实际战斗表现需要针对队伍另外验证。

构建时会从同一份数据生成供助手按需读取的 [策略目录](https://alphaply.github.io/cloud-nte-docs/downloads/strategies.json)。目录包括格式版本、内置资源版本、方案说明和参数改动。使用助手本地的角色参数作为基准，单个目录最多 32 KiB。换版时可把 `dist/nas/downloads/strategies.json` 同步到助手的 `frontend/src/strategyCatalog.json`，供离线使用。

## 本地维护

使用 Node.js 22.14 及以上版本。首次拉取执行 `npm ci`，再运行 `npm run dev`。普通文档更新仅需此仓库。

| 命令 | 用途 |
| --- | --- |
| `npm run check` | 检查区服、大小写重复、来源链接、截止时区与角色索引 |
| `npm run build` | 在 `dist/nas` 构建域名根路径站点，校验文件与内部链接 |
| `npm run build:pages` | 在 `dist/pages` 构建带 `/cloud-nte-docs/` 前缀的版本 |
| `npm run profiles:check` | 用助手对应提交的模型核对内置档案及下载文件 |

### 兑换码

编辑 [data/codes.json](data/codes.json)。保留原始大小写，每个区服单独一行记录。同一码在两服有不同截止时间时应分别核实。来源用可直接打开的 HTTPS 页面。记录本次查阅日期，`expires_at` 填完整的 ISO 8601 时间与时区，未知时填 `null`。

`checked` 表示资料已交叉核对，`unconfirmed` 表示来源单一或条件不明。两者都不代表实机试兑。到期后页面会按访客设备时间归档。新增兑换码需要维护数据并发布，不会自动抓取外站。

### 版本与角色策略

[data/release.json](data/release.json) 固定助手正式版本与提交。更新时核对标签和提交，校对教程、相关链接及下载文件。CI 从公开的助手仓库获取指定提交，只读取角色模型、基础校验、内置参数和发布的 Compose 文件，不读取本地账号目录。

若助手仓库位于相邻的 `cloud-nte-script` 目录，脚本默认使用它的 Python 虚拟环境。也可用安装了 Pydantic 2 和 APScheduler 3 的 Python 3.12 环境，并设置 `PYTHON`。要重新生成快照，执行 `node scripts/profiles.mjs ../cloud-nte-script --write`，再检查 [data/characters.json](data/characters.json) 与 [data/profiles.json](data/profiles.json) 是否一致。编辑文字和角色字段分开维护。

## GitHub Pages

推送到 `main` 后，[工作流](.github/workflows/pages.yml) 会检查数据、核验角色参数、构建项目子路径并上传静态产物。Pages 的 Source 选 GitHub Actions。域名或仓库子路径变化时用 `DOCS_BASE` 设置以斜杠开头和结尾的路径，重新构建并检查深层链接。

参考 [GitHub Pages 自定义工作流](https://docs.github.com/zh/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) 与 [VitePress 部署文档](https://vitepress.dev/zh/guide/deploy)。

## NAS

单独托管文档时，运行 `npm run build`，将 **dist/nas 目录内的文件** 上传至 NAS 静态站点根目录，保留文件夹层级。默认首页为 `index.html`，无需服务端路由回退。适用于独立域名根路径。

在本地验证时，构建后运行 `docker compose up -d --wait docs`，浏览器访问 `http://127.0.0.1:18766/`。Compose 只读挂载静态文件。局域网使用时可将 `DOCS_BIND` 设为 NAS 的局域网 IP，`DOCS_PORT` 可调整端口。此处的 [compose.yaml](compose.yaml) 只托管手册，站内[助手安装文件](docs/public/downloads/compose.yaml) 部署的是助手服务。

## 公开内容范围

请勿提交账号截图、验证码、控制链接、镜像凭据、运行录像、数据库、会话记录或带口令的 Compose 文件。当前界面图使用隔离演示账号，封面为[原创生成插画](design/cover.md)。站点为非官方社区文档，游戏数据和奖励请以对应区服为准。
