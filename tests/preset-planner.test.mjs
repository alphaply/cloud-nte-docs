import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  afterPass, city, free, freeBudget, frequency, minutes, pass, plans, timings, weekMinutes
} from '../lib/preset-planner.mjs'
import { validatePlayerCatalog } from '../lib/player-catalog.mjs'

const source = JSON.parse(readFileSync(new URL('../data/presets.json',import.meta.url)))
const byId = Object.fromEntries(source.map(p => [p.id, p]))
const kinds = slot => slot.modules.map(m => m.kind)
const times = slot => ['pc','nas'].map(device => minutes(slot,device))

test('two week plans preserve the nine original schema 2 fragments and their anchors', () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL('../docs/public/downloads/presets.json',import.meta.url))).presets, source)
  assert.equal(byId[city.id].name, city.name)
  assert.deepEqual(Object.keys(byId), ['free-pc-daily','free-pc-sunday','free-nas-daily','free-nas-sunday',
    'pass-daily','pass-showcase','auction-collection','volleyball-weekly','city-vitality-fast'])
  assert.deepEqual(plans.map(p => p.id), ['free','pass'])
  assert.deepEqual(kinds(byId['free-nas-daily']).slice(0,3), ['cloud_check','mail','stamina'])
  assert.deepEqual(kinds(byId['free-pc-daily']).slice(0,3), ['cloud_check','mail','redeem'])
  assert.deepEqual(byId['city-vitality-fast'].weekdays, [6])
  assert.deepEqual(byId['auction-collection'].weekdays, [3,6])
})

test('daily schedules have exact order, weekdays and 240-point budgets with weekly bosses on Monday only', () => {
  const start = ['cloud_check','redeem','mail','stamina','coffee','furniture']
  const routine = (...extra) => [...start, ...extra, 'activity_rewards']
  const full = (...extra) => routine('courier', ...extra, 'gifts','overworld_v2')
  const schedule = plan => plan.slots.map(s => [s.weekdays,kinds(s)])
  assert.deepEqual(schedule(free), [
    [[1],routine('courier','volleyball')],
    [[2,3,4,5,6],routine('courier')],
    [[7],routine('pearls','courier','city_vitality')]
  ])
  assert.deepEqual(schedule(pass), [
    [[1],full()], [[1],['volleyball']], [[2,4,5],full()],
    [[3,6],full('pearls')], [[7],full('city_vitality')]
  ])
  for (const plan of plans) {
    for (const slot of plan.slots) {
      const stamina = slot.modules.find(m => m.kind === 'stamina')
      if (!stamina) continue
      const monday = slot.weekdays.includes(1)
      assert.deepEqual(stamina.params, {
        stamina_budget:240, stamina_reserve:0, prefer_double_claim:true,
        auto_weekly_first:monday, prefer_game_cultivation:!monday
      })
    }
    for (const kind of start.concat('courier','activity_rewards')) assert.equal(frequency(plan, kind),'每天')
    for (const kind of ['auction','bagel']) assert.equal(frequency(plan,kind), '—')
    for (const kind of ['weekly','volleyball']) assert.equal(frequency(plan,kind), '周一')
    assert.equal(frequency(plan,'city_vitality'), '周日')
  }
  assert.equal(frequency(free,'pearls'), '周日')
  assert.equal(frequency(pass,'pearls'), '周三、六')
  assert.equal(frequency(pass,'entry'), '每天，周一两次')
})

test('timings include entry once per slot, a separate league login and Sunday eight-round cleanup', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(timings).map(([kind,t]) => [kind,[t.pc,t.nas]])), {
    entry:[1.2,1.8],cloud_check:[0,0],redeem:[0.4,0.6],mail:[0.4,0.6],stamina:[4.6,5.7],
    weekly:[3,3],coffee:[0.5,0.8],furniture:[1,1.5],courier:[3.5,5.3],pearls:[0.8,1.2],
    gifts:[2.5,3.8],volleyball:[12,14.1],city_vitality:[5.1,5.9],overworld_v2:[15.5,17.2],
    activity_rewards:[1,1.4],bagel:[6.5,8.8]
  })
  assert.deepEqual(free.slots.map(times), [[27.6,34.8],[12.6,17.7],[18.5,24.8]])
  assert.deepEqual(['pc','nas'].map(device => weekMinutes(pass,device)),[237.1,298.1])
  assert.deepEqual(pass.slots.map(times), [[33.6,41.7],[13.2,15.9],[30.6,38.7],[31.4,39.9],[35.7,44.6]])
})

test('free minutes cover 105 per week and accumulate during a pass up to 720', () => {
  const pc = freeBudget('pc')
  const nas = freeBudget('nas')
  assert.deepEqual(pc, { used:109.1, earned:105, spent:4.1, balance:595.9 })
  assert.deepEqual(nas, { used:148.1, earned:105, spent:43.1, balance:556.9 })
  assert(600 / pc.spent > 104)
  assert.equal(Math.round(600 / nas.spent),14)
  assert.equal(afterPass(pc.balance,7),700.9)
  assert.equal(afterPass(nas.balance,7),661.9)
  assert.equal(afterPass(615,7),720)
  assert.equal(afterPass(700,7),720)
  assert.equal(afterPass(nas.balance,28),720)
})

test('30-day estimates count the actual number of Mondays and Sundays', () => {
  for (const [device, totals] of [
    ['pc', [476.6,461.6,461.6,461.6,461.6,467.5,482.5]],
    ['nas',[644.9,627.8,627.8,627.8,627.8,634.9,652]]
  ]) {
    totals.forEach((expected,i) => {
      const result = freeBudget(device,30,i+1)
      assert.equal(result.used,expected)
      assert.equal(result.earned,450)
      assert.equal(result.balance + result.spent,600)
      assert.deepEqual(freeBudget(device,7,i+1),freeBudget(device))
    })
  }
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
