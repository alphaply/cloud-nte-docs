import assert from 'node:assert/strict'
import Ajv from 'ajv'
import schema from '../schemas/combat-kits.schema.json' with { type: 'json' }
import { decodeMoves, moveTags } from './kits.mjs'

const validate = new Ajv({ strict:true }).compile(schema)

export function validateKits(kits, profiles) {
  assert(validate(kits), JSON.stringify(validate.errors))
  assert.deepEqual(kits.map(k => k.character).sort(), profiles.map(p => p.character).sort(), '漏建或重复建档')
  assert.equal(new Set(kits.map(k => k.codex_id)).size,kits.length)
  for (const kit of kits) {
    const p = profiles.find(p => p.character === kit.character)
    assert.equal(kit.element, p.element, p.character)
    assert.equal(kit.role, p.role, p.character)
    const tags = moveTags(kit)
    assert(tags.length <= 32 && tags.every(t => /^[a-z][a-z0-9_]{0,39}$/.test(t)), '超出 V2 标签长度 ' + p.character)
    for (const [prefix, moves] of [['km',kit.moves],['ks',kit.sub_moves ?? []]]) {
      let e = false, q = false
      for (const m of moves) {
        if (m.count) assert.equal(m.action,'a')
        if (m.action === 'heavy') assert(m.hold_ms, '重击缺少按住时长')
        if (m.action === 'follow_q') assert(m.q_max > (m.q_min ?? 0), '后续 Q 窗口无效')
        if (m.timeout) assert(m.timeout >= (m.minimum ?? 0), '阶段最早时间超过截止时间')
        if (m.from_e) assert(e, '计时前必须先发 E')
        if (m.after_q || m.q_max || m.q_min || m.action === 'follow_q') assert(q, '缺少 Q1')
        if (['e','q'].includes(m.action)) {
          assert(p.skill_order.includes(m.action) && (!kit.skill_order || kit.skill_order.includes(m.action)), '禁用技能 ' + kit.character)
        }
        if (m.action === 'q') {
          assert(!q,'同一轮只允许一次首段 Q')
          q = true
        }
        if (m.action === 'e') e = true
      }
      const steps = moves.map(({label,...step}) => step)
      assert.deepEqual(decodeMoves(p.tags,prefix),steps,p.character + ' V2 连招信息缺失')
    }
  }
}
