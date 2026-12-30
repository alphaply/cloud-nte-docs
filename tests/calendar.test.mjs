import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  cnTime, endTime, eventGroups, nextCycle, remaining, status, timelineAxis, timelineBar, timePosition
} from '../lib/calendar.mjs'
import { collect, extractArticle, validateCalendar } from '../lib/calendar-sync.mjs'
import { syncCalendar } from '../scripts/calendar.mjs'
import calendar from '../data/calendar.json' with { type: 'json' }
import manual from '../data/calendar-manual.json' with { type: 'json' }

const source = 'https://yh.wanmei.com/news/gamebroad/20261216/265608.html'
const now = Date.parse('2026-12-27T11:00:00+08:00')
const version = {
  number: '1.6', name: '测试', source,
  start_at: '2026-12-17T11:00:00+08:00', end_at: '2027-01-28T05:59:00+08:00'
}
const title = '1.6版本「测试」更新公告'
const range = '12月17日版本更新后 - 1月28日05:59'
const html = '<h1 class="articleTitle">' + title + '</h1><div class="articleContent">' +
  ['● 全新限定S级角色「甲」', '开放时间：12月17日版本更新后-1月7日05:59',
    '● 限定S级弧盘「武器」返场', '开放时间：' + range,
    '● 「异象竞逐」限时活动','活动时间：' + range, '● 「短期」限时活动','活动时间：12月25日10:00-1月4日04:59',
    '兑换码：ABC123', '兑换码：REWARD', '礼包码：123456', '兑换码：ABC123-错误', '说明：BAD123', 'UID：999999']
    .map(line => '<p><b>' + line + '</b></p>').join('') + '</div>'

function fixture(article = html, patch = {}) {
  const codex = {
    syncMeta: { status: 'ok' }, stale: false, versions: [{
      server:'cn', origin:'official_cn', name:version.name, version:version.number, sourceUrl:source,
      startMs: Date.parse(version.start_at), endMs: Date.parse(version.end_at)
    }],
    activeBanners:{cn:[{bannerTier:'S',bannerNameZh:'限定S级角色「甲」',sourceUrl:source,endMs:Date.parse('2027-01-07T05:59:00+08:00')}]},
    ...patch
  }
  const pc = { gamebroad:[{ title, time:'2026-12-16', url:new URL(source).pathname }], gameevent:[] }
  return async url => {
    if (url.endsWith('/codex')) return JSON.stringify(codex)
    if (url.endsWith('/main.html')) return '<script src="https://yh.wanmei.com/include/newsData1.js"></script>'
    if (url.endsWith('.js')) return 'var newsdataObj = ' + JSON.stringify({pc}) + ';'
    assert.equal(url, source)
    return article
  }
}

test('extract cross-year periods, labelled code candidates and explicit bindings', async () => {
  const result = await collect({ load:fixture(), manual, codes:[], now })
  assert.equal(result.doc.events[0].end_at,'2027-01-04T04:59:00+08:00')
  assert.equal(result.doc.events.find(e => e.name === '异象竞逐').module, 'anomaly_chess')
  assert.deepEqual(result.doc.code_candidates, [{code:'ABC123',source}])
  const curated = { ...result.doc.events[0], end_at:'2027-01-04T06:00:00+08:00', module:'bagel' }
  const { doc } = await collect({ load:fixture(), manual:{...manual,events:[curated]}, codes:[], now })
  assert.deepEqual(doc.events[0], curated)
  assert.throws(() => extractArticle(html.replace(title, '变更'), source, version))
  assert.throws(() => validateCalendar({ ...doc, events:[] }))
  assert.throws(() => validateCalendar({ ...doc, events:[...doc.events,curated] }))
  assert.throws(() => validateCalendar({ ...doc, unexpected:true }))
})

test('a stale codex still needs a successful calendar source and ongoing CN banners', async () => {
  const syncMeta = { status:'ok', sources:{ nteCalendar:{ ok:true } } }
  const load = fixture(html, { stale:true, syncMeta })
  const end = Date.parse('2027-01-07T05:59:00+08:00')
  const options = { load, manual, codes:[], now }
  const { doc } = await collect({ ...options, now:end+59_999 })
  assert.equal(doc.version.number, version.number)
  await assert.rejects(collect({ ...options, now:end+60_000 }), /卡池不在开放期/)
  await assert.rejects(collect({ ...options, now:Date.parse(version.end_at)+60_000 }), /版本已过期/)
  for (const patch of [
    { needsInitialSync:true }, { syncMeta:{ ...syncMeta, status:'error' } },
    { syncMeta:{ status:'ok', sources:{ nteCalendar:{ ok:false } } } }
  ]) {
    await assert.rejects(collect({ ...options, load:fixture(html, { stale:true, syncMeta, ...patch }) }), /图鉴/)
  }
})

test('retry a connection timeout once without retrying HTTP errors', async t => {
  const timeout = new TypeError('fetch failed', { cause:{ code:'UND_ERR_CONNECT_TIMEOUT' } })
  const load = fixture()
  let attempts = 0
  const request = t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/main.html') && ++attempts === 1) throw timeout
    return new Response(await load(url))
  })
  const dir = mkdtempSync(join(tmpdir(),'calendar-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const options = { path:join(dir,'calendar.json'), now, dryRun:true }
  await syncCalendar(options)
  assert.equal(attempts, 2)
  request.mock.resetCalls()
  request.mock.mockImplementation(async () => { throw timeout })
  await assert.rejects(syncCalendar(options), timeout)
  assert.equal(request.mock.callCount(), 2)
  request.mock.resetCalls()
  request.mock.mockImplementation(async () => new Response('', { status:403 }))
  await assert.rejects(syncCalendar(options), /HTTP 403/)
  assert.equal(request.mock.callCount(), 1)
})

test('idempotent file writes, no pollution on upstream error, omissions, malformed dates or mismatched banners', async t => {
  const dir = mkdtempSync(join(tmpdir(),'calendar-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const path = join(dir,'calendar.json')
  await syncCalendar({ load:fixture(), path, now })
  const before = readFileSync(path)
  assert.equal((await syncCalendar({ load:fixture(), path, now:now+3600000 })).changed,false)
  for (const load of [
    async () => { throw Error('offline') }, async () => '', fixture(''), fixture(html,{stale:true}),
    fixture(html,{versions:[]}), fixture(html,{activeBanners:{cn:[]}}),
    fixture(html.replace('12月25日','12月32日')), fixture(html.replace('1月4日','12月22日')),
    fixture(html.replace('短期','错误')), fixture(html.replace('1月7日','1月8日')),
    fixture(html.replace('1月4日04:59','维护后')), fixture(html.replace('武器',''))
  ]) {
    await assert.rejects(syncCalendar({ load, path, now }))
    assert.deepEqual(readFileSync(path),before)
  }
  writeFileSync(path, 'broken')
  await assert.rejects(syncCalendar({ load:fixture(), path, now }))
  assert.equal(readFileSync(path,'utf8'),'broken')
})

test('CN deadline minutes, weekly and fortnightly boundaries do not depend on the host timezone', () => {
  const end = Date.parse(version.end_at)
  assert.equal(status(version,Date.parse(version.start_at)-1),'即将开始')
  assert.equal(status(version,end+59_999),'进行中')
  assert.equal(status(version,end+60_000),'已结束')
  assert.equal(remaining(end+1, end),'00 时 01 分')
  const [weekly, season] = manual.cycles
  assert.equal(cnTime(nextCycle(weekly,now).next),'2026-12-28T05:00:00+08:00')
  const reset = nextCycle(season,now).next
  assert.equal(cnTime(reset),'2027-01-08T05:00:00+08:00')
  assert.equal(nextCycle(season,reset).season,18)
  assert.equal(nextCycle(season,reset).title,null)
  validateCalendar(calendar)
})

test('the version axis spans precise endpoints and marks Beijing weeks across New Year', () => {
  const axis = timelineAxis(version, [])
  assert.equal(axis.start, Date.parse(version.start_at))
  assert.equal(axis.end, Date.parse('2027-01-28T06:00:00+08:00'))
  assert.deepEqual(axis.ticks.map(t => t.label), ['12/17','12/24','12/31','01/07','01/14','01/21','01/28'])
  assert.equal(axis.ticks[3].at, timePosition(Date.parse('2027-01-07T00:00:00+08:00'), axis))
  assert.equal(timePosition(axis.start - 1, axis), 0)
  assert.equal(timePosition((axis.start + axis.end) / 2, axis), 50)
  assert.equal(timePosition(axis.end + 1, axis), 100)
  assert.deepEqual(timelineBar(version, axis, axis.start), { from:0, to:100, elapsed:0 })
  assert.deepEqual(timelineBar(version, axis, axis.end), { from:0, to:100, elapsed:100 })
})

test('outlying events extend the axis in both directions, down to the minute', () => {
  const period = { start_at:'2026-12-31T23:30:00+08:00', end_at:'2027-01-01T00:29:00+08:00' }
  const before = { ...period, start_at:'2026-12-31T23:00:00+08:00' }
  const after = { ...period, end_at:'2027-01-01T00:59:00+08:00' }
  const axis = timelineAxis(period, [before, after])
  assert.deepEqual(axis.ticks, [{ at:0, label:'12/31' }, { at:100, label:'01/01' }])
  assert.deepEqual(timelineBar(period, axis, Date.parse('2027-01-01T00:00:00+08:00')),
    { from:25, to:75, elapsed:50 })
  assert.equal(timelineBar(period, axis, axis.start).elapsed, 0)
  assert.equal(timelineBar(period, axis, axis.end).elapsed, 100)
  assert.ok(timelineBar(period, axis, endTime(period) - 1).elapsed < 100)
  assert.equal(timelineBar(period, axis, endTime(period)).elapsed, 100)
  const lastHour = { ...before, end_at:'2026-12-31T23:59:00+08:00' }
  assert.deepEqual(timelineAxis(lastHour, []).ticks.map(t => t.label), ['23:00', '23:59'])
})

test('filters retain both banner kinds, the original deadline order and finished events', () => {
  const items = [{ kind:'weapon' }, { kind:'event', state:'已结束' }, { kind:'character' }, { kind:'event' }]
  const banners = { name:'卡池', items:[items[0], items[2]] }
  const events = { name:'限时活动', items:[items[1], items[3]] }
  assert.deepEqual(eventGroups(items), [banners, events])
  assert.deepEqual(eventGroups(items, '卡池'), [banners])
  assert.deepEqual(eventGroups(items, '限时活动'), [events])
  assert.deepEqual(eventGroups(events.items, '卡池'), [])
  assert.deepEqual(eventGroups([]), [])
})

test('compact countdown keeps minute precision in the final day', () => {
  assert.equal(remaining(now + 38 * 3600000, now, true), '1 天 14 时')
  assert.equal(remaining(now + 75 * 60000, now, true), '01 时 15 分')
  assert.equal(remaining(now + 1, now, true), '00 时 01 分')
  assert.equal(remaining(now, now, true), '已结束')
})
