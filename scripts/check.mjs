import {readFileSync, existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {validateCodes} from '../lib/codes.mjs'
const read = name => JSON.parse(readFileSync('data/'+name+'.json','utf8'))
const release=read('release'), people=read('characters'), codes=read('codes'), pack=read('profiles')
validateCodes(codes)
assert.match(release.version,/^v[0-9.]+$/)
assert.match(release.sha,/^[0-9a-f]{40}$/)
assert.match(pack.sha256,/^[0-9a-f]{64}$/)
assert.equal(new Set(people.map(p=>p.slug)).size,people.length)
assert.equal(new Set(pack.profiles.map(p=>p.character)).size,people.length)
assert.equal(pack.profiles.length,people.length)
for(const c of people){
  assert.match(c.slug,/^[a-z]+$/)
  assert(pack.profiles.find(p=>p.character===c.name))
  assert(existsSync('docs/strategies/'+c.slug+'.md'))
  assert(c.intro && c.tip && c.check && c.detail)
}
console.log(release.version,people.length,'character guides,',codes.length,'redemption records')
