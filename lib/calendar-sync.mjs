import assert from 'node:assert/strict'
import Ajv from 'ajv'
import { parse } from 'parse5'
import schema from '../schemas/calendar.schema.json' with { type: 'json' }
import { isTime, validateCodes } from './codes.mjs'
import { cnTime, endTime, status } from './calendar.mjs'

const validate = new Ajv({ strict: true }).compile(schema)
const announcement = new RegExp(schema.definitions.announcement.pattern)
const compare = (a, b) => a < b ? -1 : Number(a > b)
const key = event => event.kind + '/' + event.name
const unique = list => assert.equal(new Set(list).size, list.length, '重复日历条目')
const ordered = (a, b) => compare(a.end_at, b.end_at) || compare(a.start_at, b.start_at) || compare(key(a), key(b))
const day = 86_400_000

export function validateCalendar(doc) {
  assert(validate(doc), JSON.stringify(validate.errors))
  assert(isTime(doc.updated_at))
  for (const entry of [doc.version, ...doc.events]) {
    assert(isTime(entry.start_at) && isTime(entry.end_at) && entry.start_at < entry.end_at, entry.name + ' 起止时间错误')
    assert(Date.parse(entry.end_at) - Date.parse(entry.start_at) <= 100 * day, '超长活动周期')
  }
  for (const cycle of doc.cycles) assert(isTime(cycle.anchor))
  unique(doc.cycles.map(c => c.name))
  unique(doc.events.map(key))
  unique(doc.code_candidates.map(c => c.code.toUpperCase()))
  assert(doc.events.some(e => e.kind === 'event') && doc.events.some(e => e.kind === 'character'), '缺少活动或角色卡池')
  assert.deepEqual(doc.events, doc.events.toSorted(ordered), '日历顺序不稳定')
  return doc
}

// Only read data from the official list. Never evaluate remote JavaScript.
export function readFeed(js) {
  const body = js.match(/^\s*var\s+newsdataObj\s*=\s*(\{[\s\S]*\})\s*;?\s*$/)?.[1]
  assert(body, '官网列表格式变化')
  const { pc } = JSON.parse(body.replace(/,\s*([}\]])/g, '$1'))
  assert(Array.isArray(pc.gamebroad) && pc.gamebroad.length && Array.isArray(pc.gameevent), '官网公告为空')
  return [...pc.gamebroad, ...pc.gameevent].map(({ title, url, time }) => {
    const source = 'https://yh.wanmei.com' + url
    assert(announcement.test(source) && title?.trim() && isTime(time + 'T00:00:00+08:00'), '公告地址或标题异常')
    return { title, source, time }
  })
}

function className(node, name) {
  return node.attrs?.some(a => a.name === 'class' && a.value.split(/\s+/).includes(name))
}
function text(node) {
  if (node.nodeName === '#text') return node.value
  if (['script', 'style', 'template'].includes(node.tagName)) return ''
  return (node.childNodes ?? []).map(text).join('')
}
function article(html) {
  const lines = []
  let title = ''
  function visit(node, inArticle) {
    if (className(node, 'articleTitle')) title = text(node).trim()
    if (inArticle && node.tagName === 'p') {
      const line = text(node).trim()
      if (line) lines.push(line)
    } else {
      for (const child of node.childNodes ?? []) visit(child, inArticle || className(node, 'articleContent'))
    }
  }
  visit(parse(html), false)
  assert(title && lines.length, '官网正文为空或结构变化')
  return { title, lines }
}

function period(line, version, maintenance) {
  const range = line.replace(/\s/g, '').replaceAll('：', ':').match(
    /^(?:活动|开放|开启)时间:(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日((?:版本|维护)?更新后|\d{1,2}:\d\d)[-–—~至](?:(\d{4})年)?(\d{1,2})月(\d{1,2})日(\d{1,2}:\d\d)$/
  )
  assert(range, '无法识别公告时段 ' + line)
  const [, y, m, d, h, ey, em, ed, eh] = range
  const year = Number(y || version.start_at.slice(0,4)) + Number(!y && +m < +version.start_at.slice(5,7))
  const pad = n => n.padStart(2, '0')
  const stamp = (yy, mm, dd, time) => yy + '-' + pad(mm) + '-' + pad(dd) + 'T' + time.padStart(5,'0') + ':00+08:00'
  const start = stamp(year, m, d, h.endsWith('后') ? maintenance : h)
  const end = stamp(ey || year + Number(+em < +m), em, ed, eh)
  assert(start >= version.start_at && end <= version.end_at, '公告时间超出版本范围 ' + line)
  return { start_at: start, end_at: end }
}

export function extractArticle(html, source, version) {
  const { title, lines } = article(html)
  if (source === version.source) {
    assert(title.includes(version.number + '版本「' + version.name + '」更新公告'), '图鉴与官网版本不符')
  }
  const maintenance = lines.join('\n').match(/维护时间[：:]\s*\d+年\d+月\d+日\s*\d+:\d+\s*[-–—]\s*(\d+:\d+)/)?.[1]
    ?? version.start_at.slice(11,16)
  const events = [], candidates = []
  for (const [i, line] of lines.entries()) {
    // Only a labelled, complete alphanumeric value can enter manual review.
    const candidate = line.match(/^(?:[●·]\s*)?(?:礼包码|兑换码)[：:]\s*([a-zA-Z0-9]{6,24})\s*$/)?.[1]
    if (candidate && /[A-Za-z]/.test(candidate) && /\d/.test(candidate)) candidates.push({ code: candidate, source })
    if (!/^(活动|开放|开启)时间[：:]/.test(line)) continue
    const heading = lines[i-1] || ''
    const name = heading.match(/「([^」]+)」/)?.[1]
    if (!name) continue
    const banner = heading.match(/限定\s*S\s*级(角色|弧盘)/)?.[1]
    if (!banner && !/活动|盲盒|环期赏令/.test(heading)) continue
    const kind = banner ? (banner === '角色' ? 'character' : 'weapon') : 'event'
    events.push({
      name, kind, ...(banner ? { rerun: heading.includes('返场') } : {}),
      ...period(line, version, maintenance), source, module: null
    })
  }
  return { events, candidates }
}

export function getVersion(codex, now) {
  const { syncMeta, stale, needsInitialSync } = codex
  assert(syncMeta?.status === 'ok' && !needsInitialSync, '图鉴同步状态异常')
  assert(stale === false || (stale === true && syncMeta.sources?.nteCalendar?.ok === true), '图鉴缓存过期且日历源未同步')
  const cn = codex.versions.filter(v => v.server === 'cn')
  assert.equal(cn.length, 1)
  const { version, name, startMs, endMs, sourceUrl, origin } = cn[0]
  assert(origin === 'official_cn' && announcement.test(sourceUrl), '缺少国服公告')
  assert(Number.isSafeInteger(startMs) && Number.isSafeInteger(endMs) && startMs <= now && now < endMs + 60_000, '图鉴版本已过期或未开始')
  return { number: version, name, start_at: cnTime(startMs), end_at: cnTime(endMs), source: sourceUrl }
}

export async function collect({ load, manual, codes, previous, now = Date.now() }) {
  validateCodes(codes)
  const codex = JSON.parse(await load('https://nte-codex.cloud.run/api/codex'))
  const version = getVersion(codex, now)
  const main = await load('https://yh.wanmei.com/main.html')
  const feedUrl = main.match(/src="(https:\/\/yh\.wanmei\.com\/include\/newsData\d+\.js)"/)?.[1]
  assert(feedUrl, '找不到官网公告列表')
  const feed = readFeed(await load(feedUrl))
  const sources = new Set([version.source])
  for (const item of feed) {
    const published = Date.parse(item.time + 'T00:00:00+08:00')
    if (published >= Date.parse(version.start_at) - 2 * day ||
        (published >= Date.parse(version.start_at) - 14 * day && item.title.includes(version.number + '版本前瞻'))) {
      sources.add(item.source)
    }
  }
  assert(sources.size <= 16)
  const events = new Map(), clues = new Map()
  const known = new Set(codes.filter(c => c.region === '国服').map(c => c.code.toUpperCase()))
  for (const source of sources) {
    const result = extractArticle(await load(source), source, version)
    if (source === version.source) {
      assert(result.events.some(e => e.kind === 'event') && result.events.some(e => e.kind === 'character') &&
        result.events.some(e => e.kind === 'weapon') && result.events.some(e => e.end_at === version.end_at), '版本公告提取不完整')
    }
    for (const entry of result.events) {
      assert(!events.has(key(entry)), '公告条目冲突 ' + entry.name)
      if (entry.kind === 'event' && Object.hasOwn(manual.bindings, entry.name)) entry.module = manual.bindings[entry.name]
      events.set(key(entry), entry)
    }
    for (const clue of result.candidates) if (!known.has(clue.code.toUpperCase())) clues.set(clue.code.toUpperCase(), clue)
  }
  const banners = codex.activeBanners.cn.filter(b => b.bannerTier === 'S')
  assert(banners.length > 0, '国服 S 卡池为空')
  for (const banner of banners) {
    const name = banner.bannerNameZh.match(/「([^」]+)」/)?.[1]
    const entry = events.get('character/' + name)
    assert(entry && cnTime(banner.endMs) === entry.end_at && entry.source === banner.sourceUrl, '卡池时间或公告不符 ' + name)
    assert(status(entry, now) === '进行中', '图鉴卡池不在开放期 ' + name)
  }
  unique(manual.events.map(key))
  for (const entry of manual.events) events.set(key(entry), entry)
  if (previous) {
    validateCalendar(previous)
    assert(version.start_at >= previous.version.start_at, '拒绝版本回滚')
    for (const old of previous.events) {
      if (status(old, now) !== '已结束') assert(events.has(key(old)), '缺失未结束的活动 ' + old.name)
    }
  }
  const doc = validateCalendar({
    schema: 1, region: 'cn', updated_at: previous?.updated_at ?? cnTime(now), version,
    events: [...events.values()].sort(ordered), cycles: manual.cycles,
    code_candidates: [...clues.values()].sort((a,b) => compare(a.code,b.code))
  })
  const changed = JSON.stringify(previous) !== JSON.stringify(doc)
  if (changed) doc.updated_at = cnTime(now)
  return { doc, changed, sources: [...sources], known: known.size }
}
