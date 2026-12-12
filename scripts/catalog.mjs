import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {siteBase} from '../lib/base.mjs'
import {prepareTeam} from '../lib/pack.mjs'

const read = file => JSON.parse(readFileSync('data/'+file+'.json','utf8'))
const builtin=read('profiles'), teams=read('teams')
assert(teams.length>0 && teams.length<=24)
assert.equal(new Set(teams.map(t=>t.id)).size,teams.length)
for(const t of teams){
  assert(/^[a-z0-9-]{1,32}$/.test(t.id) && t.name.trim() && t.name.length<=40 && t.intro.length<=400)
  for(const [name,changes] of Object.entries(t.changes)){
    assert(builtin.profiles.some(p=>p.character===name))
    assert(Object.keys(changes).every(k=>!['character','mechanics'].includes(k)))
  }
  prepareTeam(builtin,t)
}
const catalog=JSON.stringify({schema:1,builtin:builtin.version,teams},null,2)+'\n'
assert(Buffer.byteLength(catalog)<=32*1024)
const root=siteBase()==='/'?'dist/nas':'dist/pages'
writeFileSync(root+'/downloads/strategies.json',catalog)
