import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import presets from '../data/presets.json' with { type: 'json' }
import notices from '../data/notices.json' with { type: 'json' }
import { catalogOptions, encodeCatalogFile, snapshot, verify } from '../scripts/catalog.mjs'
import { validatePlayerCatalog } from '../lib/player-catalog.mjs'

const header = { schema: 2, version: '2026.12.26.1', updated_at: '2026-12-26T12:00:00+08:00' }
const notice = {
  id: 'maintenance-1', level: 'warning', title: '维护提醒', message: '请提前调整排班。',
  starts_at: '2026-12-26T12:00:00.000001+08:00', ends_at: '2026-12-26T04:00:00.000002Z',
  min_app_version: '0.1.5.9', max_app_version: '0.1.5.10', guide_path: 'guide/week.html'
}
const preset = presets[0]
const kinds = ['cloud_check', 'mail', 'redeem', 'stamina', 'coffee', 'furniture', 'courier',
  'pearls', 'auction', 'fountain', 'gifts', 'activity_rewards', 'city_vitality', 'witch',
  'heist', 'overworld', 'overworld_v2', 'bagel', 'volleyball', 'anomaly_chess']
const modules = kinds.map(kind => ({ kind, params: {} }))
const validatePresets = items => validatePlayerCatalog('presets', { ...header, presets: items })
const validateNotices = items => validatePlayerCatalog('notices', { ...header, notices: items })
const repeated = (item, n) => Array.from({ length: n }, (_, i) => ({ ...item, id: 'id-' + i }))

test('legacy is the explicit default, switching mode changes the batch and never hides either file', () => {
  assert.deepEqual(catalogOptions({}), { extended: false })
  assert.deepEqual(catalogOptions({ CATALOG_EXTENDED: '0' }), { extended: false })
  assert.deepEqual(catalogOptions({ CATALOG_EXTENDED: '1' }), { extended: true })
  for (const value of ['true', 'off', '', '01']) assert.throws(() => catalogOptions({ CATALOG_EXTENDED: value }))
  assert.throws(() => snapshot({ extended: '0' }))
  const required = ['profiles_v2', 'synergies', 'codes', 'strategies_legacy']
  const versions = new Set()
  for (const extended of [false, true]) {
    const output = extended ? snapshot({ extended }) : snapshot()
    assert.equal(output.size, 10)
    assert.equal([...output.keys()].at(-1), 'downloads/manifest.json')
    const manifest = verify(file => output.get(file), { extended })
    assert.throws(() => verify(file => output.get(file), { extended: !extended }))
    assert.deepEqual(Object.keys(manifest.files), extended ? [...required, 'presets', 'notices'] : required)
    assert.equal(manifest.schema, 2)
    assert(output.get('downloads/manifest.json').length <= 32 * 1024)
    versions.add(manifest.version)
    for (const [key, source, limit] of [['presets', presets, 64], ['notices', notices, 32]]) {
      const path = 'downloads/' + key + '.json'
      const raw = output.get(path)
      assert(raw.length <= limit * 1024 && raw.at(-1) === 10)
      assert.deepEqual(JSON.parse(raw), {
        schema: 2, version: manifest.version, updated_at: manifest.updated_at, [key]: source
      })
      if (extended) {
        assert.deepEqual(manifest.files[key], {
          path, bytes: Buffer.byteLength(raw.toString(), 'utf8'), count: source.length,
          sha256: createHash('sha256').update(raw).digest('hex'), updated_at: manifest.updated_at
        })
      }
      const changed = Buffer.from(raw)
      changed[1] ^= 1
      assert.throws(() => verify(file => file === path ? changed : output.get(file), { extended }), /SHA-256/)
      assert.throws(() => verify(file => file === path ? raw.subarray(0, -1) : output.get(file), { extended }), /字节数/)
    }
  }
  assert.equal(versions.size, 2)
})

test('schema 2 has an exact envelope and strict collection bounds and IDs', () => {
  for (const [key, item, max] of [['presets', preset, 24], ['notices', notice, 32]]) {
    const doc = { ...header, [key]: [item] }
    const check = patch => validatePlayerCatalog(key, { ...doc, ...patch })
    check({ [key]: repeated(item, max), version: 'v'.repeat(80) })
    check({ [key]: [{ ...item, id: 'a'.repeat(64) }] })
    for (const patch of [
      { schema: '2' }, { schema: 1 }, { schema: true }, { schema_version: 2 },
      { version: '' }, { version: 'v 1' }, { version: 'v\u00851' }, { version: 'v'.repeat(81) }, { version: 2 },
      { updated_at: '2026-02-29T00:00:00Z' }, { updated_at: '2026-03-01T00:00:00' },
      { [key]: {} }, { [key]: [item, item] }, { [key]: repeated(item, max + 1) },
      { [key]: [{ ...item, script: 'x' }] }, { [key]: [null] }
    ]) assert.throws(() => check(patch))
    for (const id of [1, '', 'A', 'a--b', '-a', 'a-', 'a_b', '中文', 'a'.repeat(65)]) {
      assert.throws(() => check({ [key]: [{ ...item, id }] }))
    }
  }
  assert.throws(() => validatePresets([]))
  validateNotices([])
})

test('player text rejects markup, controls, malformed Unicode and blank strings, counting code points', () => {
  for (const [item, validate, limits] of [
    [preset, validatePresets, { name: 40, audience: 120, description: 240 }],
    [notice, validateNotices, { title: 80, message: 500 }]
  ]) {
    for (const [field, max] of Object.entries(limits)) {
      validate([{ ...item, [field]: '\u0085' + '🌙'.repeat(max) + '　' }])
      for (const value of ['', '　 ', '\u0085', '<a>', 'x>', 'a\nb', '\u007f', '\ud800', false, '中'.repeat(max + 1)]) {
        assert.throws(() => validate([{ ...item, [field]: value }]))
      }
    }
  }
})

test('all twenty local ModuleKinds are recognized, with unique weekdays, modules and cloud_check first', () => {
  validatePresets([{ ...preset, weekdays: [1, 2, 3, 4, 5, 6, 7], modules }])
  for (const weekdays of [[], [0], [8], [6, 6], ['1'], [1.5], [true], '1']) {
    assert.throws(() => validatePresets([{ ...preset, weekdays }]))
  }
  for (const bad of [[], modules.toReversed(), [modules[1], modules[1]], [{ kind: 'weekly' }],
    [{ kind: 'mail', id: 'local' }], [{ kind: 'mail', enabled: false }], [{ kind: 'constructor' }]]) {
    assert.throws(() => validatePresets([{ ...preset, modules: bad }]))
  }
})

test('remote parameters cannot set credentials, local IDs, bids, timers, scripts or coerced numbers', () => {
  const check = (kind, params) => validatePresets([{ ...preset, modules: [{ kind, params }] }])
  for (const value of [8, 180]) check('coffee', { coffee_wait_seconds: value })
  for (const value of [7, 181, 8.5, '30', true, Infinity, null]) {
    assert.throws(() => check('coffee', { coffee_wait_seconds: value }))
  }
  for (const field of ['stamina_budget', 'stamina_reserve']) {
    for (const value of [0, 3000]) check('stamina', { [field]: value })
    for (const value of [-1, 3001, 1.1, '40', false, NaN]) {
      assert.throws(() => check('stamina', { [field]: value }))
    }
  }
  for (const field of ['auto_weekly_first', 'prefer_game_cultivation', 'prefer_double_claim']) {
    for (const value of [true, false]) check('stamina', { [field]: value })
    for (const value of [1, 'true', null]) assert.throws(() => check('stamina', { [field]: value }))
  }
  for (const [kind, params] of [
    ['mail', null], ['coffee', []], ['coffee', { stamina_budget: 2 }], ['stamina', { weekly: {} }],
    ['auction', { auction: { mode: 'red' } }], ['gifts', { gifts: [] }], ['mail', { cron: '0 0 * * *' }],
    ['cloud_check', { account_id: 1 }], ['mail', { script: 'cmd' }], ['mail', { path: '/' }],
    ['mail', JSON.parse('{"__proto__":true}')]
  ]) assert.throws(() => check(kind, params))
})

test('notice windows retain time zones and microseconds, with inclusive numeric version limits', () => {
  const check = patch => validateNotices([{ ...notice, ...patch }])
  check({ level: 'info', min_app_version: '1.2.3', max_app_version: '1.2.3.0', guide_path: 'guide/' })
  check({ min_app_version: null, max_app_version: null, guide_path: null })
  const { min_app_version, max_app_version, guide_path, ...required } = notice
  validateNotices([required])
  for (const patch of [
    { level: 'error' }, { starts_at: '2026-12-26T04:00:00.000002Z' },
    { starts_at: '2026-12-26T12:00:00+07:00' }, { ends_at: '2026-12-26T12:00:01' },
    { ends_at: '2027-02-29T10:00:00Z' }, { ends_at: '2027-02-28T10:00:00.1234567Z' },
    { min_app_version: '1.2' }, { min_app_version: 'v0.1.5' }, { max_app_version: '1.2.3.4.5' },
    { max_app_version: '9'.repeat(37) + '.1.1' }, { min_app_version: '0.1.5.11' },
    { min_app_version: '1.2.9007199254740993', max_app_version: '1.2.9007199254740992' }
  ]) assert.throws(() => check(patch))
  for (const path of ['https://example.org', '//a', '/guide', '../week', 'a//b', 'a.html#b',
    'a?b', 'a.js', 'a\\b', 'a/%2e', 'a'.repeat(201), true]) {
    assert.throws(() => check({ guide_path: path }))
  }
})

test('UTF-8 byte limits include indentation and the final LF, even below the character limit', () => {
  const cases = [
    ['presets', repeated({ ...preset, modules, name: '🌙'.repeat(40), audience: '🌙'.repeat(120),
      description: '🌙'.repeat(240) }, 24), 64],
    ['notices', repeated({ ...notice, message: '数'.repeat(500) }, 32), 32]
  ]
  for (const [key, items, limit] of cases) {
    const doc = { ...header, [key]: items }
    validatePlayerCatalog(key, doc)
    const raw = JSON.stringify(doc, null, 2) + '\n'
    assert(raw.length < limit * 1024)
    assert(Buffer.byteLength(raw) > limit * 1024)
    assert.throws(() => encodeCatalogFile(key, doc), /KiB/)
  }
})

test('accept exactly 64/32 KiB of valid player data and reject one more ASCII byte', () => {
  for (const [key, items, field, maxChars, maxBytes] of [
    ['presets', repeated({ ...preset, modules, name: '月'.repeat(40), audience: '月'.repeat(120),
      description: 'A' }, 24), 'description', 240, 64 * 1024],
    ['notices', repeated({ ...notice, message: 'A' }, 32), 'message', 500, 32 * 1024]
  ]) {
    const doc = { ...header, [key]: items }
    let remaining = maxBytes - encodeCatalogFile(key, doc).length
    for (const item of items) {
      const added = Math.min(remaining, (maxChars - 5) * 4)
      item[field] += '🌙'.repeat(Math.floor(added / 4)) + 'A'.repeat(added % 4)
      remaining -= added
    }
    assert.equal(encodeCatalogFile(key, doc).length, maxBytes)
    items[0][field] += 'A'
    validatePlayerCatalog(key, doc)
    assert.throws(() => encodeCatalogFile(key, doc), /KiB/)
  }
})
