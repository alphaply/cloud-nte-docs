import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import {
  browserPlatform, desktopDownloads, desktopVersion, detectPlatform, downloadLinks, findDesktopRelease,
  platforms, releasesPage, validDesktopPin, validDesktopRelease
} from '../lib/desktop.mjs'
import { pinDesktopRelease } from '../scripts/desktop.mjs'
import desktop from '../data/desktop.json' with { type: 'json' }

const mac = { platform: 'MacIntel', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }
const win = { platform: 'Win32', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }

test('platform detection works without browser globals and avoids guessing a Mac chip from frozen UA', async () => {
  assert.equal(detectPlatform(win), 'windows')
  assert.equal(detectPlatform({ platform: 'Linux x86_64' }), 'linux')
  assert.equal(detectPlatform({ platform: 'MacARM64' }), 'mac-arm')
  assert.equal(detectPlatform(mac), 'mac')
  assert.equal(detectPlatform(mac, { architecture: 'x86', bitness: '64' }), 'mac-intel')
  assert.equal(await browserPlatform({ ...mac, userAgentData: {
    platform: 'macOS', async getHighEntropyValues(keys) {
      assert.deepEqual(keys, ['architecture', 'bitness'])
      return { architecture: 'arm', bitness: '64' }
    }
  } }), 'mac-arm')
  assert.equal(await browserPlatform({ ...mac, userAgentData: {
    getHighEntropyValues() { throw Error('browser denied hints') }
  } }), 'mac')
  assert.equal(detectPlatform({}), 'unknown')
})

test('mobile, iPad desktop mode, ARM Linux and 32-bit Windows never receive an x64 recommendation', () => {
  for (const nav of [
    { userAgent: 'Linux; Android 14' }, { ...mac, maxTouchPoints: 5 }, { userAgent: 'iPhone; like Mac OS X' },
    { platform: 'Linux x86_64', userAgentData: { mobile: true } }, { userAgent: 'X11; CrOS x86_64' }
  ]) assert.equal(detectPlatform(nav), 'mobile')
  assert.equal(detectPlatform({ platform: 'Linux aarch64' }), 'unsupported')
  assert.equal(detectPlatform(win, { architecture: 'arm' }), 'unsupported')
  assert.equal(detectPlatform(win, { bitness: '32' }), 'unsupported')
})

const asset = name => ({ name, size: 45000001, state: 'uploaded', browser_download_url: 'https://untrusted.invalid/' })
const checksum = asset('desktop-SHA256SUMS.txt')
const tag = 'v0.2.0.1'
const suffixes = [
  'windows-x64.exe', 'windows-x64-zh-CN.msi', 'windows-x64-en-US.msi',
  'macos-arm64.dmg', 'macos-arm64.app.zip', 'macos-x64.dmg', 'macos-x64.app.zip',
  'linux-x64.AppImage', 'linux-x64.deb'
]
const packages = suffixes.map(suffix => asset('Cloud-NTE-1.2.3-' + suffix))
const release = { tag_name: tag, assets: [checksum, ...packages, asset('desktop-latest.json'), asset('source.zip')] }

test('home and installer show the desktop version independently of the script tag', () => {
  const stable = findDesktopRelease([release])
  assert.equal(desktopVersion(stable), 'v1.2.3')
  assert.equal(desktopVersion({ ...stable, tag:'desktop-v1.2.3-preview.12' }), 'v1.2.3')
  assert.equal(desktopVersion(desktop), 'v' + desktop.version)
})

test('staged downloads use only the target tag and filenames, never stale sizes or hashes', () => {
  const staged = desktopDownloads('v1.0.1', { ...desktop, tag:'v0.9.0' })
  assert.equal(staged.version, 'v1.0.1')
  assert.equal(staged.releaseUrl, releasesPage + '/tag/v1.0.1')
  for (const system of staged.systems) {
    const name = 'Cloud-NTE-1.0.1-' + system.suffix
    assert.deepEqual(system.file, { name, url:releasesPage + '/download/v1.0.1/' + name })
  }
  const verified = desktopDownloads(desktop.tag, desktop)
  assert.equal(verified.version, desktopVersion(desktop))
  for (const system of verified.systems) assert.deepEqual(system.file, downloadLinks(desktop,system)[0])
  assert.throws(() => desktopDownloads('../latest',desktop))
})

test('verified attachment names use a fixed repository and release tag, including both Linux formats', () => {
  const pinned = findDesktopRelease([{ tag_name: 'v0.2.0.2', assets: [asset('prebuilt.zip')] }, release])
  assert(validDesktopRelease(pinned))
  assert.deepEqual(pinned.files, packages.map(({ name, size }) => ({ name, size })))
  const links = platforms.flatMap(platform => downloadLinks(pinned, platform))
  assert.equal(links.length, 9)
  assert.deepEqual(platforms.map(p => downloadLinks(pinned,p)[0].suffix), [
    'windows-x64.exe', 'macos-arm64.dmg', 'macos-x64.dmg', 'linux-x64.AppImage'
  ])
  assert.deepEqual(downloadLinks(pinned,platforms[3]).map(l => l.suffix), ['linux-x64.AppImage','linux-x64.deb'])
  for (const [index, link] of links.entries()) {
    assert.equal(link.url, releasesPage + '/download/' + tag + '/' + packages[index].name)
    assert.equal(link.size, '42.9 MiB')
    assert.equal(link.checksum, releasesPage + '/download/' + tag + '/desktop-SHA256SUMS.txt')
  }
  assert.deepEqual(downloadLinks(pinned, undefined), [])
  assert.deepEqual(downloadLinks({ ...pinned, tag: '../latest' }, platforms[0]), [])
})

test('ignore unpublished or malformed packages, drafts and ordinary script prereleases', () => {
  assert.throws(() => findDesktopRelease({ message: 'rate limited' }))
  for (const item of [
    { ...release, draft: true }, { ...release, prerelease: true },
    { ...release, tag_name: 'v1.2.3/../download' }, { ...release, assets: packages },
    { ...release, assets: [checksum, { ...packages[0], state: 'pending' }] },
    { ...release, assets: [checksum, { ...packages[0], size: 0 }] },
    { ...release, assets: [checksum, asset('Cloud-NTE-1.0.0-other-windows-x64.exe')] },
    { ...release, assets: [checksum, asset('Cloud-NTE-1.0.0-windows-x64.exe?token=test')] },
    { ...release, assets: [checksum, asset('Cloud-NTE-1.0.0-macos-arm64.zip')] },
    { ...release, assets: [checksum, asset('Cloud-NTE-1.0.0-windows-x64-de-DE.msi')] },
    { ...release, assets: [checksum, packages[0], packages[0]] },
    { ...release, assets: [checksum, packages[0], asset('Cloud-NTE-1.0.0-macos-arm64.app.zip')] }
  ]) assert.equal(findDesktopRelease([item]), null)
  assert.deepEqual(downloadLinks(null, platforms[0]), [])
  const partial = findDesktopRelease([{ ...release, assets: [checksum, packages[0]] }])
  assert.deepEqual(downloadLinks(partial, platforms[1]), [])
})

test('the offline pin includes nine exact URLs, sizes and hashes, with no dependency on API lookups', () => {
  assert(validDesktopPin(desktop))
  const links = platforms.flatMap(platform => downloadLinks(desktop, platform))
  assert.deepEqual(links.map(link => link.suffix), suffixes)
  for (const link of links) {
    const name = 'Cloud-NTE-' + desktop.version + '-' + link.suffix
    assert.equal(link.url, releasesPage + '/download/' + desktop.tag + '/' + name)
    assert.deepEqual(desktop.files.find(f => f.name === name), {
      name, size: link.bytes, sha256: link.sha256, url: link.url
    })
    assert.equal(link.format, link.suffix.endsWith('.app.zip') ? '.app.zip' : '.' + link.suffix.split('.').at(-1))
  }
  const [first, ...rest] = desktop.files
  assert(!validDesktopPin({ ...desktop, files: rest }))
  for (const change of [{ sha256: undefined }, { url: undefined }, { url: 'https://untrusted.invalid/' },
    { size: 0 }, { sha256: 'a'.repeat(63) }, { name: rest[0].name }]) {
    assert(!validDesktopPin({ ...desktop, files: [{ ...first, ...change }, ...rest] }))
  }
  assert(!validDesktopPin({ ...desktop, commit: 'not-a-commit' }))
  assert(!validDesktopPin({ ...desktop, version: '1.2.3.4' }))
})

test('sync verifies GitHub URLs and hashes against both release metadata files before pinning', () => {
  const sha = raw => createHash('sha256').update(raw).digest('hex')
  const commit = '1'.repeat(40)
  const files = packages.map(f => f.name)
  const index = Buffer.from(JSON.stringify({ tag, commit, version: '1.2.3', files }))
  const sums = Buffer.from([...files.map(name => sha(name) + '  ' + name),
    sha(index) + '  desktop-latest.json'].join('\n') + '\n')
  const entry = (name, bytes) => ({ ...asset(name), size: bytes.length, digest: 'sha256:' + sha(bytes),
    browser_download_url: releasesPage + '/download/' + tag + '/' + name })
  const row = { ...release, target_commitish: commit, assets: [
    ...files.map(name => entry(name, Buffer.from(name))),
    entry('desktop-latest.json', index), entry('desktop-SHA256SUMS.txt', sums)
  ] }
  const pin = pinDesktopRelease(row, index, sums)
  assert(validDesktopPin(pin))
  assert.equal(pin.commit, commit)
  assert.throws(() => pinDesktopRelease(row, index.subarray(1), sums))
  assert.throws(() => pinDesktopRelease(row, index, sums.subarray(1)))
  assert.throws(() => pinDesktopRelease({ ...row, target_commitish: '0'.repeat(40) }, index, sums))
  for (const change of [{ digest: 'sha256:' + 'a'.repeat(64) }, { digest: null },
    { browser_download_url: 'https://untrusted.invalid/' }, { state: 'pending' }]) {
    const modified = structuredClone(row)
    Object.assign(modified.assets[0], change)
    assert.throws(() => pinDesktopRelease(modified, index, sums))
  }
})

test('only the version-matched desktop preview is eligible when no stable installer exists', () => {
  const preview = { ...release, tag_name: 'desktop-v1.2.3-preview.2', prerelease: true }
  assert.equal(findDesktopRelease([preview]).tag, preview.tag_name)
  assert.equal(findDesktopRelease([preview, release]).tag, release.tag_name)
  const current = findDesktopRelease([release])
  assert.equal(findDesktopRelease([preview], current), null)
  assert.equal(findDesktopRelease([preview], findDesktopRelease([preview])).tag, preview.tag_name)
  assert.equal(findDesktopRelease([release], findDesktopRelease([preview])).tag, release.tag_name)
  for (const tag_name of ['desktop-v1.2.3-preview.0', 'desktop-v1.2.4-preview.1', 'desktop-v1.2.3-rc.1']) {
    assert.equal(findDesktopRelease([{ ...preview, tag_name }]), null)
  }
  assert.equal(findDesktopRelease([{ ...preview, prerelease: false }]), null)
})

test('GitHub supplied installer hashes are pinned only for SHA-256', () => {
  const sha256 = 'b'.repeat(64)
  for (const digest of ['sha256:' + sha256, 'sha256:' + sha256.slice(1), 'sha1:' + sha256, null]) {
    const assets = [checksum, { ...packages[0], digest }]
    const result = findDesktopRelease([{ ...release, assets }])
    const [link] = downloadLinks(result, platforms[0])
    assert.equal(link.sha256, digest === 'sha256:' + sha256 ? sha256 : undefined)
    assert.equal(link.bytes, packages[0].size)
  }
})
