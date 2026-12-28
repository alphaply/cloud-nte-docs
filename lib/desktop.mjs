// Desktop versions and script release tags are independent. Never construct a
// download from a presumed "latest" tag or a URL supplied by an API response.
export const repository = 'https://github.com/alphaply/cloud-nte-script'
export const releasesPage = repository + '/releases'
export const releasesApi = 'https://api.github.com/repos/alphaply/cloud-nte-script/releases?per_page=10'

export const platforms = [
  { id: 'windows', title: 'Windows', chip: 'x64', suffix: 'windows-x64.exe', anchor: 'windows',
    alternatives: ['windows-x64-zh-CN.msi', 'windows-x64-en-US.msi'] },
  { id: 'mac-arm', title: 'macOS', chip: 'Apple 芯片', suffix: 'macos-arm64.dmg', anchor: 'mac',
    alternatives: ['macos-arm64.app.zip'] },
  { id: 'mac-intel', title: 'macOS', chip: 'Intel', suffix: 'macos-x64.dmg', anchor: 'mac',
    alternatives: ['macos-x64.app.zip'] },
  { id: 'linux', title: 'Linux', chip: 'x64', suffix: 'linux-x64.AppImage', anchor: 'linux',
    alternatives: ['linux-x64.deb'] }
]
const suffixes = platform => [platform.suffix, ...platform.alternatives]
const allowedPackages = new Set(platforms.flatMap(suffixes))

export function detectPlatform({ userAgent = '', platform = '', maxTouchPoints = 0, userAgentData }, hints = {}) {
  const os = [userAgentData?.platform, platform, userAgent].join(' ')
  if (userAgentData?.mobile || /android|iphone|ipod|ipad|mobile|cros/i.test(os)
    || (/mac/i.test(os) && maxTouchPoints > 1)) return 'mobile'
  const arm = /^arm/i.test(hints.architecture) || /arm64|aarch64|armv\d/i.test(os)
  if (/macintosh|macintel|macos|mac os|macarm/i.test(os)) {
    if (arm) return 'mac-arm'
    if (/^x86/i.test(hints.architecture) || /x86_64/i.test(platform)) return 'mac-intel'
    // Apple Silicon also reports "Intel Mac OS X" / "MacIntel" in Safari.
    return 'mac'
  }
  const windows = /windows|\bwin(?:32|64)\b/i.test(os)
  if (!windows && !/linux/i.test(os)) return 'unknown'
  if (arm || hints.bitness === '32' || /\bi[3-6]86\b/i.test(os)) return 'unsupported'
  return windows ? 'windows' : 'linux'
}

export async function browserPlatform(nav) {
  let hints
  try {
    hints = await nav.userAgentData?.getHighEntropyValues?.(['architecture', 'bitness'])
  } catch {
    // Permission policy or privacy settings can suppress architecture hints.
  }
  return detectPlatform(nav, hints)
}

const stableTag = tag => typeof tag === 'string' && /^v\d+(?:\.\d+){2,3}$/.test(tag)
export const previewVersion = tag => typeof tag === 'string'
  && tag.match(/^desktop-v(\d+\.\d+\.\d+)-preview\.[1-9]\d*$/)?.[1]
export const downloadRoot = tag => releasesPage + '/download/' + tag + '/'
const packageVersion = name => {
  const match = typeof name === 'string' && name.match(/^Cloud-NTE-(\d+\.\d+\.\d+)-(.+)$/)
  return match && allowedPackages.has(match[2]) ? match[1] : undefined
}
// A release tag locates the exact artifacts. The visible version comes from the installer.
export function desktopVersion({ files }) {
  return 'v' + packageVersion(files[0].name)
}
// For a coordinated release we can preview the new URLs before GitHub has
// the artifacts. Never carry a previous build's size or digest into the preview.
export function desktopDownloads(target, pinned) {
  const staged = target !== pinned.tag
  if (!stableTag(target) || (staged && target.split('.').length !== 3)) throw Error('桌面版目标标签不合法')
  const systems = platforms.map(platform => {
    if (!staged) return { ...platform, file:downloadLinks(pinned, platform)[0] }
    const name = 'Cloud-NTE-' + target.slice(1) + '-' + platform.suffix
    return { ...platform, file:{ name, url:downloadRoot(target) + name } }
  })
  return { version:staged ? target : desktopVersion(pinned), releaseUrl:releasesPage + '/tag/' + target, systems }
}

const validHash = hash => typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash)

export function validDesktopRelease(release) {
  const preview = previewVersion(release?.tag)
  if ((!stableTag(release?.tag) && !preview) || !Array.isArray(release.files)) return false
  const version = preview || packageVersion(release.files[0]?.name)
  return Boolean(version && release.files.length && new Set(release.files.map(f => f?.name)).size === release.files.length
    && release.files.every(file => packageVersion(file?.name) === version
      && Number.isSafeInteger(file.size) && file.size > 0
      && (file.sha256 === undefined || validHash(file.sha256))
      && (file.url === undefined || file.url === downloadRoot(release.tag) + file.name)))
}

// A saved release must be complete even when the GitHub API is unreachable.
export function validDesktopPin(release) {
  return validDesktopRelease(release)
    && typeof release.commit === 'string' && /^[0-9a-f]{40}$/.test(release.commit)
    && release.version === packageVersion(release.files[0].name)
    && release.files.length === allowedPackages.size
    && release.files.every(file => file.url && validHash(file.sha256))
}

export function findDesktopRelease(releases, current = null) {
  if (!Array.isArray(releases)) throw Error('无法读取发布列表')
  let preview = null
  for (const release of releases) {
    if (!release || release.draft || !Array.isArray(release.assets)) continue
    const tag = release.tag_name
    if (release.prerelease ? !previewVersion(tag) : !stableTag(tag)) continue
    const uploaded = release.assets.filter(a => a?.state === 'uploaded' && Number.isSafeInteger(a.size) && a.size > 0)
    if (!uploaded.some(a => a.name === 'desktop-SHA256SUMS.txt')) continue
    const files = uploaded.filter(a => packageVersion(a.name)).map(({ name, size, digest }) => {
      const sha256 = typeof digest === 'string' && digest.match(/^sha256:([0-9a-f]{64})$/)?.[1]
      return sha256 ? { name, size, sha256 } : { name, size }
    })
    if (!validDesktopRelease({ tag, files })) continue
    if (!release.prerelease) return { tag, files }
    preview ??= { tag, files }
  }
  // A pinned stable release can fall outside the ten most recent releases.
  return current && stableTag(current.tag) ? null : preview
}

export function downloadLinks(release, platform) {
  if (!validDesktopRelease(release) || !platform) return []
  const root = downloadRoot(release.tag)
  const links = []
  for (const suffix of suffixes(platform)) {
    const file = release.files.find(f => f.name.endsWith('-' + suffix))
    if (!file) continue
    links.push({
      url: root + file.name, checksum: root + 'desktop-SHA256SUMS.txt',
      name: file.name, suffix,
      format: suffix.endsWith('.app.zip') ? '.app.zip' : '.' + suffix.split('.').at(-1),
      size: (file.size / 1024 ** 2).toFixed(1) + ' MiB',
      bytes: file.size, sha256: file.sha256
    })
  }
  return links
}
