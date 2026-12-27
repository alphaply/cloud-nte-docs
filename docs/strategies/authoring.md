# 0+1 建档规范

助手以国服零觉醒、一张对应专武的首档效果为基准。没有独占专武时，记录图鉴首选的单张参考弧盘。先核对开场能量、回能触发条件、技能重置和有效期，再确定操作顺序。高觉醒直启、额外层数和特殊装备分支只记在复核记录里。

## 页面写什么

1. 在 `data/character-releases.json` 登记首次开放日期、版本和国服来源。复刻不改日期。角色库、选择器和侧边栏共用首发倒序。
2. 在 `data/characters.json` 维护名称、唯一标识、属性、评级与弧盘类型。用一句话概括程序的行为，补充自动操作、超时处理和三名参考队友的标识。配队和环合由模拟器计算。
3. 对照[国服图鉴](https://nte-codex.cloud.run/)与[官方公告](https://yh.wanmei.com/news/gamebroad/index.html)，把角色技能、首档弧盘与核对结论写入仓库的 `design/combat-kits-audit.md`。页面只介绍程序操作。未经实机复核的基础参数使用 `community` 标记。

## 程序怎么读

在 `data/profiles.json` 维护旧版调优、别名、OCR 纠错与定位变体。在 `data/combat-kits.json` 只写一次分段连招。角色名与定位要一致，`codex_id` 对应图鉴接口。主轴放在 `moves`，确有短轴时另填 `sub_moves`。以下是残虹的中间两步，前面已完成起手重击和第一次 E。

```json
[
  {"action":"a","label":"幻境普攻","count":3},
  {"action":"e","label":"E · 灭","from_e":true,"minimum":5.4,"timeout":7.9,"required":true}
]
```

| 字段 | 执行约定 |
| --- | --- |
| `action` | `a` 点按普攻，`heavy` 长按普攻 Z，`e` 变轨，`q` 首次终结，`follow_q` 同一轮内的后续终结 |
| `count`、`hold_ms` | 只有普攻填次数，重击必填 10 至 2,000 毫秒。E 和 Q 可覆盖基础按住时长 |
| `minimum`、`timeout` | 以秒计。默认从上一步完成计时，`from_e` 改为从首次 E 计时。普攻至少达到次数和时长再转下一步 |
| `protect`、`stance` | 保护期内暂缓普通换人。形态时间剩余时可衔接普攻。紧急闪避、救援优先 |
| `after_q`、`q_min`、`q_max` | 首次 Q 发出后才进入依赖阶段。后续 Q 都从首段计时，须有有限的最早与截止时间，等待新画面并检查就绪 |
| `when_q_dark` | 仅当 Q 未发出且常规就绪判定为否时走这一支，用于缺能补招 |
| `required` | 必需步骤超时则中止本轮，其他步骤可跳过。没有就绪信号或仍在冷却时不按技能 |

只依赖顺序、计时、常规就绪与冷却。不要引入图标颜色、高亮跳步、猜测层数或轮盘选择。等待时可以穿插普攻。发键次数无法证明命中，时长均为调度预算。新角色没有匹配档案时走通用策略，1、2、3 人队只排现有队员，不为补位虚构环合。

## 发布与兼容

共享站点始终使用四键清单。旧版对额外字段会拒绝整批，所以由构建程序自动生成以下三个视图，禁止各写一份。

- `downloads/profiles-v2.json` 保留旧结构，包括 `burst_macro`、`heavy_attack` 和原标签。新增的 `kit_0_1` 与每一步的标签为机器读取保留，不改变旧版基础参数的解析方式。
- `downloads/kits/profiles-v2.json` 与清单同版本，另含 `baseline` 和每人的 `combat_kit`。新版接入前先检验版本与原档案，避免跨批混用。
- `downloads/combat-kits.json` 是可直接交给 Script 的 `CombatKit` 记录数组，可生成离线内置资源。后两个文件均不加入清单。已发布的 v1.0.0 继续使用原同步模型，分段执行需要支持该能力的战斗引擎。

::: details V2 标签如何还原
`km` 是主轴，`ks` 是副轴。每步的序号从 1 开始，后接动作与下划线分隔的参数。例子 `km2_heavy_h590` 表示第二步长按普攻 590 毫秒。标签内时间统一为整数毫秒，原始 JSON 中仅 `hold_ms` 使用毫秒。

| 记号 | 字段 |
| --- | --- |
| n、h | count、hold_ms |
| m、t、p、s | minimum、timeout、protect、stance |
| l、u | q_min、q_max |
| e、q、r、d | from_e、after_q、required、when_q_dark，出现即为真 |

构建时用 `lib/kits.mjs` 双向核对每个动作与参数，保留原标签后总数最多 32，每个最长 40 字符。不能截掉超限步骤或加入未经支持的新指令。
:::

## 新角色核验

- 头像存为 `docs/public/images/characters/<slug>.webp`，160 × 160、不透明 VP8、每张至多 12 KiB、目录至多 250 KiB。来源和 SHA-256 记入 `data/character-avatars.json`。不提交原图。
- 运行 `npm test` 检查 JSON Schema、禁用键、变体、时间窗口与标签还原。再执行 `npm run build` 和 `npm run build:pages`，比较两份下载目录。
- 保持 `CATALOG_EXTENDED=0`。分别运行 `npm run profiles:check -- <旧版源码> dist/nas --legacy-nas` 与 `npm run profiles:check -- <新版源码> dist/nas`。复核四键、文件摘要、模拟器导出与分段动作模型。
- 用[模拟器](./builder.md)检查单人、缺位与多人队伍，确认主副输出切换和关键阶段超时。再用[在线同步](./settings.md)检查测试环境的目录版本。
