import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { downloadRoot, findDesktopRelease, releasesApi, validDesktopPin } from '../lib/desktop.mjs'
import pinned from '../data/desktop.json' with { type: 'json' }
import current from '../data/release.json' with { type: 'json' }

const indexName = 'desktop-latest.json'
const sumsName = 'desktop-SHA256SUMS.txt'
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

// Compare all three sources before replacing the last working offline copy.
export function pinDesktopRelease(row, indexBytes, sumBytes) {
  const release = findDesktopRelease([row])
  assert(release, '缺少有效的桌面发布')
  const root = downloadRoot(release.tag)
  function asset(name) {
    const entry = row.assets.find(a => a.name === name)
    assert(entry?.state === 'uploaded' && entry.browser_download_url === root + name, name + ' 直链或状态不符')
    return entry
  }
  for (const [name, bytes] of [[indexName, indexBytes], [sumsName, sumBytes]]) {
    const entry = asset(name)
    assert(entry.size === bytes.length && entry.digest === 'sha256:' + sha256(bytes), name + ' 长度或摘要不符')
  }
  const index = JSON.parse(indexBytes)
  assert.equal(index.tag, release.tag)
  if (/^[0-9a-f]{40}$/.test(row.target_commitish)) assert.equal(index.commit, row.target_commitish)
  assert.deepEqual(index.files.toSorted(), release.files.map(f => f.name).sort(), '桌面文件列表不符')
  const sums = new Map()
  for (const line of sumBytes.toString('utf8').trimEnd().split(/\r?\n/)) {
    const match = line.match(/^([a-f0-9]{64})  (\S+)$/)
    assert(match && !sums.has(match[2]), '校验清单格式不符或重复')
    sums.set(match[2], match[1])
  }
  assert.equal(sums.size, release.files.length + 1)
  assert.equal(sums.get(indexName), sha256(indexBytes))
  const files = release.files.map(file => {
    assert.equal(file.sha256, sums.get(file.name), file.name + ' SHA-256 不符')
    return { ...file, url: asset(file.name).browser_download_url }
  })
  const pin = { tag: release.tag, version: index.version, commit: index.commit, files }
  assert(validDesktopPin(pin), '安装包或发布信息不完整，保留原记录')
  return pin
}

// Maintainer-only refresh. Never download installer binaries into the site.
async function readMetadata(root, name) {
  const response = await fetch(root + name, { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw Error(name + ' 下载失败 ' + response.status)
  assert(Number(response.headers.get('content-length')) <= 64 * 1024, name + ' 体积异常')
  return Buffer.from(await response.arrayBuffer())
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  assert.equal(current.verified.version, current.version, '请先核对目标 Release 的提交和预构建包，更新 release.json 中的 verified')
  const response = await fetch(releasesApi, { redirect: 'error', signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw Error('GitHub Release 查询失败 ' + response.status)
  const rows = await response.json()
  const candidate = findDesktopRelease(rows.filter(r => r.tag_name === current.version), pinned)
  if (candidate) {
    const row = rows.find(r => r.tag_name === candidate.tag)
    const root = downloadRoot(candidate.tag)
    const [index, sums] = await Promise.all([readMetadata(root, indexName), readMetadata(root, sumsName)])
    const release = pinDesktopRelease(row, index, sums)
    assert.equal(release.commit,current.verified.sha,'正式版提交与下载清单不符')
    writeFileSync(new URL('../data/desktop.json', import.meta.url), JSON.stringify(release, null, 2) + '\n')
    console.log(release.tag, release.commit, release.files.length, '个安装包，直链和 SHA-256 已核对并保存')
  } else {
    console.log('未找到指定正式版的完整桌面包，保留原记录。')
  }
}
