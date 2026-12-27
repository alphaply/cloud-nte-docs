import sequences from '../data/combat-kits.json' with { type: 'json' }
import tuning from '../data/profiles.json' with { type: 'json' }

// One set of timings for the V2 profile and the engine's offline CombatKit.
export const kits = sequences.map(row => {
  const profile = tuning.profiles.find(p => p.character === row.character)
  const fields = ['role','priority','skill_order','field_seconds','e_hold_seconds','q_hold_seconds',
    'e_settle_seconds','q_settle_seconds','ultimate_lock_seconds','cooldown_recheck_seconds','quick_swap_after_skills']
  return { ...row, ...Object.fromEntries(fields.map(key => [key,profile[key]])) }
})

const byName = new Map(kits.map(kit => [kit.character,kit]))
export const kitFor = name => byName.get(name)

export function sequence(profile) {
  const kit = kitFor(profile.character)
  return profile.role === 'sub_dps' && kit?.sub_moves?.length ? kit.sub_moves : kit?.moves ?? []
}

export function actionText(move) {
  const key = { a:'A', heavy:'Z', e:'E', q:'Q', follow_q:'续 Q' }[move.action]
  const count = move.count > 1 ? '×' + move.count : ''
  const hold = move.hold_ms > 100 ? ' ' + move.hold_ms + ' ms' : ''
  return (move.when_q_dark ? 'Q 未就绪时 ' : '') + key + count + hold
}

export function comboText(profile) {
  return sequence(profile).map(actionText).join(' → ') || '按技能就绪情况轮换'
}

// Old V2 validators forbid new fields. Each tag describes one ordered step,
// with integer milliseconds for times. See strategies/authoring for the grammar.
const parameters = {
  count:'n', hold_ms:'h', minimum:'m', timeout:'t', protect:'p', stance:'s',
  q_min:'l', q_max:'u', from_e:'e', after_q:'q', required:'r', when_q_dark:'d'
}
const seconds = new Set(['minimum','timeout','protect','stance','q_min','q_max'])

export function moveTags(kit) {
  function encode(moves, prefix) {
    return moves.map((move,index) => {
      const tokens = [prefix + (index+1),move.action]
      for (const [field,code] of Object.entries(parameters)) {
        if (!Object.hasOwn(move,field)) continue
        const value = move[field]
        tokens.push(code + (seconds.has(field) ? Math.round(value*1000) : value === true ? '' : value))
      }
      return tokens.join('_')
    })
  }
  return ['kit_0_1', ...encode(kit.moves,'km'), ...encode(kit.sub_moves ?? [],'ks')]
}

export function decodeMoves(tags, prefix = 'km') {
  const fields = new Map(Object.entries(parameters).map(([key,code]) => [code,key]))
  return tags.filter(t => t.startsWith(prefix) && /^k[ms]\d+_/.test(t)).map((tag,i) => {
    const match = tag.match(/^k[ms](\d+)_(follow_q|heavy|a|e|q)((?:_[a-z]\d*)*)$/)
    if (!match || Number(match[1]) !== i+1) throw Error('连招步骤缺失或顺序错误')
    const move = { action: match[2] }
    for (const token of match[3].split('_').slice(1)) {
      const field = fields.get(token[0])
      if (!field || Object.hasOwn(move, field)) throw Error('连招参数重复或未知')
      move[field] = token.length === 1 ? true : Number(token.slice(1)) / (seconds.has(field) ? 1000 : 1)
    }
    return move
  })
}

function macro(moves) {
  const heavy = moves.findIndex(move => move.action === 'heavy')
  const before = moves[heavy - 1]
  const heavy_attack = before?.action === 'a'
    ? { after_attacks:before.count ?? 1, hold_seconds:moves[heavy].hold_ms/1000 }
    : null
  return {
    // The preview macro only represents buttons. Execution uses the bounded stages.
    burst_macro: moves.map(m => ({a:'attack',follow_q:'q'}[m.action] ?? m.action)).slice(0,16),
    heavy_attack
  }
}

export function legacyCombo(profile) {
  const kit = kitFor(profile.character)
  if (!kit) return { tags:profile.tags, burst_macro:profile.skill_order, heavy_attack:null }
  const variants = { ...profile.role_variants }
  if (kit.sub_moves) variants.as_sub_dps = { ...variants.as_sub_dps, ...macro(kit.sub_moves) }
  return { tags:[...profile.tags,...moveTags(kit)], ...macro(kit.moves), role_variants:variants }
}
