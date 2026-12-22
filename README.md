# Cloud NTE · 云异环助手指南

[使用手册](https://alphaply.github.io/cloud-nte-docs/) · [配队模拟器](https://alphaply.github.io/cloud-nte-docs/strategies/builder.html) · [助手仓库](https://github.com/alphaply/cloud-nte-script) · [远端清单](https://alphaply.github.io/cloud-nte-docs/downloads/manifest.json)

非官方静态指南。维护 27 位角色、六系环合、分服兑换码和旧版队伍方案。配队和备份合并均在浏览器本地完成。实机标记只对应原基础参数，社区策略、主副输出变体和时间轴不是实测伤害排名。

## 本地维护

使用 Node.js 22.14+，首次运行 `npm ci`，预览用 `npm run dev`。

| 命令 | 用途 |
| --- | --- |
| `npm run check` | 单测、角色与别名、出招范围、反应配方、兑换码和快照校验 |
| `npm run build` | 构建 `dist/nas`，导出五份 JSON，检查页面与站内链接 |
| `npm run build:pages` | 构建 `dist/pages`，默认前缀 `/cloud-nte-docs/`，可设 `DOCS_BASE` |
| `npm run catalog:verify` | 重读对应构建目录，验证版本、时间、条数、UTF-8 长度与 SHA-256 |
| `npm run profiles:check -- ../cloud-nte-script` | 根路径构建后，用助手源码和虚拟环境做契约复核。可追加 `dist/pages` 或设置 `PYTHON` |
| `npm run wiki:sync` | 查询[公开图鉴](https://www.ntestation.com/角色)，仅把新角色草稿写到 `dist/wiki-drafts.json`，不自动上线 |

### 更新目录

1. 对照技能页面，补 [图鉴](data/characters.json) 与 [调优](data/profiles.json)。`slug` 用小写 ASCII，页面按 `[slug].paths.js` 自动生成。主输出需有 `as_sub_dps`。新角色使用 `community`，新动作必须等助手支持后再用。`legacy_roles` 和 `version` 只描述旧版内置队伍，不限制 v2 名单。
2. 维护[环合](data/synergies.json)、[分服兑换码](data/codes.json)和[旧方案](data/teams.json)。保留原始大小写、HTTPS 出处、查阅日期与带时区的截止时间，未知填 `null`。`checked` 仅表示公开资料已核对，账号领取状态不进仓库。
3. 修改 [release.json](data/release.json) 的 `updated_at`。助手换版时核对正式标签、提交、日期和公开 Compose。依次跑检查与两种构建，再用含 `core/catalog_schema.py` 的助手工作树验证。CI 不抓取助手仓库，也不依赖四人档案哈希。

`downloads/manifest.json` 最后生成，按内容计算批次版本。目录包含 `profiles-v2.json`、`synergies.json`、`codes.json`，及只对内置角色打补丁的 schema 1 `strategies.json`。Python 复核使用助手 `RemoteManifest`、`verify_bytes` 和三个 v2 模型；旧目录单独验证 `RoleTuning` 和 `ProfilePack`。手工发布也请整批上传，清单放最后，勿改编码或换行。

## GitHub Pages 与 CNB 镜像

GitHub Pages 的 Source 选 **GitHub Actions**。推到 `main` 时[工作流](.github/workflows/pages.yml)构建两套静态站并校验目录一致性。CNB 与 Pages 独立发布，不配镜像也能正常发布 Pages。

### 三步开启 CNB

1. 在 CNB 新建分发仓库，专留 `docs-dist` 分支给 CI（首次自动创建）。创建仅对此仓库有推送权限的令牌。
2. 在 GitHub **Settings → Secrets and variables → Actions** 添加 `CNB_REPO_URL`（如 `https://cnb.cool/group/repo.git`，不含凭据）与 `CNB_TOKEN`。任一缺失会跳过镜像。
3. 推送 `main` 或手动在 `main` 运行工作流。检查 CNB 的 `docs-dist` 根目录有 `index.html` 和 `downloads/manifest.json`。将该分支接入静态托管，配置助手使用可直接返回这五份 JSON 的 HTTPS 根地址，先测连通性。

镜像只推 `dist/nas` 内容，不强推、不改默认源码分支。**CNB Git 仓库地址不是静态站地址**；公开访问、跨域、网络延迟和备案要求以所选托管区域、域名与服务商为准。

## NAS

将 `dist/nas/` **内部文件**复制到 NAS、EdgeOne 全球区或 Cloudflare Pages 的站点根目录，保留子目录和 `.html` 后缀，不要配置单页应用回退。仓库根目录运行 `docker compose up -d --wait docs` 后可访问 `http://127.0.0.1:18766/`。`DOCS_BIND` 与 `DOCS_PORT` 可调整监听地址和端口。

根目录的 [compose.yaml](compose.yaml) 只托管手册，站内[下载文件](docs/public/downloads/compose.yaml)部署助手。演示图来自助手公开文档及隔离示例，首页用[本地 SVG](design/cover.md)。请勿提交私人账号截图、验证码、控制链接、口令、数据库或会话记录。
