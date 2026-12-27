import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cnTime, nextCycle, remaining, status } from '../lib/calendar.mjs'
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
