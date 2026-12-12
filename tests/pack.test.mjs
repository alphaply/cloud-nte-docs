import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeProfiles,prepareTeam,validatePack } from '../lib/pack.mjs'
import builtins from '../data/profiles.json' with {type:'json'}
import teams from '../data/teams.json' with {type:'json'}
const pack = prepareTeam(builtins,teams[0])
const old = {version:'mine',profiles:[{character:'黑羽',field_seconds:9},{character:'薄荷',priority:14}]}
test('template choices produce isolated, data-only profiles',()=>{
  for(const t of teams){
    assert.deepEqual(Object.keys(prepareTeam(builtins,t)),['version','profiles'])
    for (const name of Object.keys(t.changes)) assert(pack.profiles.find(p=>p.character===name))
  }
  assert.equal(prepareTeam(builtins,teams[2]).profiles.find(p=>p.character==='明音凛').burst_seconds,0)
  assert.equal(prepareTeam(builtins,teams[0]).profiles.find(p=>p.character==='明音凛').burst_seconds,12)
})
test('single-character import adds 明音凛 and preserves custom 黑羽',()=>{
  const proposed={version:'one',profiles:pack.profiles.filter(p=>p.character==='明音凛')}
  const result=mergeProfiles(old,proposed)
  assert.deepEqual(result.pack.profiles.slice(0,2),old.profiles)
  assert.equal(result.pack.profiles[2].character,'明音凛')
  assert.equal(result.added,1)
  assert.equal(result.pack.version,'mine')
})
test('same names keep their exact values unless explicitly overridden',()=>{
  const {pack:out,conflicts}=mergeProfiles(old,pack)
  assert.equal(out.profiles.length,5)
  assert.deepEqual(out.profiles.slice(0,2),old.profiles)
  assert.equal(conflicts[0].diff.find(d=>d.field==='field_seconds').old,9)
  const replaced=mergeProfiles(old,pack,['黑羽'])
  assert.equal(replaced.pack.profiles[0].field_seconds,6)
  assert.equal(old.profiles[0].field_seconds,9)
})
test('reject scripts, oversized data, unknown fields, aliases, invalid ranges and repeated keys',()=>{
  for(const extra of [{script:'alert(1)'},{priority:101},{e_hold_seconds:0},{skill_order:['e','e']},{mechanics:{e:{kind:'bad'}}}]){
    assert.throws(()=>validatePack({version:'v',profiles:[{character:'明音',...extra}]}))
  }
  assert.throws(()=>validatePack({version:'v',profiles:[{character:'明音'},{character:'明音凛'}]}))
  assert.throws(()=>validatePack({version:'x'.repeat(130*1024),profiles:[]}))
  assert.throws(()=>mergeProfiles({version:'v',profiles:Array.from({length:100},(_,i)=>({character:'a'+i}))},pack))
})
