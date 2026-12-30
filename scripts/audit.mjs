import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import assert from 'node:assert/strict'
import postcss from 'postcss'
import { siteBase } from '../lib/base.mjs'
import release from '../data/release.json' with { type: 'json' }
import desktop from '../data/desktop.json' with { type: 'json' }
import characters from '../data/characters.json' with { type: 'json' }
import calendar from '../data/calendar.json' with { type: 'json' }
import presets from '../data/presets.json' with { type: 'json' }
import { plans } from '../lib/preset-planner.mjs'
import debuts from '../data/character-releases.json' with { type: 'json' }
import { downloadRoot, platforms, releasesPage } from '../lib/desktop.mjs'

const base = siteBase()
const root = base === '/' ? 'dist/nas' : 'dist/pages'
const files = readdirSync(root,{recursive:true,withFileTypes:true}).filter(f => f.isFile()).map(f => join(f.parentPath,f.name))
const paths = new Set(files.map(f => relative(root,f).replaceAll('\\','/')))
const origin = 'https://docs.invalid'
const html = new Map()
const selectors = new Set(), queries = new Set()
const blur = [], solid = new Set(), reduced = new Set()
for (const file of paths) {
  assert(!/\.(?:exe|msi|dmg|zip|appimage|deb|pkg|rpm|tar\.gz|7z)$/i.test(file), '禁止在文档站托管安装包 ' + file)
  assert(!/(?:^|\/)(?:\.data|\.env|\.git|node_modules|\.source)\b|\.(?:log|db|sqlite|py|map)$/i.test(file),'Unexpected file '+file)
  if (!/\.(?:html|css|js|json|yaml|svg)$/.test(file)) continue
  const src = readFileSync(join(root,file),'utf8')
  assert(!/(?:[A-Z]:[\\/](?:Users|project)[\\/]|gh[pousr]_[\w-]{30,}|github_pat_[\w-]{30,}|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|[?&]token=[A-Za-z0-9_-]{16,})/i.test(src),'Check private data in '+file)
  if (file.endsWith('.css')) {
    const css = postcss.parse(src,{from:file})
    css.walkRules(rule => selectors.add(rule.selector))
    css.walkAtRules('media', rule => queries.add(rule.params))
    css.walkDecls(/^animation(?:-iteration-count)?$/, decl => {
      if (/(?:\.ambient|\.schedule-example|\.home-hero|\.plan-stage)\b/.test(decl.parent.selector)) {
        assert(!decl.value.includes('infinite'), 'Unexpected looping animation on ' + decl.parent.selector)
      }
    })
    css.walkDecls(/^(?:-webkit-)?backdrop-filter$/, decl => {
      if (decl.value !== 'none') blur.push(decl)
      else if (decl.parent.selector.startsWith('.schedule-example')) {
        for (const query of decl.parent.parent.params?.split(',') ?? []) solid.add(query.replaceAll(' ', ''))
      }
    })
    css.walkDecls(/^(?:animation|transition|scroll-behavior)$/, decl => {
      if (decl.parent.parent?.params?.replaceAll(' ', '') !== '(prefers-reduced-motion:reduce)') return
      if (decl.parent.selectors?.includes('*') && decl.important) reduced.add(decl.prop + ':' + decl.value)
    })
  }
  if (file.endsWith('.html')) html.set(file,src)
}
// Vue scoped :global() can accidentally turn a descendant selector into a rule for the whole document.
for (const selector of ['.dark .ambient','.dark .schedule-example','.dark .lane i','.home-hero','.phone-action','.gallery-top','.screen-picker','.desktop-download','.picker','.timeline']) {
  assert([...selectors].some(s => s.includes(selector)), `Missing compiled style ${selector}`)
}
for (const query of ['prefers-reduced-motion','prefers-reduced-transparency','max-width:680px','max-width:480px']) {
  assert([...queries].some(q => q.replaceAll(' ','').includes(query)), `Missing media query ${query}`)
}
assert(blur.length, 'Missing desktop schedule glass')
for (const query of ['(prefers-reduced-motion:reduce)','(prefers-reduced-transparency:reduce)','(scripting:none)']) {
  assert(solid.has(query), 'Missing solid schedule fallback for ' + query)
}
for (const rule of ['animation:none','transition:none','scroll-behavior:auto']) {
  assert(reduced.has(rule), 'Missing reduced motion override for ' + rule)
}
for (const decl of blur) {
  assert(decl.parent.selectors.every(s => /^\.schedule-example(?:\[data-v-[\da-f]+\])?$/.test(s)), 'Unexpected blur on ' + decl.parent.selector)
  assert.match(decl.value, /^blur\(12px\)\s*saturate\((125%|1\.25)\)$/)
  const media = decl.parent.parent.params?.replaceAll(' ', '') ?? ''
  for (const gate of ['min-width:960px','hover:hover','pointer:fine']) assert(media.includes(gate), gate)
}
const home = html.get('index.html')
const feedback = html.get('feedback/index.html')
assert(home.includes('href="' + base + 'feedback/"') && feedback, '问题反馈入口缺失')
assert.match(html.get('guide/faq.html'), /<a href="\.\/\.\.\/feedback\/">问题反馈<\/a>/)
assert(feedback.includes('href="' + release.repo + '/issues/new"'))
assert(feedback.includes('href="mailto:plyalpha712@gmail.com?subject='))
assert.doesNotMatch(feedback, /data-netlify|netlify-honeypot|form-name|<input\b[^>]*type="(?:file|email)"/i)
if (base === '/' && (process.env.VITE_TURNSTILE_SITE_KEY?.trim() || feedback.includes('<form'))) {
  assert(feedback.includes('name="version" value="' + release.version + '"'))
  assert(feedback.includes('提交后会生成公开 GitHub Issue'))
} else if (base === '/') {
  assert(feedback.includes('在线提交暂未开放'))
} else {
  assert.doesNotMatch(feedback, /<form\b/i)
  assert(feedback.includes('href="https://cloudnte.netlify.app/feedback/"'))
}
for (const value of ['id="download"','href="#download"','id="devices"','下载桌面版','每周计划','08:30','周本优先，预算 240','一咖舍 1-1 兜底','周常联赛',base+'guide/docker.html',base+'guide/desktop.html']) {
  assert(home.includes(value), 'Incomplete home SSR: '+value)
}
const visibleText = html => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, '')
const planner = html.get('presets/index.html')
assert(home.includes('href="' + base + 'presets/"') && planner, '日常方案入口缺失')
assert(planner.includes('href="' + base + 'downloads/presets.json"'), '预设下载路径不正确')
const plannerText = visibleText(planner)
for (const { id } of presets) assert(planner.includes('id="' + id + '"'), '缺少原预设锚点 ' + id)
for (const { id, name } of plans) {
  assert(planner.includes('id="plan-' + id + '"') && plannerText.includes(name), '缺少整周方案 ' + name)
}
assert.equal(plans.length, 2)
assert.equal(planner.match(/<article\b/g)?.length, 2)
for (const file of ['index.html','presets/index.html','guide/week.html','guide/modules.html',
  'guide/stamina.html','guide/faq.html','strategies/settings.html','guide/desktop.html']) {
  assert.doesNotMatch(visibleText(html.get(file)),
    /即刻落槌 · 收益与藏品|排球周赛单跑|周日再兑码|三套整周|零氪 (PC|NAS)|NAS 极简|省去赠礼和物流|预留不足|击敌|只追加到草稿|\*\*|v1\.0\.0/, file)
}
for (const text of ['105 分钟','100 活跃','合计 110','领取临期礼包','28 天','锄大地 v2','排球周赛',
  '都市活力 1-1','周常联赛','新人底仓 600 分钟','上限 720 分钟','109.1','148.1','4.1','43.1',
  '237.1','298.1','一咖舍 1-1 兜底','检查兑换码 → 邮件与登录奖励','周本优先，预算 240','跟随培养，预算 240']) {
  assert(plannerText.includes(text), '日常方案缺少 ' + text)
}
for (const file of ['guide/modules.html','guide/faq.html','guide/stamina.html']) {
  const text = visibleText(html.get(file))
  for (const part of ['登录游戏 +20','一咖舍收取 1 次方斯 +30','累计消耗 180 点体力 +60','110','160','240','100 档环石']) {
    assert(text.includes(part), file + ' 活跃度说明缺少 ' + part)
  }
}
for (const file of ['guide/week.html','guide/faq.html','strategies/settings.html']) {
  const text = visibleText(html.get(file))
  for (const part of ['方案存档','套用推荐预设','替换当前账号整周草稿','保存周计划']) {
    assert(text.includes(part), file + ' 方案切换缺少 ' + part)
  }
}
const calendarPage = html.get('calendar/index.html')
assert(home.includes('href="' + base + 'calendar/"') && calendarPage, '活动日历入口缺失')
for (const label of [calendar.version.name, ...calendar.events.map(e => e.name), ...calendar.cycles.map(c => c.name), '国服兑换码']) {
  assert(visibleText(calendarPage).includes(label), '日历缺少 ' + label)
}
assert.doesNotMatch(visibleText(home), /工作日极速收菜|3 GiB|校验安装包|检查新版|预览版|preview|SHA-256/i)
if (release.version === release.verified.version) {
  assert(visibleText(html.get('guide/index.html')).includes(release.version + ' 更新说明'), '快速上手的更新说明与下载版本不符')
}
assert(html.get('guide/desktop.html').includes('3 GiB'), 'First launch requirements belong in the guide')
assert(html.get('guide/desktop.html').includes('href="' + downloadRoot(release.version) + 'desktop-SHA256SUMS.txt"'), '安装包校验清单与下载版本不符')
assert.equal(home.match(/name="weekday"/g)?.length, 7)
for (const [index, day] of [...'一二三四五六日'].entries()) {
  assert(home.includes('for="weekday-' + index + '"') && home.includes('aria-label="周' + day + '"'))
  assert(home.includes('id="plan-' + index + '"'), 'Missing schedule for ' + day)
}
for (const screen of ['workspace','week','stamina','results']) {
  const path = 'images/product/' + screen
  assert(home.includes('href="' + base + path + '.webp"'), 'No static screenshot link for ' + screen)
  for (const suffix of ['', '-mobile', '-dark', '-dark-mobile']) {
    const image = path + suffix + '.webp'
    assert(paths.has(image) && readFileSync(join(root,image)).equals(readFileSync(join('docs/public',image))), 'Missing or changed screenshot ' + image)
  }
}
assert(!/character-card|CharacterList\.|\/roster\./.test(home), 'Do not render or preload the roster on the home page')
assert(!home.includes('images/characters/'), 'Homepage must not preload character portraits')
const portraits = source => [...source.matchAll(/<img\b[^>]*\bsrc="([^"]*\/images\/characters\/[^"]+)"/g)].map(m => m[1])
const newestFirst = debuts.toSorted((a,b) => b.date.localeCompare(a.date)).flatMap(batch => batch.ids)
const expected = newestFirst.map(id => base + 'images/characters/' + id + '.webp')
for (const file of ['strategies/index.html','strategies/builder.html']) {
  assert.deepEqual(portraits(html.get(file)), expected, 'Verify all portraits in debut order on ' + file)
}
const characterLinks = newestFirst.map(id => base + 'strategies/' + id + '.html')
for (const [file, source] of html) {
  if (!file.startsWith('strategies/')) continue
  const nav = source.match(/<nav\b[^>]*\bid="VPSidebarNav"[^>]*>([\s\S]*?)<\/nav>/)
  assert(nav, 'Missing strategies sidebar on ' + file)
  const links = [...nav[1].matchAll(/href="([^"]+)"/g)].map(m => m[1]).filter(url => characterLinks.includes(url))
  assert.deepEqual(links, characterLinks, 'Verify all sidebar links in debut order on ' + file)
}
for (const c of characters) {
  const path = 'images/characters/' + c.slug + '.webp'
  const profile = html.get('strategies/' + c.slug + '.html')
  assert.deepEqual(portraits(profile), [base + path], c.name)
  assert(visibleText(profile).includes('0+1 自动连招') && profile.includes('class="combo"'), c.name + ' 缺少自动轴')
  assert(visibleText(profile).includes('配队与环合') && profile.includes('builder.html?team='), c.name + ' 缺少参考队伍')
  assert(readFileSync(join(root,path)).equals(readFileSync(join('docs/public',path))), 'Changed portrait ' + path)
}
const docker = html.get('guide/docker.html')
const source = readFileSync('docs/public/downloads/compose.yaml','utf8')
assert.equal(readFileSync(join(root,'downloads/compose.yaml'),'utf8'), source)
const yaml = docker.match(/<div class="language-yaml\b[^>]*><button [^>]*class="copy"[^>]*>[\s\S]*?<pre\b[^>]*><code>([\s\S]*?)<\/code><\/pre>/)
assert(yaml && docker.includes('compose.yaml'), 'Docker guide is missing the native YAML copy block')
const decoded = yaml[1].replace(/<[^>]+>/g,'').replaceAll('&quot;','"').replaceAll('&#39;',"'")
  .replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&')
assert.equal(decoded, source, 'Rendered compose.yaml differs from the download')
for (const page of [home,html.get('guide/desktop.html')]) {
  assert(page.includes('href="'+releasesPage+'/tag/'+release.version+'"'), 'No JS fallback for desktop release missing')
  const version = release.version === desktop.tag ? desktop.version : release.version.slice(1)
  assert(visibleText(page).includes('v' + version), 'Display the installer version')
  for (const platform of platforms) {
    const url = downloadRoot(release.version) + 'Cloud-NTE-' + version + '-' + platform.suffix
    assert(page.includes('href="' + url + '"'), 'Missing static download for ' + platform.id)
  }
}
let count = 0, anchors = 0
for (const [file,src] of html) {
  assert(/<meta name="viewport"[^>]*width=device-width/.test(src),file+' missing viewport')
  for (const [,element,text] of src.matchAll(/<(a|img|script|link|source)\b([^>]+)>/gi)) {
    const raw = text.match(/\b(?:href|src)="([^"]+)"/i)?.[1]
    if (!raw || raw.startsWith('data:')) continue
    const url = new URL(raw,origin+base+file)
    if (url.origin !== origin) {
      assert(element === 'a' || !/^(img|source|script)$/i.test(element) && /rel="(?:canonical|alternate)"/.test(text),file+' requires an external asset '+url)
      continue
    }
    assert(url.pathname.startsWith(base),file+' escapes site base '+url)
    const target = decodeURIComponent(url.pathname.slice(base.length)) + (url.pathname.endsWith('/') ? 'index.html' : '')
    assert(paths.has(target),file+' broken '+raw)
    if (url.hash && html.has(target)) {
      const id = decodeURIComponent(url.hash.slice(1))
      assert(html.get(target).includes(`id="${id}"`),file+' missing anchor '+raw)
      anchors++
    }
    count++
  }
}
console.log(html.size-1,'content pages plus 404,',count,'local references including',anchors,'anchors, responsive CSS verified,',files.reduce((n,f)=>n+statSync(f).size,0),'bytes',base)
