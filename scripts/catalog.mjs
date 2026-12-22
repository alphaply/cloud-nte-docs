import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { siteBase } from '../lib/base.mjs'
import { profiles, builtin } from '../lib/roster.mjs'
import release from '../data/release.json' with { type: 'json' }
import teams from '../data/teams.json' with { type: 'json' }
import codes from '../data/codes.json' with { type: 'json' }
import synergies from '../data/synergies.json' with { type: 'json' }

const specs = {
  profiles_v2: ['profiles-v2.json', 'profiles', 512, { profiles }],
  synergies: ['synergies.json', 'reactions', 64, synergies],
  codes: ['codes.json', 'codes', 128, { codes }],
  strategies_legacy: ['strategies.json', 'teams', 32, { schema: 1, builtin: builtin.version, teams }]
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n', 'utf8')
const { updated_at, min_app_version } = release
const version = sha(encode({ specs, updated_at, min_app_version }))
const header = { schema: 2, version, updated_at }

export function snapshot() {
  const files = {}, output = new Map()
  for (const [key, [name, field, limit, payload]] of Object.entries(specs)) {
    const path = `downloads/${name}`
    const raw = encode(key === 'strategies_legacy' ? payload : { ...header, ...payload })
    assert(raw.length <= limit * 1024, `${name} 超过 ${limit} KiB`)
    output.set(path, raw)
    files[key] = { path, sha256: sha(raw), bytes: raw.length, count: payload[field].length, updated_at }
  }
  const manifest = encode({ ...header, min_app_version, files })
  assert(manifest.length <= 32 * 1024)
  output.set('downloads/manifest.json', manifest)
  return output
}

export function verify(read) {
  const rawManifest = read('downloads/manifest.json')
  assert.deepEqual(rawManifest, snapshot().get('downloads/manifest.json'))
  const manifest = JSON.parse(rawManifest)
  for (const [key, entry] of Object.entries(manifest.files)) {
    const raw = read(entry.path)
    assert.equal(raw.length, entry.bytes, entry.path)
    assert.equal(sha(raw), entry.sha256, entry.path)
    const doc = JSON.parse(raw)
    assert.equal(doc[specs[key][1]].length, entry.count)
    if (key !== 'strategies_legacy') {
      assert.equal(doc.schema, 2)
      assert.equal(doc.version, manifest.version)
      assert.equal(doc.updated_at, entry.updated_at)
    } else {
      assert.equal(doc.schema, 1)
      assert.equal(doc.builtin, builtin.version)
    }
  }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = siteBase() === '/' ? 'dist/nas' : 'dist/pages'
  if (!process.argv.includes('--verify')) {
    for (const [file, bytes] of snapshot()) writeFileSync(join(root, file), bytes)
  }
  verify(file => readFileSync(join(root, file)))
  for (const { guide_path } of profiles) assert(existsSync(join(root, guide_path)), guide_path)
  console.log(root, '5 JSON files verified', version.slice(0,12))
}
