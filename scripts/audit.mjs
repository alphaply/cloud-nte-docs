import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import assert from 'node:assert/strict'
import postcss from 'postcss'
import { siteBase } from '../lib/base.mjs'

const base = siteBase()
const root = base === '/' ? 'dist/nas' : 'dist/pages'
const files = readdirSync(root,{recursive:true,withFileTypes:true}).filter(f => f.isFile()).map(f => join(f.parentPath,f.name))
const paths = new Set(files.map(f => relative(root,f).replaceAll('\\','/')))
const origin = 'https://docs.invalid'
const html = new Map()
const selectors = new Set(), queries = new Set()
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
  }
  if (file.endsWith('.html')) html.set(file,src)
}
// Vue scoped :global() can accidentally turn a descendant selector into a rule for the whole document.
for (const selector of ['.dark .ambient','.dark .lane i','.skyline','.install-routes','.desktop-download','.picker','.timeline']) {
  assert([...selectors].some(s => s.includes(selector)), `Missing compiled style ${selector}`)
}
for (const query of ['prefers-reduced-motion','max-width:680px','max-width:480px']) {
  assert([...queries].some(q => q.replaceAll(' ','').includes(query)), `Missing media query ${query}`)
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
