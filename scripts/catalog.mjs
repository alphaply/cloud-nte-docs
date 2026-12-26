import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { siteBase } from '../lib/base.mjs'
import { isAppVersion, validatePlayerCatalog } from '../lib/player-catalog.mjs'
import { profiles, builtin } from '../lib/roster.mjs'
import release from '../data/release.json' with { type: 'json' }
import teams from '../data/teams.json' with { type: 'json' }
import codes from '../data/codes.json' with { type: 'json' }
import synergies from '../data/synergies.json' with { type: 'json' }
import presets from '../data/presets.json' with { type: 'json' }
import notices from '../data/notices.json' with { type: 'json' }

const specs = {
  profiles_v2: ['profiles-v2.json', 'profiles', 512, { profiles }],
  synergies: ['synergies.json', 'reactions', 64, synergies],
  codes: ['codes.json', 'codes', 128, { codes }],
  strategies_legacy: ['strategies.json', 'teams', 32, { schema: 1, builtin: builtin.version, teams }],
  presets: ['presets.json', 'presets', 64, { presets }],
  notices: ['notices.json', 'notices', 32, { notices }]
}
const optional = new Set(['presets', 'notices'])
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n', 'utf8')
const { updated_at, min_app_version } = release

// Clients through v0.1.5.9 reject extra keys before checking min_app_version.
export function catalogOptions(env = process.env) {
  const value = env.CATALOG_EXTENDED ?? '0'
  assert(['0', '1'].includes(value), 'CATALOG_EXTENDED 只能是 0 或 1')
  return { extended: value === '1' }
}

export function encodeCatalogFile(key, doc) {
  const [name, , limit] = specs[key]
  if (optional.has(key)) validatePlayerCatalog(key, doc)
  const raw = encode(doc)
  assert(raw.length <= limit * 1024, `${name} 超过 ${limit} KiB`)
  return raw
}

export function snapshot({ extended = false } = {}) {
  assert.equal(typeof extended, 'boolean')
  assert(isAppVersion(min_app_version))
  // Changing the manifest alone must invalidate clients' cached batch.
  const version = sha(encode({ specs, updated_at, min_app_version, extended }))
  const header = { schema: 2, version, updated_at }
  const files = {}, output = new Map()
  for (const [key, [name, field, , payload]] of Object.entries(specs)) {
    const path = `downloads/${name}`
    const raw = encodeCatalogFile(key, key === 'strategies_legacy' ? payload : { ...header, ...payload })
    output.set(path, raw)
    if (!extended && optional.has(key)) continue
    files[key] = { path, sha256: sha(raw), bytes: raw.length, count: payload[field].length, updated_at }
  }
  const manifest = encode({ ...header, min_app_version, files })
  assert(manifest.length <= 32 * 1024)
  output.set('downloads/manifest.json', manifest)
  return output
}

export function verify(read, options) {
  const expected = snapshot(options)
  const rawManifest = read('downloads/manifest.json')
  assert.deepEqual(rawManifest, expected.get('downloads/manifest.json'), '目录清单与源数据或灰度开关不符')
  const manifest = JSON.parse(rawManifest)
  // Even unlisted files must be ready for promotion and match the source.
  for (const [key, [name, field, , payload]] of Object.entries(specs)) {
    const path = 'downloads/' + name
    const entry = manifest.files[key]
    const raw = read(path)
    const bytes = expected.get(path)
    assert.equal(raw.length, entry?.bytes ?? bytes.length, path + ' 字节数不符')
    assert.equal(sha(raw), entry?.sha256 ?? sha(bytes), path + ' SHA-256 不符')
    const doc = JSON.parse(raw)
    assert.equal(doc[field].length, entry?.count ?? payload[field].length)
    if (key !== 'strategies_legacy') {
      assert.equal(doc.schema, 2)
      assert.equal(doc.version, manifest.version)
      assert.equal(doc.updated_at, entry?.updated_at ?? manifest.updated_at)
    } else {
      assert.equal(doc.schema, 1)
      assert.equal(doc.builtin, builtin.version)
    }
  }
  return manifest
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const options = catalogOptions()
  const publicOnly = process.argv.includes('--public')
  const root = publicOnly ? 'docs/public' : siteBase() === '/' ? 'dist/nas' : 'dist/pages'
  if (!process.argv.includes('--verify')) {
    for (const [file, bytes] of snapshot(options)) writeFileSync(join(root, file), bytes)
  }
  const manifest = verify(file => readFileSync(join(root, file)), options)
  if (!publicOnly) {
    for (const { guide_path } of [...profiles, ...notices]) {
      if (!guide_path) continue
      const path = guide_path.endsWith('/') ? guide_path + 'index.html' : guide_path
      assert(existsSync(join(root, path)), guide_path)
    }
  }
  console.log(root, '7 JSON files verified,', Object.keys(manifest.files).length, 'manifest keys,', manifest.version.slice(0,12))
}
