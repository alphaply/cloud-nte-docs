# 0+1 建档规范

按国服零觉醒、一张专武的首档效果排连招。没有专武就用图鉴首选的一张弧盘。先查开场能量、回能条件、技能重置和有效期。高觉醒、额外层数和特殊装备只写进复核记录。

## 页面写什么

1. 在 `data/character-releases.json` 登记国服首发日期、版本和来源。复刻不改日期。
2. 在 `data/characters.json` 填名称、唯一标识、属性、评级和弧盘类型。用一句话写清怎么出招，再补操作细节、超时处理和三名参考队友的标识。配队和环合由模拟器计算。
3. 对照[国服图鉴](https://nte-codex.cloud.run/)和[官方公告](https://yh.wanmei.com/news/gamebroad/index.html)，把技能、首档弧盘和核对结果记到 `design/combat-kits-audit.md`。未经实机复核的基础参数标为 `community`。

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

只按顺序、计时、就绪和冷却出招。等待时可以穿插普攻。不要按图标颜色或高亮跳步，也不要猜层数、代选轮盘或用按键次数推算命中。缺档案就用通用策略，队伍不满时只按现有角色算环合。

## 发布与兼容

共享站点用四键清单，旧版遇到多余字段会拒绝整批更新。三份文件由构建程序一起生成。

- `downloads/profiles-v2.json` 保留 `burst_macro`、`heavy_attack` 和原标签。新增的 `kit_0_1` 和分步标签不影响旧版解析。
- `downloads/kits/profiles-v2.json` 与清单同版本，另含 `baseline` 和每人的 `combat_kit`。接入前核对版本和原档案，别混用不同批次。
- `downloads/combat-kits.json` 是 `CombatKit` 数组，供 Script 生成离线资源。

后两份不进清单。v1.0.3 仍通过 `downloads/profiles-v2.json` 同步角色档案，分段连招需要引擎支持。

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
