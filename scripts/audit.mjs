import {readdirSync,readFileSync,statSync,existsSync} from 'node:fs'
import {join,relative} from 'node:path'
import assert from 'node:assert/strict'
import {siteBase} from '../lib/base.mjs'

const base=siteBase()
const root=base==='/'?'dist/nas':'dist/pages'
const files=readdirSync(root,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name))
const paths=files.map(f=>relative(root,f).replaceAll('\\','/'))
const origin='https://docs.invalid'
const html=paths.filter(f=>f.endsWith('.html'))
let n=0
for(const file of paths){
  assert(!/(?:^|\/)(?:\.data|\.env|\.git|node_modules|\.source)\b|\.(?:log|db|sqlite|py|map)$/i.test(file),'Unexpected file '+file)
  if(!/\.(?:html|css|js|json|yaml)$/.test(file))continue
  const src=readFileSync(join(root,file),'utf8')
  assert(!/(?:[A-Z]:[\\/](?:Users|project)[\\/]|gh[pousr]_[\w-]{30,}|github_pat_[\w-]{30,}|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|[?&]token=[A-Za-z0-9_-]{16,})/i.test(src),'Check private data in '+file)
  if(!file.endsWith('.html'))continue
  for(const [,element,text] of src.matchAll(/<(a|img|script|link|source)\b([^>]+)>/gi)){
    const raw=text.match(/\b(?:href|src)="([^"]+)"/i)?.[1]
    if(!raw||raw.startsWith('data:'))continue
    const url=new URL(raw,origin+base+file)
    if(url.origin!==origin){
      assert(element==='a' || !/^(img|source|script)$/i.test(element) && /rel="(?:canonical|alternate)"/.test(text),file+' requires an external asset '+url)
      continue
    }
    assert(url.pathname.startsWith(base),file+' escapes site base '+url)
    const target=decodeURIComponent(url.pathname.slice(base.length))+(url.pathname.endsWith('/')?'index.html':'')
    assert(existsSync(join(root,target)) && paths.includes(target),file+' broken '+raw)
    n++
  }
}
console.log(html.length-1,'content pages plus 404,',n,'local references checked,',files.reduce((n,f)=>n+statSync(f).size,0),'bytes',base)
