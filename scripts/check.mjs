import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { isTime, validateCodes } from '../lib/codes.mjs'
import { repository, validDesktopPin } from '../lib/desktop.mjs'
import { prepareTeam, toLegacy, tuningFields, validatePack } from '../lib/pack.mjs'
import { builtin, compose, profiles, roleName } from '../lib/roster.mjs'
import { catalogOptions, snapshot, verify } from './catalog.mjs'
import people from '../data/characters.json' with { type: 'json' }
import avatars from '../data/character-avatars.json' with { type: 'json' }
import debuts from '../data/character-releases.json' with { type: 'json' }
import release from '../data/release.json' with { type: 'json' }
import desktop from '../data/desktop.json' with { type: 'json' }
import mirrors from '../docs/public/downloads/updater/mirrors.json' with { type: 'json' }
import codes from '../data/codes.json' with { type: 'json' }
import teams from '../data/teams.json' with { type: 'json' }
import rules from '../data/synergies.json' with { type: 'json' }
import calendar from '../data/calendar.json' with { type: 'json' }
import manual from '../data/calendar-manual.json' with { type: 'json' }

const text = (value,max) => typeof value === 'string' && value.trim() && [...value].length <= max
const exactKeys = (object, keys) => assert.deepEqual(Object.keys(object).sort(), keys.toSorted())
const unique = values => assert.equal(new Set(values).size,values.length)
const version = /^\d+\.\d+\.\d+(?:\.\d+)?$/
const { verified } = release
assert.equal(release.version, 'v1.0.5')
assert.match(verified.version.slice(1),version)
assert.match(release.min_app_version,version)
assert.match(verified.sha,/^[0-9a-f]{40}$/)
assert(isTime(release.updated_at))
assert.equal(release.repo, repository)
assert(validDesktopPin(desktop), '桌面安装包、直链或校验值不完整')
assert.equal(desktop.tag, verified.version)
assert.equal(desktop.commit, verified.sha)
assert.equal(verified.prebuilt.name, 'cloud-nte-script-' + verified.version + '-prebuilt.zip')
assert.equal(verified.prebuilt.url, repository + '/releases/download/' + verified.version + '/' + verified.prebuilt.name)
assert(Number.isSafeInteger(verified.prebuilt.size) && verified.prebuilt.size > 0)
assert.match(verified.prebuilt.sha256,/^[a-f0-9]{64}$/)
if (verified.version !== release.version) {
  // Local builds can preview a coordinated release. Both production hosts
  // must still require the target tag's verified artifacts before publishing.
  const deploying = process.env.CONTEXT === 'production'
    || process.env.GITHUB_WORKFLOW_REF?.includes('/.github/workflows/pages.yml@')
  assert(!deploying, '发布前须先核验 ' + release.version + ' 的脚本和桌面附件')
  console.warn(release.version, '仅预览下载链接，发布文档前请更新 verified 并执行 desktop:sync')
}
assert.equal(mirrors.schema_version, 1)
assert(isTime(mirrors.updated_at))
assert(Array.isArray(mirrors.mirrors) && mirrors.mirrors.length > 0)
unique(mirrors.mirrors)
assert(statSync(new URL('../docs/public/downloads/updater/mirrors.json', import.meta.url)).size <= 1024, '更新器代理清单须在 1 KiB 以内')
for (const prefix of mirrors.mirrors) {
  const url = new URL(prefix)
  assert(url.protocol === 'https:' && prefix === url.origin + '/', '镜像须为 HTTPS 站点根地址')
}
validateCodes(codes)
assert.deepEqual(calendar.cycles, manual.cycles, '周期节点与人工配置不符，请重跑 calendar:sync')
for (const item of manual.events) assert.deepEqual(calendar.events.find(e => e.kind === item.kind && e.name === item.name), item)
for (const event of calendar.events) {
  if (event.kind === 'event' && !manual.events.some(e => e.kind === event.kind && e.name === event.name)) {
    assert.equal(event.module,manual.bindings[event.name] ?? null,'活动模块绑定不符 ' + event.name)
  }
}
exactKeys(rules,['element_ring','element_color_map','reactions','team_rules'])
assert.deepEqual(rules.element_ring,[...'光灵咒暗魂相'])
assert.deepEqual(rules.element_color_map,{光:'白',灵:'绿',咒:'红',暗:'紫',魂:'蓝',相:'黄'})
const recipes = {创生:'光灵',覆纹:'灵咒',浊燃:'咒暗',黯星:'暗魂',浸染:'魂相',延滞:'相光',盈蓄:'光灵相',失谐:'暗魂咒'}
assert.equal(rules.reactions.length,8)
unique(rules.reactions.map(r => r.name))
for (const r of rules.reactions) {
  exactKeys(r,['name','elements'])
  assert.deepEqual(r.elements,[...recipes[r.name]])
}
const flags = ['prioritize_sustain','prioritize_buffer','demote_extra_main_dps']
exactKeys(rules.team_rules,[...flags,'instant_cycle_weight'])
for (const flag of flags) assert.equal(typeof rules.team_rules[flag],'boolean')
const weight = rules.team_rules.instant_cycle_weight
assert(Number.isFinite(weight) && weight >= 0 && weight <= 100)

const switches = ['jump_attack','quick_swap_after_skills','prefer_reaction_entry']
const fields = [...tuningFields,'e_mode','q_mode','heavy_attack','burst_macro',...switches]
function checkTuning(p) {
  assert(Object.hasOwn(roleName,p.role))
  validatePack({version:'test',profiles:[toLegacy(p)]})
  for (const key of switches) assert.equal(typeof p[key],'boolean')
  for (const key of ['e_mode','q_mode']) assert(['tap','hold'].includes(p[key]))
  for (const m of Object.values(p.mechanics)) assert.match(m.interface,/^[\p{L}\p{N}_.-]{1,60}$/u)
  if (p.heavy_attack !== null) {
    const h = p.heavy_attack
    exactKeys(h,['after_attacks','hold_seconds'])
    assert(Number.isInteger(h.after_attacks) && h.after_attacks >= 1 && h.after_attacks <= 20)
    assert(Number.isFinite(h.hold_seconds) && h.hold_seconds >= .01 && h.hold_seconds <= 2)
  }
  assert(p.burst_macro.length <= 16 && p.burst_macro.every(a => ['e','q','attack','heavy','jump_attack','dodge'].includes(a)))
}
unique(people.map(c => c.slug))
unique(debuts.map(batch => batch.date))
assert.deepEqual(debuts.flatMap(batch => batch.ids).sort(), people.map(c => c.slug).sort(), '每个角色须且仅须登记一次国服首发日期')
for (const { date, version, ids, source } of debuts) {
  assert.match(date, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(new Date(date).toISOString().slice(0,10), date)
  assert.match(version, /^\d+\.\d+$/)
  assert(Array.isArray(ids) && ids.length > 0)
  assert.equal(new URL(source).protocol, 'https:')
}
const imageDir = new URL('../docs/public/images/characters/', import.meta.url)
exactKeys(avatars, people.map(c => c.slug))
assert.deepEqual(readdirSync(imageDir).sort(), people.map(c => c.slug + '.webp').sort())
unique(Object.values(avatars).map(a => a.sha256))
let avatarBytes = 0
for (const { slug, name } of people) {
  const avatar = avatars[slug]
  assert.equal(avatar.name, name, '头像与角色名不符 ' + slug)
  assert(avatar.sources.length && avatar.sources.every(src => new URL(src).protocol === 'https:'), name)
  const file = readFileSync(new URL(slug + '.webp', imageDir))
  assert(file.length >= 30 && file.length <= 12 * 1024, '头像过大或不完整 ' + slug)
  // The checked-in thumbnails are square, opaque, lossy WebP (VP8 key frames).
  assert.equal(file.toString('ascii', 0, 4), 'RIFF', slug)
  assert.equal(file.readUInt32LE(4) + 8, file.length, slug)
  assert.equal(file.toString('ascii', 8, 16), 'WEBPVP8 ', slug)
  assert.equal(file.toString('hex', 23, 26), '9d012a', slug)
  assert.deepEqual([file.readUInt16LE(26), file.readUInt16LE(28)], [160, 160], slug)
  assert.equal(createHash('sha256').update(file).digest('hex'), avatar.sha256, '请核对头像来源与角色 ' + name)
  avatarBytes += file.length
}
assert(avatarBytes <= 250 * 1024, '角色头像总计超过 250 KiB')
console.log(people.length, 'character avatars verified,', avatarBytes, 'bytes')
unique(profiles.map(p => p.character))
assert.equal(people.length,profiles.length)
assert(profiles.length >= 1 && profiles.length <= 100)
assert.equal(profiles.filter(p => p.is_protagonist).length,1)
const names = new Map()
for (const c of people) {
  assert(c.detail.trim() && c.check.trim() && c.tip.trim())
  assert(!['index','settings','builder','authoring'].includes(c.slug))
  assert.equal(c.partners.length,3)
  const party = [c.slug, ...c.partners].map(id => profiles.find(p => p.id === id))
  assert(party.every(Boolean) && compose(party).reactions.length, '检查参考队伍 ' + c.name)
}
for (const p of profiles) {
  exactKeys(p,[...fields,'character','id','rarity','element','arc','tags','aliases','ocr_fixes','verified','is_protagonist','summary','guide_path','role_variants'])
  assert.match(p.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  assert(p.id.length <= 64 && p.guide_path === `strategies/${p.id}.html`)
  assert(text(p.summary,240) && ['S','A'].includes(p.rarity) && rules.element_ring.includes(p.element))
  assert(['液态','固态','气态','等离子','聚合'].includes(p.arc))
  assert(['live','community'].includes(p.verified))
  assert.equal(p.is_protagonist,['异能者·零','零'].includes(p.character))
  assert(p.tags.length <= 32 && p.tags.every(t => typeof t === 'string' && /^[a-z][a-z0-9_]{0,39}$/.test(t)))
  assert([p.aliases,p.ocr_fixes].every(list => Array.isArray(list) && list.length <= 16))
  const implicit = p.is_protagonist ? ['异能者·零','零'] : p.character === '明音凛' ? ['明音'] : []
  for (const alias of [p.character,...implicit,...p.aliases,...p.ocr_fixes]) {
    assert(text(alias,40))
    const key = alias.normalize('NFKC').replace(/\s/g,'').toLowerCase()
    assert(!names.has(key) || names.get(key) === p.character,`重名 ${alias}`)
    names.set(key,p.character)
  }
  checkTuning(p)
  assert(p.role !== 'main_dps' || p.role_variants.as_sub_dps)
  assert(Object.keys(p.role_variants).length <= 6 && !Array.isArray(p.role_variants))
  for (const [key,changes] of Object.entries(p.role_variants)) {
    const role = key.slice(3)
    assert(key.startsWith('as_') && Object.hasOwn(roleName,role) && (!('role' in changes) || changes.role === role))
    assert(Object.keys(changes).length && Object.keys(changes).every(k => fields.includes(k)))
    checkTuning({...p,role,...changes})
  }
}
validatePack(builtin)
assert(teams.length > 0 && teams.length <= 24)
unique(teams.map(t => t.id))
for (const t of teams) {
  exactKeys(t,['id','name','intro','changes'])
  assert.match(t.id,/^[a-z0-9-]{1,32}$/)
  assert(text(t.name,40) && text(t.intro,400) && typeof t.changes === 'object' && !Array.isArray(t.changes))
  for (const [name,changes] of Object.entries(t.changes)) {
    assert(builtin.profiles.some(p => p.character === name))
    assert(typeof changes === 'object' && !Array.isArray(changes))
    assert(Object.keys(changes).every(k => tuningFields.includes(k) && k !== 'mechanics'))
  }
  prepareTeam(builtin,t)
}
const options = catalogOptions()
const output = snapshot(options)
verify(file => output.get(file), options)
console.log(release.version,profiles.length,'profiles,',codes.length,'codes,',output.size,'catalog files')
