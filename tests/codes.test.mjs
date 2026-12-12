import test from 'node:test'
import assert from 'node:assert/strict'
import {groupOf, displayTime, validateCodes} from '../lib/codes.mjs'
import codes from '../data/codes.json' with {type:'json'}
const item=codes.find(c=>c.status==='checked' && c.expires_at)
test('archive at the precise local deadline even across host time zones',()=>{
  const end=Date.parse(item.expires_at)
  assert.equal(groupOf(item,end-1),'current')
  assert.equal(groupOf(item,end),'history')
  assert.equal(groupOf({...item,status:'unconfirmed'},end),'history')
  assert.equal(displayTime('2026-12-13T15:59:00Z'),'2026-12-13 23:59 UTC+8')
})
test('unconfirmed records are separate and a missing deadline is explicit',()=>{
  assert.equal(groupOf({...item,status:'unconfirmed',expires_at:null},Date.now()),'pending')
  assert.equal(displayTime(null),'有效期未知')
})
test('same code across two regions is fine, duplicate in one region is not',()=>{
  validateCodes([item,{...item,region:item.region==='国服'?'国际服':'国服'}])
  assert.throws(()=>validateCodes([item,{...item,code:item.code.toLowerCase()}]))
})
test('require dated sources and unambiguous deadlines',()=>{
  for(const bad of [{sources:[]},{verified_at:'2026-02-30'},{expires_at:'2026-12-10T20:00:00'}, {sources:[{name:'bad',url:'file:///missing'}]}])
    assert.throws(()=>validateCodes([{...item,...bad}]))
})
