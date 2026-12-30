import assert from 'node:assert/strict'
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { collect } from '../lib/calendar-sync.mjs'
import codes from '../data/codes.json' with { type: 'json' }
import manual from '../data/calendar-manual.json' with { type: 'json' }

async function fetchText(url) {
  const request = () => fetch(url, { redirect: 'error', signal: AbortSignal.timeout(25_000) })
  const response = await request().catch(error => {
    if (error.cause?.code !== 'UND_ERR_CONNECT_TIMEOUT') throw error
    return request()
  })
  assert(response.ok, url + ' HTTP ' + response.status)
  const chunks = []
  let size = 0
  for await (const part of response.body) {
    size += part.byteLength
    assert(size <= 5 * 1024 * 1024, '上游响应超过 5 MiB')
    chunks.push(part)
  }
  assert(size, url + ' 返回空正文')
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
}

export async function syncCalendar({ path = 'data/calendar.json', load = fetchText, dryRun = false, now } = {}) {
  const previous = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined
  const result = await collect({ load, manual, codes, previous, now })
  if (result.changed && !dryRun) {
    const tmp = path + '.' + process.pid + '.tmp'
    try {
      writeFileSync(tmp, JSON.stringify(result.doc, null, 2) + '\n', { flag: 'wx' })
      renameSync(tmp, path)
    } finally {
      rmSync(tmp, { force: true })
    }
  }
  return result
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const dryRun = process.argv.includes('--dry-run')
  const { doc, changed, sources, known } = await syncCalendar({ dryRun })
  console.log('国服', doc.version.number, doc.version.name, sources.length, '篇公告', doc.events.length, '个时段')
  console.log(sources.join('\n'))
  console.log('比对国服兑换码', known, '条，待复核线索', doc.code_candidates.length)
  console.log(!changed ? '无实质变化，保留原文件' : dryRun ? '试运行，未写入' : '日历已更新')
}
