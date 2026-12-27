import characters from '../data/characters.json' with { type: 'json' }
import tuning from '../data/profiles.json' with { type: 'json' }
import synergies from '../data/synergies.json' with { type: 'json' }
import { toLegacy, validatePack } from './pack.mjs'
import { kitFor, legacyCombo } from './kits.mjs'

export const roleName = {
  sustain: '生存', buffer: '增益', support: '辅助', sub_dps: '副输出', main_dps: '主输出', balanced: '通用'
}
export const profiles = tuning.profiles.map(profile => {
  const { slug, rarity, element, arc, tip } = characters.find(c => c.name === profile.character)
  return { id: slug, ...profile, ...legacyCombo(profile), rarity, element, arc, summary: tip, guide_path: `strategies/${slug}.html` }
})

export const builtin = {
  version: tuning.version,
  profiles: Object.entries(tuning.legacy_roles).map(([name, role]) => {
    const source = profiles.find(p => p.character === name)
    return toLegacy({ ...source, role })
  })
}

export function matches(profile, filters) {
  return ['element', 'rarity', 'role'].every(key => !filters[key] || profile[key] === filters[key])
}

export function compose(team, mainId, rules = synergies.team_rules) {
  if (!team.length || team.length > 4 || new Set(team.map(p => p.id)).size !== team.length) throw Error('请选择一至四位不同的角色')
  const mains = team.filter(p => p.role === 'main_dps')
  const main = mains.find(p => p.id === mainId) ?? mains[0]
  const elements = new Set(team.map(p => p.element))
  const reactions = synergies.reactions.filter(r => r.elements.every(e => elements.has(e)))
  // Match AutoTeamScheduler._opening_order. Re-evaluate adjacent elements
  // after every choice and keep original slot order to break ties.
  const rank = p => {
    if (p.role === 'sustain' && rules.prioritize_sustain) return 0
    if (p.role === 'buffer' && rules.prioritize_buffer) return 0
    if (p.role === 'sub_dps' && kitFor(p.character)?.setup) return 1
    return p.role === 'main_dps' ? 3 : 2
  }
  const remaining = team.map(p => {
    const demoted = rules.demote_extra_main_dps && p.role === 'main_dps' && p.id !== main?.id
    return demoted ? { ...p, ...p.role_variants.as_sub_dps, role: 'sub_dps', demoted } : p
  })
  const order = [], ring = synergies.element_ring
  while (remaining.length) {
    const last = ring.indexOf(order.at(-1)?.element)
    const weight = p => {
      const distance = Math.abs(ring.indexOf(p.element) - last)
      const adjacent = last >= 0 && (distance === 1 || distance === ring.length - 1)
      return p.priority + Number(p.prefer_reaction_entry) + (adjacent ? 5 : 0)
        + (p.tags.includes('instant_cycle') ? rules.instant_cycle_weight : 0)
    }
    const best = remaining.reduce((a,b) => rank(b) < rank(a) || (rank(a) === rank(b) && weight(b) > weight(a)) ? b : a)
    order.push(...remaining.splice(remaining.indexOf(best),1))
  }
  let total = 0
  const timeline = order.map(p => {
    const start = total
    total = Math.round((total + p.field_seconds) * 100) / 100
    return { ...p, start, end: total }
  })
  const pack = validatePack({ version: `cloud-nte-team-${main?.id ?? 'auto'}`, profiles: order.map(toLegacy) })
  return { main, timeline, total, reactions, pack }
}
