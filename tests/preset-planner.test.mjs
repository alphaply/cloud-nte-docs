import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { byId, freeBudget, frequency, minutes, plans, slots, timings } from '../lib/preset-planner.mjs'
import { validatePlayerCatalog } from '../lib/player-catalog.mjs'

const [pc, nas, pass] = plans
const kinds = slot => slot.modules.map(m => m.kind)

test('three week plans use known IDs without rewriting the nine legacy fragments', () => {
  const source = JSON.parse(readFileSync(new URL('../data/presets.json',import.meta.url)))
  assert.deepEqual(Object.values(byId), source)
  assert.equal(source.length, 9)
  assert.deepEqual(plans.map(plan => slots(plan).map(slot => slot.id)), [
    ['free-pc-daily','free-pc-sunday'], ['free-nas-daily','free-nas-sunday'],
    ['pass-daily','pass-showcase','volleyball-weekly']
  ])
  assert.deepEqual(kinds(byId['free-nas-daily']).slice(0,3), ['cloud_check','mail','stamina'])
  assert.deepEqual(kinds(byId['free-pc-daily']).slice(0,3), ['cloud_check','mail','redeem'])
  assert.deepEqual(byId['city-vitality-fast'].weekdays, [6])
  assert.deepEqual(byId['auction-collection'].weekdays, [3,6])
})

test('each week has one routine per day, checking codes before mail and collecting rewards last', () => {
  for (const plan of plans) {
    assert.deepEqual([...plan.daily.weekdays, ...plan.extra.weekdays].sort(), [1,2,3,4,5,6,7])
    for (const slot of [plan.daily, plan.extra]) {
      const order = kinds(slot)
      assert.deepEqual(order.slice(0,3), ['cloud_check','redeem','mail'])
      assert.equal(new Set(order).size, order.length)
      assert.equal(order.at(-1), 'activity_rewards')
      for (const kind of ['stamina', 'coffee', 'furniture']) assert(order.includes(kind))
      for (const kind of order) assert(Object.hasOwn(timings, kind), kind)
      const settings = slot.modules.find(m => m.kind === 'stamina').params
      assert.deepEqual(settings, byId[slot.id].modules.find(m => m.kind === 'stamina').params)
      assert.equal(settings.stamina_budget, 180)
      assert.equal(settings.stamina_reserve, 0)
      assert.equal(settings.prefer_double_claim, true)
      assert.equal(settings.auto_weekly_first, plan === pass || slot === plan.extra)
      assert.equal(settings.prefer_game_cultivation, !settings.auto_weekly_first)
    }
    for (const kind of ['redeem','mail']) assert.equal(frequency(plan,kind), '每天')
    for (const kind of ['auction','city_vitality']) assert.equal(frequency(plan,kind), '—')
  }
  for (const plan of [pc, nas]) {
    assert.deepEqual(plan.extra.weekdays, [7])
    for (const kind of ['volleyball','pearls']) assert.equal(frequency(plan, kind), '周日')
    for (const kind of ['bagel','overworld_v2','courier']) assert.equal(frequency(plan, kind), '—')
  }
  assert.equal(frequency(pc, 'gifts'), '每天')
  assert.equal(frequency(nas, 'gifts'), '—')
  for (const kind of ['bagel','overworld_v2','courier','gifts']) assert.equal(frequency(pass, kind), '每天')
  assert.equal(frequency(pass, 'pearls'), '周三、六')
  assert.equal(frequency(pass, 'volleyball'), '周一')
})

test('free budgets compare unused minutes with the reserve without deducting it twice', () => {
  assert.deepEqual([timings.cloud_check.pc, timings.cloud_check.nas], [0,0])
  assert.deepEqual([minutes(pc.daily,'pc'),minutes(pc.extra,'pc',true)], [10.8,26.6])
  assert.deepEqual([minutes(nas.daily,'nas'),minutes(nas.extra,'nas',true)], [11.4,29.7])
  assert.deepEqual(freeBudget(pc,7,1), { daily:75.6, extras:15.8, used:91.4, reserve:7, limit:105, left:13.6 })
  assert.deepEqual(freeBudget(nas,7,1), { daily:79.8, extras:18.3, used:98.1, reserve:7, limit:105, left:6.9 })
  for (const [plan, four, five] of [[pc,62.8,47],[nas,34.8,16.5]]) {
    for (const [sundays, expected] of [[4,four],[5,five]]) {
      const budget = freeBudget(plan,30,sundays)
      assert.equal(budget.left, expected)
      assert.equal(budget.used + budget.left, 450)
      assert.equal(budget.reserve, 30)
      assert.equal(budget.left < budget.reserve, plan === nas && sundays === 5)
    }
  }
  assert.equal(minutes(pc.daily, 'nas'), 15.2)
})

test('the pass plan runs Monday league separately, including a second login', () => {
  assert.deepEqual(['pc','nas'].map(d => minutes(pass.daily,d)), [36.3,46.5])
  assert.deepEqual(['pc','nas'].map(d => minutes(pass.extra,d)), [37.1,47.7])
  assert.deepEqual(['pc','nas'].map(d => minutes(pass.league,d)), [13.2,15.9])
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
    const presets = [{ ...byId['free-pc-daily'], modules:[{ kind,params }] }]
    assert.throws(() => validatePlayerCatalog('presets', {
      schema:2, version:'1', updated_at:'2026-12-27T00:00:00Z', presets
    }), /未知字段/)
  }
})
