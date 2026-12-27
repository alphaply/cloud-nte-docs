import assert from 'node:assert/strict'
import test from 'node:test'
import { byId, freeBudget, frequency, minutes, plans, timings } from '../lib/preset-planner.mjs'
import { validatePlayerCatalog } from '../lib/player-catalog.mjs'

const [pc, nas, pass] = plans
const kinds = slot => slot.modules.map(m => m.kind)

test('each daily plan covers the week exactly once, with one cloud check and final rewards per slot', () => {
  for (const plan of plans) {
    assert.deepEqual([...plan.daily.weekdays, ...plan.extra.weekdays].sort(), [1,2,3,4,5,6,7])
    for (const slot of [plan.daily, plan.extra]) {
      const order = kinds(slot)
      assert.equal(order[0], 'cloud_check')
      assert.equal(order.at(-1), 'activity_rewards')
      for (const kind of ['mail', 'stamina', 'coffee', 'furniture']) assert(order.includes(kind))
      for (const kind of order) assert(Object.hasOwn(timings, kind), kind)
      const settings = slot.modules.find(m => m.kind === 'stamina').params
      assert.equal(settings.stamina_budget, 180)
      assert.equal(settings.prefer_double_claim, true)
      assert.equal(settings.auto_weekly_first, plan === pass || slot === plan.extra)
      assert.equal(settings.prefer_game_cultivation, !settings.auto_weekly_first)
    }
  }
  for (const plan of [pc, nas]) {
    assert.deepEqual(plan.extra.weekdays, [7])
    for (const kind of ['volleyball','pearls']) assert.equal(frequency(plan, kind), '周日')
    for (const kind of ['bagel','overworld_v2','courier']) assert.equal(frequency(plan, kind), '—')
  }
  assert.equal(frequency(pc, 'gifts'), '每天')
  assert.equal(frequency(pc, 'redeem'), '每天')
  assert.equal(frequency(nas, 'gifts'), '—')
  assert.equal(frequency(nas, 'redeem'), '周日')
  for (const kind of ['bagel','overworld_v2','courier','gifts','redeem']) assert.equal(frequency(pass, kind), '每天')
  assert.equal(frequency(pass, 'pearls'), '周三、六')
  assert.equal(frequency(pass, 'volleyball'), '周一')
})

test('free budgets count one login per day, one weekly surcharge and a separate delay allowance', () => {
  assert.deepEqual([timings.cloud_check.pc, timings.cloud_check.nas], [0,0])
  assert.deepEqual(freeBudget(pc,7,1), { daily:75.6, extras:15.8, used:91.4, reserve:7, limit:105, left:6.6 })
  assert.deepEqual(freeBudget(nas,7,1), { daily:75.6, extras:18.9, used:94.5, reserve:7, limit:105, left:3.5 })
  for (const [plan, four, five] of [[pc,32.8,17],[nas,20.4,1.5]]) {
    assert.equal(freeBudget(plan,30,4).left, four)
    assert.equal(freeBudget(plan,30,5).left, five)
    const sunday = minutes(plan.extra, plan.id, true)
    assert(sunday > 15)
    assert(sunday + 7 < 105 - 6 * minutes(plan.daily, plan.id))
  }
  assert.equal(minutes(pc.daily, 'nas'), 15.2)
  assert.deepEqual(['pc','nas'].map(d => minutes(pass.daily,d)), [36.3,46.5])
  assert.deepEqual(['pc','nas'].map(d => minutes(pass.extra,d)), [37.1,47.7])
  assert(minutes(pass.daily,'nas',true) + timings.volleyball.nas > 60)
})

test('specials inherit local settings, including weekly volleyball and city stage selection', () => {
  assert.deepEqual(kinds(byId['auction-collection']), ['pearls','auction'])
  assert.deepEqual(kinds(byId['volleyball-weekly']), ['volleyball'])
  assert.deepEqual(kinds(byId['city-vitality-fast']), ['city_vitality'])
  for (const slot of Object.values(byId)) {
    for (const item of slot.modules) if (item.kind !== 'stamina') assert(!item.params)
  }
  for (const [kind,params] of [['volleyball',{mode:'weekly'}], ['city_vitality',{stage_name:'1-1'}],
    ['cloud_check',{redeem_play_card:true}]]) {
    const presets = [{ ...pc.daily, modules:[{ kind,params }] }]
    assert.throws(() => validatePlayerCatalog('presets', {
      schema:2, version:'1', updated_at:'2026-12-27T00:00:00Z', presets
    }), /未知字段/)
  }
})
