# Cloud NTE · 云异环助手指南

[官网与使用手册（Netlify）](https://cloudnte.netlify.app/) · [配队模拟器](https://cloudnte.netlify.app/strategies/builder.html) · [助手仓库](https://github.com/alphaply/cloud-nte-script) · [远端清单](https://cloudnte.netlify.app/downloads/manifest.json) · [备用站（GitHub Pages）](https://alphaply.github.io/cloud-nte-docs/)

非官方静态指南。个人电脑看[桌面安装](docs/guide/desktop.md)，常开设备看 [NAS / Docker](docs/guide/docker.md)。站点维护 [27 位角色的 0+1 自动轴](docs/strategies/index.md)、六系环合、[活动日历](docs/calendar/index.md)、分服兑换码、旧版队伍方案、推荐预设和公告。配队和备份合并均在浏览器本地完成。实机标记只对应原基础参数，分段窗口需要实战复核。

## 本地维护

使用 Node.js 22.14+，首次运行 `npm ci`，预览用 `npm run dev`。

VitePress 1.6.4 默认依赖的 Vite 5 无法通过 `npm audit`，因此只对这个版本固定使用 Vite 6.4.6。升级 VitePress 时一并复核 `overrides`、本地预览和双站构建。

| 命令 | 用途 |
| --- | --- |
| `npm test` 或 `npm run check` | 单测、桌面附件、角色与别名、反应、兑换码、预设和公告校验 |
| `npm audit` | 检查锁文件中的依赖，含本地开发和构建工具 |
| `npm run build` | 构建 `dist/nas`，导出十份 JSON，检查页面、站内链接和安装包禁入规则 |
| `npm run build:pages` | 构建 `dist/pages`，默认前缀 `/cloud-nte-docs/`，可设 `DOCS_BASE` |
| `npm run catalog:public` | 生成并校验 `docs/public/downloads/` 下六份目录内容、三份独立数据与清单。开发、构建命令都会先运行 |
| `npm run calendar:sync -- --dry-run` | 联网检查日历。去掉 `--dry-run` 后仅在校验通过且内容改变时更新源文件 |
| `npm run catalog:verify` | 重读对应构建目录，验证版本、时间、条数、UTF-8 长度与 SHA-256 |
| `npm run profiles:check -- ../cloud-nte-script` | 用含 `PresetsCatalog` 和 `NoticesCatalog` 的助手源码和虚拟环境复核。可追加 `dist/pages` 或设置 `PYTHON` |
| `npm run profiles:check -- ../cloud-nte-script-v0.1.5.9 dist/nas --legacy-nas` | 再用旧版源码核对默认四键清单、下载代理与模拟器导出。旧版缺少预设和公告模型，仍需执行上一行的新版检查 |
| `npm run desktop:sync` | 交叉核对 GitHub Release、`desktop-latest.json`、`desktop-SHA256SUMS.txt`，固化标签、提交和九个安装包的直链、大小与 SHA-256。无需下载安装包 |
| `npm run wiki:sync` | 查询[公开图鉴](https://www.ntestation.com/角色)，仅把新角色草稿写到 `dist/wiki-drafts.json`，不自动上线 |

### 更新目录

1. 对照技能页面，补 [图鉴](data/characters.json) 与 [调优](data/profiles.json)。`slug` 用小写 ASCII，页面按 `[slug].paths.js` 自动生成。主输出需有 `as_sub_dps`。新角色使用 `community`，新动作必须等助手支持后再用。`legacy_roles` 和 `version` 只描述旧版内置队伍，不限制 v2 名单。
2. 维护[环合](data/synergies.json)、[分服兑换码](data/codes.json)和[旧方案](data/teams.json)。保留原始大小写、HTTPS 出处、查阅日期与带时区的截止时间，未知填 `null`。`checked` 仅表示公开资料已核对，账号领取状态不进仓库。
3. 修改兑换码、[推荐预设](data/presets.json)或[公告](data/notices.json)后，一并更新 [release.json](data/release.json) 的 `updated_at`。助手换版时核对正式标签、提交、日期和公开 Compose。跑两种构建并提交默认模式生成的公开 JSON。CI 不抓取助手仓库，本地可用新版助手工作树做契约验证。

### 0+1 角色建档

按[建档规范](docs/strategies/authoring.md)核对首发日期、基础调优、自动出招和参考队伍。参考[本期复核记录](design/combat-kits-audit.md)。在 [combat-kits.json](data/combat-kits.json) 编排主副轴，基础时间与定位来自 [profiles.json](data/profiles.json)。[Schema](schemas/combat-kits.schema.json) 用于合并后的引擎记录。只接受按键、间隔、窗口与通常的就绪判定，不允许技能取色。

V2 客户端使用严格的额外字段校验。构建器将每步动作和毫秒参数投影到旧协议允许的标签，并反向解码逐项比对。独立的 `downloads/kits/profiles-v2.json` 提供完整对象，`downloads/combat-kits.json` 可直接作为引擎离线资源。固定路径的 `downloads/profiles-v2.json` 仍能用原版模型解析。新版客户端接入独立文件时应校验批次和数据模型，失败沿用本地档案。使用 `profiles:check` 可比较 1 至 4 人的模拟器导出、开场顺序及环合。

### 国服活动日历

[定时任务](.github/workflows/sync-calendar.yml) 每天北京时间 09:00、21:00 运行，也支持在 main 手动触发。[采集器](lib/calendar-sync.mjs) 用[国服图鉴](https://nte-codex.cloud.run/api/codex)定位版本公告，再从[官网](https://yh.wanmei.com/main.html)的公告列表读取当期维护、活动和前瞻正文。以官网活动段落为准，和图鉴核对版本与 S 级卡池。更新后的开服时间采用预计维护结束时刻，延迟开服以游戏为准。

- [手工配置](data/calendar-manual.json) 维护同名活动的模块绑定、周期锚点与高优先级完整事件。相同 `kind` 和 `name` 的手工事件最后合并。每周一 05:00 重置周本，轨外之境按已知赛期每 14 天推算，未知赛期不借用上一期名称。
- [日历](data/calendar.json) 使用带时区的北京时间。公告截止分钟包括在内。用 `lib/calendar.mjs` 根据当前时间计算状态与剩余时间，避免倒计时引发无意义的定时提交。只在内容改变时刷新 `updated_at`。导出到 `downloads/calendar.json`，不改变战斗与兑换码批次。
- 采集器只从官网公告正文提取单独成行、标注「兑换码」或「礼包码」且同时含字母和数字的 6–24 位串。排除已收录的国服码后，新线索只写入日历的 `code_candidates`，不会改写 [分服兑换码](data/codes.json)。
- 纯字母码、直播码和社群临时码可能漏检。对照[国服 TapTap 官方公告](https://www.taptap.cn/app/714119/topic?type=official)或官方直播原文核实区服、奖励和期限后，直接按[更新目录](#更新目录)的步骤补入 `data/codes.json`，无需等日历同步。
- 连接超时只重试一次。图鉴标记为 `stale` 时，须确认日历源同步成功、国服版本仍有效，且在开放期内的卡池与官网公告一致。HTTP 错误直接报错。
- 上游失败、空数据、[Schema](schemas/calendar.schema.json) 不符、时间倒置、卡池冲突或丢失未到期活动时，任务报错退出，原文件保持不变。只有单测、双站构建和目录比对全部通过，工作流才提交日历源与导出文件。Netlify 由 Git 集成构建。因 [GitHub 的令牌触发规则](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)，推送后显式触发 Pages 工作流。仓库需允许 Actions 写入 main 并触发工作流。

### 四键兼容与六键灰度

**默认 `CATALOG_EXTENDED=0`。共享站点和旧 NAS 继续使用四键清单。** `v0.1.5.9` 及更早版本会在读取最低版本之前拒绝未知键，不能靠调高 `min_app_version` 解决。站点生成六份目录内容与三份独立数据，最后生成 `downloads/manifest.json`。更新器代理 `downloads/updater/mirrors.json` 另行维护。

| 清单模式 | `files` 键 | 客户端行为 |
| --- | --- | --- |
| 不设置开关或设为 `0` | `profiles_v2`、`synergies`、`codes`、`strategies_legacy` | 支持的客户端会另取同源 `downloads/presets.json`，失败时使用内置预设 |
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

- [日常方案与时长规划](docs/presets/index.md)、首页示例和站内搜索共用[整周方案](lib/preset-planner.mjs)。零氪和畅玩卡都在周一优先打周本和排球，畅玩卡另开排球时段。两套每天清体力预算 240，周日物流后用一咖舍 1-1 清剩余都市活力。呗果只列入模块参考。
- 保留[九条 schema 2 片段](data/presets.json)和原锚点供旧客户端使用。新版助手按已知片段组合整周方案，排球模式和 1-1 设置由客户端处理。更新整周排班时，和助手的 `weeklyPresets.ts`、`presetMinutes.ts` 逐项核对。
- [预算测试](tests/preset-planner.test.mjs)按时段计一次进场，周一周本加 3 分钟，官网检查不计时。零氪周用时 PC 109.1 分钟、NAS 148.1 分钟。每天领 15 分钟，底仓从 600 分钟起算，用卡期间照领，上限 720 分钟。30 天预算按起始星期计算。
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

安装包仅托管于助手的 [GitHub Releases](https://github.com/alphaply/cloud-nte-script/releases)。**不要把安装包放进本仓库、Netlify 或静态站。**

先发助手 [v1.0.6 Release](https://github.com/alphaply/cloud-nte-script/releases/tag/v1.0.6)，再发文档。[release.json](data/release.json) 的 `version` 是目标标签，`verified` 保存上次核验的正式版。两者不同时，本地按目标版本和平台后缀预览链接，不沿用旧包的大小或摘要。Netlify 正式构建和 Pages 发布流程会拒绝未核验的版本。目录的 `updated_at` 独立于发包日期。

确认正式版已设为 Latest，把预构建 ZIP 和九个桌面包下载到仓库外。实算字节数和 SHA-256，对照 Release、`latest.json`、`SHA256SUMS.txt` 及对应的 `desktop-` 清单，核对包内 `.release_meta.json` 与标签提交。更新 `verified` 的标签、提交、日期和 ZIP 元数据，再跑 `npm run desktop:sync`，逐项比对 [desktop.json](data/desktop.json)。同步[更新说明](docs/guide/index.md#changes)，复跑双站构建，确认预览提示消失后再发布。

下载区直接使用已核对的附件，不在浏览器里查询发布列表。国内加速使用[公开代理清单](docs/public/downloads/updater/mirrors.json)的第一项，GitHub 直连始终保留。更新器使用同一份清单。变更节点时请核对发布附件、校验清单和脚本更新元数据。

从 v1.0.5 起，轻量更新器还支持可选的 `direct_mirrors`。以后接入 R2 自定义域名时，填发布目录的根地址，根目录下应提供 `latest.json` 和 `<标签>/<预构建包名>`。旧版继续读 `mirrors`。目前两站只列原有的两条 GitHub 代理。

## 官网主站与备用站

- **主站 [Netlify](https://cloudnte.netlify.app/)** 按 [netlify.toml](netlify.toml) 独立执行 `npm run build`，发布 `dist/nas` 到根路径 `/`。
- **备用站 [GitHub Pages](https://alphaply.github.io/cloud-nte-docs/)** 的 Source 选 **GitHub Actions**。推到 `main` 时，[工作流](.github/workflows/pages.yml)构建根路径和 `/cloud-nte-docs/` 两套站点，校验目录并逐文件比对 `downloads/`，只发布 `dist/pages`。

助手同步在线资源时，按主站、备用站的顺序填写站点根地址，保留备用站的 `/cloud-nte-docs/` 前缀。两站的 [mirrors.json](docs/public/downloads/updater/mirrors.json) 只列 GitHub 下载代理前缀，请勿将文档站地址写入其中。

## NAS

自行托管手册时，将 `dist/nas/` **内部文件**复制到 NAS 的站点根目录，保留子目录和 `.html` 后缀，不要配置单页应用回退。仓库根目录运行 `docker compose up -d --wait docs` 后可访问 `http://127.0.0.1:18766/`。`DOCS_BIND` 与 `DOCS_PORT` 可调整监听地址和端口。

根目录的 [compose.yaml](compose.yaml) 只托管手册。[Docker 指南](docs/guide/docker.md)通过 VitePress 文件片段直接嵌入[助手部署配置](docs/public/downloads/compose.yaml)。更新时只替换这一份配置，保留原下载路径。测试会核对语法高亮和复制内容，两个构建再分别比对产物。

首页用[本地 SVG](design/cover.md)和[实际界面截图](docs/public/images/product/)。截图在隔离浏览器中加载主仓前端，使用模拟数据「我的账号」和「账号 1」。切勿使用真实会话或提交手机号、UID、验证码、控制链接、口令、数据库或会话记录。

### 角色展示顺序

在[首发批次表](data/character-releases.json)记录国服首次可获取的日期、版本、角色 `slug` 和公告链接。图鉴、配队选人和策略侧栏按日期从新到旧排列，复刻不改日期。同一天的角色共用一条记录，按 `ids` 的顺序展示。保持策略目录与玩家选人顺序独立，不要调整 `profiles.json` 来改变显示顺序。

[公测当天的 15 位角色](https://www.taptap.cn/moment/796593396679445768)均记为 [2026 年 4 月 23 日](https://yh.wanmei.com/news/gamebroad/20260421/261849.html)。首期限定娜娜莉排在这批最前，随后按 S、A 两档保留原有相对顺序，男女主角合用的异能者·零放在最后。小吱可通过「都市大亨」解锁。

### 角色头像

头像取自[异环信息站的公开图鉴](https://www.ntestation.com/角色)和[图鉴数据](https://www.ntestation.com/images/character_data.json)，游戏美术归《异环》权利方所有。根据中文名、稀有度、属性、弧盘类型和[角色名称表](https://www.ntestation.com/角色名称表)核对。黑羽对应「黑羽（角色）」，安魂曲对应 `Requiem_Icon.png`，早雾对应 `Sagiri_Icon.png`。零的两种形象共用一份档案，头像左侧为女主角、右侧为男主角。

新增时用角色 `slug` 命名，将核对过的图标压为 160 × 160 的静态 VP8 WebP，放在 `docs/public/images/characters/`。每张最多 12 KiB，目录最多 250 KiB。将原图 URL 和成品 SHA-256 记入[头像来源表](data/character-avatars.json)，运行 `npm test` 和双站构建。来源表只供维护和校验，不参与客户端目录或配队导出。
