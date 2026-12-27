# 国服 1.6 · 0+1 出招复核

2026-12-27 对照[国服图鉴](https://nte-codex.cloud.run/api/codex)的技能、觉醒与首选弧盘首档效果，逐人检查技能接口和弧盘条目。下表记录对按键时机的影响。没有独占专武的角色使用图鉴首选一张作参考。角色页面只展示自动操作，所有间隔以 [combat-kits.json](../data/combat-kits.json) 为准。

以 Script 基线 `27bac8c` 的阶段为起点，去除变色、高亮、资源跳步条件，原有普通就绪等待转为最短间隔。当前结论来自资料和离线解析，没有连接游戏账号测定帧数或伤害。

| 角色与技能 | 核对的弧盘 | 对自动轴的影响 |
| --- | --- | --- |
| [妮夏](https://nte-codex.cloud.run/api/character/nitsa/live-skills) | [e8=Q#](https://www.ntestation.com/e8%3DQ%23) | 心灵伤害触发暴伤增益，专武不补开场思绪。首觉起手不进主轴。 |
| [残虹](https://nte-codex.cloud.run/api/character/zankou/live-skills) | [噬心诡刃](https://www.ntestation.com/%E5%99%AC%E5%BF%83%E8%AF%A1%E5%88%83) | 咒伤叠暴伤，幻境内继续普攻。没有觉醒直启或免费裸 Q。 |
| [黑羽](https://nte-codex.cloud.run/api/character/blackbird/live-skills) | [罪与罚](https://www.ntestation.com/%E7%BD%AA%E4%B8%8E%E7%BD%9A) | 开 Q 后全队暴伤提升 15 秒。两源对自身额外增幅有差异，开场与收招不据此改动。 |
| [真红](https://nte-codex.cloud.run/api/character/shinku/live-skills) | [穿过胭红蜃景](https://www.ntestation.com/%E7%A9%BF%E8%BF%87%E8%83%AD%E7%BA%A2%E8%9C%83%E6%99%AF) | 专武在 Q 后增光伤和穿防，仍须先攒斗志。后半段按就绪尝试处决。 |
| [明音凛](https://nte-codex.cloud.run/api/character/akane-rin/live-skills) | [月的对跖点](https://www.ntestation.com/%E6%9C%88%E7%9A%84%E5%AF%B9%E8%B7%96%E7%82%B9) | E 后普攻与相伤增益持续 15 秒，保留起手 E 及其间普攻。 |
| [曳尔沐](https://nte-codex.cloud.run/api/character/elyms/live-skills) | [静候彩铃](https://www.ntestation.com/%E9%9D%99%E5%80%99%E5%BD%A9%E9%93%83) | 入战直接触发两项增益。之后用 E 续光抗穿透，Q 后三次追加攻击可续无视防御。 |
| [伊洛伊](https://nte-codex.cloud.run/api/character/iroi/live-skills) | [错误的门](https://www.ntestation.com/%E9%94%99%E8%AF%AF%E7%9A%84%E9%97%A8) | 造成治疗后其他队员获 20 秒通用增伤，先短 E，避免长按进入退行。 |
| [安魂曲](https://nte-codex.cloud.run/api/character/lacrimosa/live-skills) | [最后一朵玫瑰](https://www.ntestation.com/%E6%9C%80%E5%90%8E%E4%B8%80%E6%9C%B5%E7%8E%AB%E7%91%B0) | E 可立即获得十层暗棘，持续伤害续层。保持短 E，避开复制选择。 |
| [浔](https://nte-codex.cloud.run/api/character/hotori/live-skills) | [行进于时间之外](https://www.ntestation.com/%E8%A1%8C%E8%BF%9B%E4%BA%8E%E6%97%B6%E9%97%B4%E4%B9%8B%E5%A4%96) | E 开荒时迷宫并清空旧层，队友 E 或援护积荒时，Q 消耗。满表优先回放。 |
| [娜娜莉](https://nte-codex.cloud.run/api/character/nanally/live-skills) | [预备备](https://www.ntestation.com/%E9%A2%84%E5%A4%87%E5%A4%87) | E、Q 各触发普攻和闪反增伤，十五秒内可叠两次。调弧留给手动。 |
| [九原](https://nte-codex.cloud.run/api/character/jiuyuan/live-skills) | [现实避难所](https://www.ntestation.com/%E7%8E%B0%E5%AE%9E%E9%81%BF%E9%9A%BE%E6%89%80) | Q 后六秒提高附着物增伤。先缔约连射，再作清算。 |
| [早雾](https://nte-codex.cloud.run/api/character/sakiri/live-skills) | [好狗狗走四方](https://www.ntestation.com/%E5%A5%BD%E7%8B%97%E7%8B%97%E8%B5%B0%E5%9B%9B%E6%96%B9) | 充能效率提高 18%，Q 后全队加攻 20 秒。控制成功才有额外加成。 |
| [哈索尔](https://nte-codex.cloud.run/api/character/hathor/live-skills) | [焰魂狂飙](https://www.ntestation.com/%E7%84%B0%E9%AD%82%E7%8B%82%E9%A3%99) | Q 后十秒强化 E 与 Q，后续 E 还能提高变轨伤害。先积闪送再连按。 |
| [哈尼娅](https://nte-codex.cloud.run/api/character/haniel/live-skills) | [引爆全场](https://www.ntestation.com/%E5%BC%95%E7%88%86%E5%85%A8%E5%9C%BA) | 后台提升前场攻击力，上场会清掉该效果。短轴后交接。 |
| [Exe](https://nte-codex.cloud.run/api/character/exe/live-skills) | [虚线彼方](https://www.ntestation.com/%E8%99%9A%E7%BA%BF%E5%BD%BC%E6%96%B9) | 暗伤叠加召唤物增伤。残像缩短 E 冷却来自角色被动，不靠武器固定减秒。 |
| [异能者·零](https://nte-codex.cloud.run/api/character/zero/live-skills) | [倾世之雨](https://www.ntestation.com/%E5%80%BE%E4%B8%96%E4%B9%8B%E9%9B%A8) | E 后提高环合强度 15 秒，E 和 Q 的光伤均受益。留出连斩及炮击时间。 |
| [达芙蒂尔](https://nte-codex.cloud.run/api/character/daffodill/live-skills) | [漆黑青春妄想](https://www.ntestation.com/%E6%BC%86%E9%BB%91%E9%9D%92%E6%98%A5%E5%A6%84%E6%83%B3) | 两次队伍援护可解除黑之书锁链，调弧不自动执行。 |
| [卡厄斯](https://nte-codex.cloud.run/api/character/chaos/live-skills) | [众人追寻之物](https://www.ntestation.com/%E4%BC%97%E4%BA%BA%E8%BF%BD%E5%AF%BB%E4%B9%8B%E7%89%A9) | E 或 Q 刷新暴伤增益，持续 20 秒。满罪状条件不变。 |
| [灵可](https://nte-codex.cloud.run/api/character/linko/live-skills) | [远行者之声](https://www.ntestation.com/%E8%BF%9C%E8%A1%8C%E8%80%85%E4%B9%8B%E5%A3%B0) | 援护增幅 Q 的窗口只有三秒，缺少可靠轮盘选择时不为堆层触发 E。 |
| [法帝娅](https://nte-codex.cloud.run/api/character/fadia/live-skills) | [永恒圆舞曲](https://www.ntestation.com/%E6%B0%B8%E6%81%92%E5%9C%86%E8%88%9E%E6%9B%B2) | 提高生命值，Q 后十秒增心灵伤害。优先完成回血和追击。 |
| [白藏](https://nte-codex.cloud.run/api/character/baicang/live-skills) | [茶花会](https://www.ntestation.com/%E8%8C%B6%E8%8A%B1%E4%BC%9A) | 非受击失血触发短时暴伤。主动扣血调弧不加入自动轴。 |
| [小吱](https://nte-codex.cloud.run/api/character/chiz/live-skills) | [思考喵](https://www.ntestation.com/%E6%80%9D%E8%80%83%E5%96%B5) | 按持有方斯提高光伤，不改变充能、技能输入或开场。 |
| [阿德勒](https://nte-codex.cloud.run/api/character/adler/live-skills) | [勿忘伞](https://www.ntestation.com/%E5%8B%BF%E5%BF%98%E4%BC%9E) | 高于半血可强化护盾。程序不等待满业或高血量再施盾。 |
| [埃德嘉](https://nte-codex.cloud.run/api/character/edgar/live-skills) | [扭曲之城的呼唤](https://www.ntestation.com/%E6%89%AD%E6%9B%B2%E4%B9%8B%E5%9F%8E%E7%9A%84%E5%91%BC%E5%94%A4) | E 后十秒提高治疗效率，保持先 E 后 Q 的顺序。 |
| [海月](https://nte-codex.cloud.run/api/character/aurelia/live-skills) | [银河暂留](https://www.ntestation.com/%E9%93%B6%E6%B2%B3%E6%9A%82%E7%95%99) | 魂伤命中能叠暴伤，持续五秒。两组连音保持命中。 |
| [翳](https://nte-codex.cloud.run/api/character/skia/live-skills) | [好狗狗走四方](https://www.ntestation.com/%E5%A5%BD%E7%8B%97%E7%8B%97%E8%B5%B0%E5%9B%9B%E6%96%B9) | 参考盘提高充能效率 18%，Q 给队友加攻。同名增益不叠加，不预设控制成功。 |
| [薄荷](https://nte-codex.cloud.run/api/character/mint/live-skills) | [最后一朵玫瑰](https://www.ntestation.com/%E6%9C%80%E5%90%8E%E4%B8%80%E6%9C%B5%E7%8E%AB%E7%91%B0) | 参考盘 E 后即得暗棘，先 E 再输出，不等待持续伤害攒层。 |
