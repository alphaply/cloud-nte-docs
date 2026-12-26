import assert from 'node:assert/strict'
import { isTime } from './codes.mjs'

// Keep in sync with planning/plans.py and core/catalog_schema.py. Local settings
// do not become remotely configurable just because a module supports them.
const moduleKinds = new Set([
  'cloud_check', 'mail', 'redeem', 'stamina', 'coffee', 'furniture', 'courier',
  'pearls', 'auction', 'fountain', 'gifts', 'activity_rewards', 'city_vitality',
  'witch', 'heist', 'overworld', 'overworld_v2', 'bagel', 'volleyball', 'anomaly_chess'
])
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
const boolean = value => typeof value === 'boolean'
const params = {
  coffee: { coffee_wait_seconds: value => integer(value, 8, 180) },
  stamina: {
    auto_weekly_first: boolean,
    prefer_game_cultivation: boolean,
    prefer_double_claim: boolean,
    stamina_budget: value => integer(value, 0, 3000),
    stamina_reserve: value => integer(value, 0, 3000)
  }
}

function fields(object, required, optional = []) {
  assert(object && typeof object === 'object' && !Array.isArray(object), '需要 JSON 对象')
  for (const key of required) assert(Object.hasOwn(object, key), '缺少字段 ' + key)
  for (const key of Object.keys(object)) {
    assert(required.includes(key) || optional.includes(key), '未知字段 ' + key)
  }
}

function list(items, min, max, key = item => item) {
  assert(Array.isArray(items) && integer(items.length, min, max), '数组长度超限')
  assert.equal(new Set(items.map(key)).size, items.length, '数组中存在重复项')
}

function plainText(value, max) {
  assert(typeof value === 'string' && value.isWellFormed() && !/[<>\x00-\x1f\x7f]/.test(value),
    '需要无标记、无控制字符的纯文本')
  // Match the client's Unicode White_Space trimming, including U+0085.
  const trimmed = value.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, '')
  assert(integer([...trimmed].length, 1, max), '需要符合长度限制的纯文本')
}

function validatePreset(preset) {
  fields(preset, ['id', 'name', 'audience', 'description', 'weekdays', 'modules'])
  plainText(preset.name, 40)
  plainText(preset.audience, 120)
  plainText(preset.description, 240)
  list(preset.weekdays, 1, 7)
  assert(preset.weekdays.every(day => integer(day, 1, 7)), '星期应为 1–7 的整数')
  list(preset.modules, 1, 20, item => item.kind)
  for (const [i, item] of preset.modules.entries()) {
    fields(item, ['kind'], ['params'])
    assert(moduleKinds.has(item.kind), '未知模块 ' + item.kind)
    assert(i === 0 || item.kind !== 'cloud_check', '云游戏检查只能排在第一项')
    if (!Object.hasOwn(item, 'params')) continue
    const allowed = params[item.kind] ?? {}
    fields(item.params, [], Object.keys(allowed))
    for (const [name, value] of Object.entries(item.params)) {
      assert(allowed[name](value), '无效的模块参数 ' + name)
    }
  }
}

export function isAppVersion(value) {
  return typeof value === 'string' && value.length <= 40 && /^[0-9]+(?:\.[0-9]+){2,3}$/.test(value)
}

// Python compares four numeric parts (padding the last with zero) and retains
// six fractional digits. Number/Date alone can round distinct bounds together.
function versionParts(version) {
  const parts = version.split('.').map(BigInt)
  if (parts.length === 3) parts.push(0n)
  return parts
}

function micros(value) {
  assert(isTime(value), '需要带时区的有效时间')
  const fraction = value.match(/\.(\d+)/)?.[1] ?? ''
  return BigInt(Date.parse(value.replace(/\.\d+/, ''))) * 1000n + BigInt(fraction.padEnd(6, '0'))
}

function validateNotice(notice) {
  fields(notice, ['id', 'level', 'title', 'message', 'starts_at', 'ends_at'],
    ['min_app_version', 'max_app_version', 'guide_path'])
  assert(['info', 'warning'].includes(notice.level), '未知公告级别')
  plainText(notice.title, 80)
  plainText(notice.message, 500)
  assert(micros(notice.starts_at) < micros(notice.ends_at), '结束时间必须晚于开始时间')
  const { min_app_version: min, max_app_version: max, guide_path: path } = notice
  for (const version of [min, max]) {
    if (version != null) assert(isAppVersion(version), '无效的脚本版本')
  }
  if (min && max) {
    const upper = versionParts(max)
    const diff = versionParts(min).map((v, i) => v - upper[i]).find(d => d !== 0n)
    assert(diff === undefined || diff < 0n, '版本范围无效')
  }
  if (path != null) {
    assert(typeof path === 'string' && path.length <= 200
      && /^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*(?:\.html|\/)?$/.test(path), '无效的手册相对路径')
  }
}

export function validatePlayerCatalog(key, doc) {
  assert(key === 'presets' || key === 'notices')
  fields(doc, ['schema', 'version', 'updated_at', key])
  assert.equal(doc.schema, 2)
  assert(typeof doc.version === 'string' && doc.version.isWellFormed()
    && integer([...doc.version].length, 1, 80) && !/\p{White_Space}/u.test(doc.version), '无效的批次版本')
  assert(isTime(doc.updated_at), '无效的更新时间')
  const presets = key === 'presets'
  list(doc[key], presets ? 1 : 0, presets ? 24 : 32, item => item.id)
  for (const item of doc[key]) {
    assert(typeof item.id === 'string' && item.id.length <= 64
      && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id), '无效的条目 ID')
    try {
      if (presets) validatePreset(item)
      else validateNotice(item)
    } catch (error) {
      throw new Error(key + '/' + item.id + ' ' + error.message, { cause: error })
    }
  }
}
