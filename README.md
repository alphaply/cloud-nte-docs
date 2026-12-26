# Cloud NTE · 云异环助手指南

[使用手册](https://alphaply.github.io/cloud-nte-docs/) · [配队模拟器](https://alphaply.github.io/cloud-nte-docs/strategies/builder.html) · [助手仓库](https://github.com/alphaply/cloud-nte-script) · [远端清单](https://alphaply.github.io/cloud-nte-docs/downloads/manifest.json)

非官方静态指南。个人电脑看[桌面安装](docs/guide/desktop.md)，常开设备看 [NAS / Docker](docs/guide/docker.md)。站点维护 27 位角色、六系环合、分服兑换码、旧版队伍方案、推荐预设和公告。配队和备份合并均在浏览器本地完成。实机标记只对应原基础参数，社区策略、主副输出变体和时间轴不是实测伤害排名。

## 本地维护

使用 Node.js 22.14+，首次运行 `npm ci`，预览用 `npm run dev`。

| 命令 | 用途 |
| --- | --- |
| `npm test` 或 `npm run check` | 单测、桌面附件、角色与别名、反应、兑换码、预设和公告校验 |
| `npm run build` | 构建 `dist/nas`，导出七份目录 JSON，检查页面、站内链接和安装包禁入规则 |
| `npm run build:pages` | 构建 `dist/pages`，默认前缀 `/cloud-nte-docs/`，可设 `DOCS_BASE` |
| `npm run catalog:public` | 从 `data/` 重新生成并校验 `docs/public/downloads/` 下六份内容与清单。开发、构建命令都会先运行 |
| `npm run catalog:verify` | 重读对应构建目录，验证版本、时间、条数、UTF-8 长度与 SHA-256 |
| `npm run profiles:check -- ../cloud-nte-script` | 用含 `PresetsCatalog` 和 `NoticesCatalog` 的助手源码和虚拟环境复核。可追加 `dist/pages` 或设置 `PYTHON` |
| `npm run desktop:sync` | 交叉核对 GitHub Release、`desktop-latest.json`、`desktop-SHA256SUMS.txt`，固化标签、提交和九个安装包的直链、大小与 SHA-256。无需下载安装包 |
| `npm run wiki:sync` | 查询[公开图鉴](https://www.ntestation.com/角色)，仅把新角色草稿写到 `dist/wiki-drafts.json`，不自动上线 |

### 更新目录

1. 对照技能页面，补 [图鉴](data/characters.json) 与 [调优](data/profiles.json)。`slug` 用小写 ASCII，页面按 `[slug].paths.js` 自动生成。主输出需有 `as_sub_dps`。新角色使用 `community`，新动作必须等助手支持后再用。`legacy_roles` 和 `version` 只描述旧版内置队伍，不限制 v2 名单。
2. 维护[环合](data/synergies.json)、[分服兑换码](data/codes.json)和[旧方案](data/teams.json)。保留原始大小写、HTTPS 出处、查阅日期与带时区的截止时间，未知填 `null`。`checked` 仅表示公开资料已核对，账号领取状态不进仓库。
3. 修改[推荐预设](data/presets.json)或[公告](data/notices.json)后，一并更新 [release.json](data/release.json) 的 `updated_at`。助手换版时核对正式标签、提交、日期和公开 Compose。跑两种构建并提交默认模式生成的整批七份公开 JSON。CI 不抓取助手仓库，本地可用新版助手工作树做契约验证。

### 四键兼容与六键灰度

**默认 `CATALOG_EXTENDED=0`。共享站点和旧 NAS 继续使用四键清单。** `v0.1.5.9` 及更早版本会在读取最低版本之前拒绝未知键，不能靠调高 `min_app_version` 解决。站点总是生成六份内容，最后生成 `downloads/manifest.json`。`downloads/updater/mirrors.json` 使用独立协议，不在七份文件中。

| 清单模式 | `files` 键 | 客户端行为 |
| --- | --- | --- |
| 不设置开关或设为 `0` | `profiles_v2`、`synergies`、`codes`、`strategies_legacy` | 不请求预设与公告，新客户端可使用内置预设 |
| 显式设置 `1` | 原四键加 `presets`、`notices` | 新客户端在同一批次校验六份内容，失败保留上次完整快照 |

非 `0` / `1` 的值会使构建失败。内容、更新时间、最低版本或开关变化都刷新批次号。所有 v2 文件使用同批次的 `version` 和带时区的 `updated_at`。旧版 `strategies.json` 保持 schema 1。字节和摘要按最终 UTF-8 文件计算，含缩进和末尾 LF。兼容模式同样核对未列入清单的两个文件。请整批发布，清单最后写入，不要单独改线上文件或换行。

仅在隔离环境对新版助手试用六键。先确认新版已发布并普及，且共享来源不再需要兼容旧客户端，才正式开启。需要长期兼容时保留共享站点四键，给新版单独配置六键站点。切换或回退均须用相同开关重建并重新验证。以下命令只在本地构建。

```sh
CATALOG_EXTENDED=1 npm run build
CATALOG_EXTENDED=1 npm run catalog:verify
npm run profiles:check -- ../cloud-nte-script

# 验证结束后恢复兼容产物
npm run build
npm run build:pages
npm run catalog:verify
DOCS_BASE=/cloud-nte-docs/ npm run catalog:verify
diff -r dist/nas/downloads dist/pages/downloads
```

### 日常配置与公告

- 编辑源是数组。[校验规则](lib/player-catalog.mjs)和[契约测试](tests/player-catalog.test.mjs)对应助手的 [v2 契约](https://github.com/alphaply/cloud-nte-script/blob/main/docs/contracts/remote-catalog-v2.md)。预设上限 64 KiB、1–24 套。保留同一语义的 ID，按展示顺序排列。星期为 1–7，模块不重复，`cloud_check` 只能放第一项。
- `coffee` 只可设置 `coffee_wait_seconds`（整数 8–180）。`stamina` 只可设置布尔项 `auto_weekly_first`、`prefer_game_cultivation`、`prefer_double_claim` 和整数项 `stamina_budget`、`stamina_reserve`（0–3000）。其他模块省略 `params` 或填 `{}`。账号常用配置会继续生效，严禁下发出价、登录信息、时刻、脚本、文件路径或任意操作。
- 公告上限 32 KiB、0–32 条。无公告时填 `[]`。版本介绍、活动提醒用 `info`，维护等重要事项用 `warning`。开始时刻包含在内，结束时刻不含。可选版本上下界按**脚本版本**数字分段比较，含上下界。不限版本可省略。`guide_path` 仅允许站内相对路径，构建会核对目标页面。正文使用单行纯文本，不要写 HTML。

以下只演示字段，日期和内容不是实际维护通知。发布前请替换为已核实的时间窗，改好数据后更新 `updated_at` 并构建。同步只更新可选方案，不改玩家已保存的时段。

```json
[
  {
    "id": "maintenance-example",
    "level": "warning",
    "title": "示例维护提醒",
    "message": "请将维护期间的自动任务改到开服后。",
    "starts_at": "2026-12-12T18:00:00+08:00",
    "ends_at": "2026-12-13T10:00:00+08:00",
    "min_app_version": "0.1.5.10",
    "max_app_version": null,
    "guide_path": "guide/week.html"
  }
]
```

### 桌面版发布衔接

安装包仅托管于助手的 [GitHub Releases](https://github.com/alphaply/cloud-nte-script/releases)。**不要把安装包放进本仓库、Netlify 或静态站。** 正式发包后运行 `npm run desktop:sync`，复核并提交 [desktop.json](data/desktop.json)。这样即使 GitHub API 在国内不可用，下载页也能用站内元数据拼出直链和[国内镜像](docs/public/downloads/updater/mirrors.json)地址。开关 `CATALOG_EXTENDED` 不影响下载。

脚本标签和桌面版本独立。优先正式 `v*`，其次仅接受与包版本一致的 `desktop-vX.Y.Z-preview.N` 桌面预发布并明确标注。同步时要求 Windows EXE、中英文 MSI、两种 Mac 架构的 DMG 和应用 ZIP、Linux AppImage 和 DEB 齐全。若发布格式改变，先更新 `lib/desktop.mjs` 和测试。校验失败保留原记录。

打开页面不会访问 GitHub API。主动点「检查新版」时才会查询最近十个版本。若连接失败，可继续使用站内记录的直链和镜像。桌面下载页使用 `gh-proxy.com` 和 `ghproxy.net`，暂时排除预览版连通性检查不通过的 `ghfast.top`，不改动脚本更新器的镜像列表。镜像只用于下载，浏览器可在本机校验所选文件。

## GitHub Pages 与 CNB 镜像

GitHub Pages 的 Source 选 **GitHub Actions**。推到 `main` 时[工作流](.github/workflows/pages.yml)构建两套静态站并校验目录一致性。CNB 与 Pages 独立发布，不配镜像也能正常发布 Pages。

### 三步开启 CNB

1. 在 CNB 新建分发仓库，专留 `docs-dist` 分支给 CI（首次自动创建）。创建仅对此仓库有推送权限的令牌。
2. 在 GitHub **Settings → Secrets and variables → Actions** 添加 `CNB_REPO_URL`（如 `https://cnb.cool/group/repo.git`，不含凭据）与 `CNB_TOKEN`。任一缺失会跳过镜像。
3. 推送 `main` 或手动在 `main` 运行工作流。检查 CNB 的 `docs-dist` 根目录有 `index.html` 和 `downloads/manifest.json`。将该分支接入静态托管，配置助手使用可直接返回这七份 JSON 的 HTTPS 根地址，先测连通性。

镜像只推 `dist/nas` 内容，不强推、不改默认源码分支。**CNB Git 仓库地址不是静态站地址**；公开访问、跨域、网络延迟和备案要求以所选托管区域、域名与服务商为准。

## NAS

将 `dist/nas/` **内部文件**复制到 NAS、EdgeOne 全球区或 Cloudflare Pages 的站点根目录，保留子目录和 `.html` 后缀，不要配置单页应用回退。仓库根目录运行 `docker compose up -d --wait docs` 后可访问 `http://127.0.0.1:18766/`。`DOCS_BIND` 与 `DOCS_PORT` 可调整监听地址和端口。

根目录的 [compose.yaml](compose.yaml) 只托管手册，站内[下载文件](docs/public/downloads/compose.yaml)部署助手。演示图来自助手公开文档及隔离示例，首页用[本地 SVG](design/cover.md)。请勿提交私人账号截图、验证码、控制链接、口令、数据库或会话记录。
