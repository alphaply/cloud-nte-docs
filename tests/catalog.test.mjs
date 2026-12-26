import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { snapshot, verify } from '../scripts/catalog.mjs'
import { profiles, compose, matches, builtin } from '../lib/roster.mjs'
import { countdown, validateCodes } from '../lib/codes.mjs'
import codes from '../data/codes.json' with { type:'json' }

const team = (...names) => names.map(name => profiles.find(p => p.character === name))

test('public downloads are self-contained and return to four keys after a preview build', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'cloud-nte-docs-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const root = join(cwd, 'docs/public')
  mkdirSync(join(root, 'downloads'), { recursive: true })
  const script = fileURLToPath(new URL('../scripts/catalog.mjs', import.meta.url))
  for (const extended of [true, false]) {
    const env = { ...process.env, CATALOG_EXTENDED: '1' }
    if (!extended) delete env.CATALOG_EXTENDED
    execFileSync(process.execPath, [script, '--public'], { cwd, env })
    const manifest = verify(path => readFileSync(join(root, path)), { extended })
    assert.equal(Object.keys(manifest.files).length, extended ? 6 : 4)
  }
})

test('schema 1 stays separate from the full roster; check final UTF-8 bytes and detect changed and truncated payloads', () => {
  const files = snapshot()
  assert.equal(files.size,7)
  verify(file => files.get(file))
  const data = JSON.parse(files.get('downloads/profiles-v2.json'))
  assert.equal(data.profiles.length,profiles.length)
  assert.deepEqual(data.profiles.filter(p => p.verified === 'live').map(p => p.character).sort(), builtin.profiles.map(p => p.character).sort())
  assert.equal(data.profiles.find(p => p.is_protagonist).character,'异能者·零')
  assert.deepEqual(Object.keys(JSON.parse(files.get('downloads/strategies.json'))),['schema','builtin','teams'])
  for (const [path, bytes] of files) {
    for (const changed of [Buffer.from(bytes).fill(0,0,1),bytes.subarray(0,-2)]) {
      assert.throws(() => verify(file => file === path ? changed : files.get(file)))
    }
  }
})

test('select by attribute, role and rarity together; both advanced reactions use distinct elements', () => {
  assert.deepEqual(profiles.filter(p => matches(p,{element:'光',rarity:'A',role:'sustain'})).map(p => p.character),['埃德嘉'])
  const result = compose(team('明音凛','异能者·零','曳尔沐','伊洛伊'))
  assert.deepEqual(result.reactions.map(r => r.name),['创生','延滞','盈蓄'])
  assert.deepEqual(result.timeline.map(p => p.character),['伊洛伊','曳尔沐','异能者·零','明音凛'])
  assert.deepEqual(result.timeline.map(p => [p.start,p.end]),[[0,4],[4,8.5],[8.5,12.5],[12.5,20.5]])
  assert.equal(result.pack.profiles[0].role,'support')
  assert(!('burst_macro' in result.pack.profiles[0]))
  assert.deepEqual(compose(team('阿德勒','黑羽','早雾','安魂曲')).reactions.map(r => r.name),['浊燃','黯星','失谐'])
  assert.throws(() => compose(team('浔','浔','早雾','安魂曲')))
})

test('switch the main without mutating the live tuning; a team without a main is still valid', () => {
  const players = team('安魂曲','明音凛','黑羽','伊洛伊')
  const first = compose(players)
  assert.equal(first.main.character,'安魂曲')
  assert.deepEqual(first.timeline.filter(p => p.demoted).map(p => p.character),['黑羽','明音凛'])
  assert.equal(first.pack.profiles.find(p => p.character === '明音凛').burst_seconds,0)
  const next = compose(players,'mingyinlin')
  assert.equal(next.timeline.at(-1).burst_seconds,12)
  assert.equal(next.timeline.find(p => p.character === '安魂曲').field_seconds,4)
  assert.equal(players[0].field_seconds,8)
  assert.equal(compose(team('伊洛伊','法帝娅','早雾','浔')).main,undefined)
})

test('countdown handles unknown and already expired codes; reject non-contract sources', () => {
  const item = { ...codes[0], expires_at:'2026-12-22T08:00:00+08:00', status:'checked' }
  const end = Date.parse(item.expires_at)
  assert.equal(countdown(item,end - 1),'剩余 00:00:01')
  assert.equal(countdown(item,end),'已过期')
  assert.equal(countdown({...item,status:'expired'},0),'已过期')
  assert.equal(countdown({...item,expires_at:null},0),'有效期未知')
  for (const bad of [{code:'x'.repeat(65)},{expires_at:'2026-02-30T12:00:00Z'},{sources:[{name:'test',url:'https://a:b@example.org'}]}]) {
    assert.throws(() => validateCodes([{ ...item,...bad }]))
  }
})
