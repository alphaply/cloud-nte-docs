import assert from 'node:assert/strict'
import test from 'node:test'
import { kits, kitFor, decodeMoves, sequence, legacyCombo } from '../lib/kits.mjs'
import { validateKits } from '../lib/validate-kits.mjs'
import { profiles, compose } from '../lib/roster.mjs'
import { snapshot } from '../scripts/catalog.mjs'
import characters from '../data/characters.json' with { type:'json' }

const find = name => profiles.find(p => p.character === name)
const withoutLabels = moves => moves.map(({label,...step}) => step)

test('strict V2 and full 0+1 JSON describe identical stages without changing the four-key manifest', () => {
  const files = snapshot()
  const read = name => JSON.parse(files.get('downloads/'+name+'.json'))
  const legacy = read('profiles-v2')
  const advanced = read('kits/profiles-v2')
  assert.deepEqual(Object.keys(read('manifest').files), ['profiles_v2','synergies','codes','strategies_legacy'])
  assert.equal(advanced.version, legacy.version)
  assert.equal(advanced.baseline,'0+1')
  assert.deepEqual(read('combat-kits'),kits)
  assert.equal(kits.length,characters.length)
  assert.deepEqual(advanced.profiles.map(({combat_kit,...profile}) => {
    assert.deepEqual(combat_kit,kitFor(profile.character))
    assert(profile.tags.includes('kit_0_1'))
    assert.deepEqual(decodeMoves(profile.tags),withoutLabels(combat_kit.moves))
    assert.deepEqual(decodeMoves(profile.tags,'ks'),withoutLabels(combat_kit.sub_moves ?? []))
    return profile
  }),legacy.profiles)
  assert.doesNotMatch(JSON.stringify(kits), /"(?:hint|tint|color|highlight_color|charge|fallback)"|[黄紫粉]\s*E/)
})

test('bounded input grammar rejects unknown signals, blind chained skills and invalid holds', () => {
  for (const patch of [
    {hint:'yellow'}, {color:'pink'}, {tint:'purple'}, {highlight_color:'lit'}, {charge:true},
    {action:'heavy'}, {hold_ms:2001}, {count:2}, {minimum:5,timeout:1},
    {action:'follow_q',q_min:1,q_max:3}, {from_e:true}, {action:'wheel'}, {command:'anything'}
  ]) {
    const copy = structuredClone(kits)
    Object.assign(copy[0].moves[0],patch)
    assert.throws(() => validateKits(copy,profiles))
  }
  assert.throws(() => decodeMoves(['km1_e','km3_q']))
  assert.throws(() => decodeMoves(['km1_e_r_r']))
  assert.throws(() => validateKits(kits.slice(1),profiles))
  assert.deepEqual(legacyCombo({character:'未收录',skill_order:['e','q'],tags:[]}).burst_macro,['e','q'])
})

test('Nitsa requires the E chain, Zankou times the exit from the first E, Blackbird uses a separate short chain', () => {
  const nitsa = sequence(find('妮夏'))
  assert.deepEqual(nitsa.map(m => m.action), ['e','a','e','e','e','e','e','heavy','q'])
  assert(nitsa.filter(m => m.action === 'e').every(m => m.required && m.timeout))
  assert.equal(nitsa.at(-2).hold_ms,750)
  const zankou = sequence(find('残虹'))
  assert.equal(zankou[1].hold_ms,590)
  assert.deepEqual([zankou[4].from_e,zankou[4].minimum,zankou[4].timeout],[true,5.4,7.9])
  assert.deepEqual([zankou.at(-1).q_min,zankou.at(-1).q_max],[0.95,5.5])
  const bird = find('黑羽')
  const { timeline } = compose([find('妮夏'),bird])
  assert.equal(sequence(bird).filter(m => m.after_q).length,3)
  assert.equal(sequence(timeline[0]).filter(m => m.after_q).length,1)
  assert.equal(sequence(find('真红')).filter(m => m.action === 'follow_q').length,4)
  assert(!sequence(find('灵可')).some(m => m.action === 'e'))
  assert.equal(sequence(find('埃德嘉'))[0].hold_ms,1250)
})

test('teams only schedule present slots, including one, two and three characters', () => {
  for (const person of characters) {
    const roster = [person.slug,...person.partners].map(id => profiles.find(p => p.id === id))
    for (let size = 1; size <= 4; size++) {
      const team = roster.slice(0,size)
      const plan = compose(team)
      assert.equal(plan.timeline.length,size)
      assert.equal(plan.pack.profiles.length,size)
      assert(plan.reactions.every(r => r.elements.every(e => team.some(p => p.element === e))))
    }
  }
  assert.throws(() => compose([]))
  assert.throws(() => compose(profiles.slice(0,5)))
})
