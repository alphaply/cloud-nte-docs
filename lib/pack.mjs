// Local ProfilePack imports accept only the legacy tuning fields.
export const packLimit=128*1024
const limits={
  priority:[0,100],field_seconds:[0.5,30],burst_seconds:[0,30],ultimate_lock_seconds:[0.5,60],
  cooldown_recheck_seconds:[1,30],e_settle_seconds:[0.1,5],q_settle_seconds:[0.1,8],
  e_hold_seconds:[0.01,2],q_hold_seconds:[0.01,2]
}
export const tuningFields = ['role','skill_order','mechanics',...Object.keys(limits),'enhanced_e_after_q','repeat_e_during_burst']
export function toLegacy(profile) {
  const result = { character: profile.character }
  for (const key of tuningFields) if (Object.hasOwn(profile,key)) result[key] = profile[key]
  if (['sustain','buffer'].includes(result.role)) result.role = 'support'
  return result
}
function requireField(ok, message='档案格式不符合 Cloud NTE，请从原时段重新导出。'){
  if(!ok) throw Error(message)
}
function allowed(obj,fields){
  requireField(obj && typeof obj==='object' && !Array.isArray(obj))
  for(const k of Object.keys(obj)) requireField(fields.includes(k),'存在无法识别的字段「'+k.slice(0,50)+'」，请检查助手版本。')
}
const inRange = (v,low,high)=>Number.isFinite(v) && v>=low && v<=high
const validString = (text,max)=>typeof text==='string' && text.trim() && [...text].length<=max
const distinct=(v,min,max)=>Array.isArray(v) && inRange(v.length,min,max) && new Set(v).size===v.length
export const canonical=name=>name.trim()==='明音'?'明音凛':name.trim()
function validateProfile(p) {
  const flags=['enhanced_e_after_q','repeat_e_during_burst']
  allowed(p,['character',...tuningFields])
  requireField(validString(p.character,40))
  if('role' in p) requireField(['main_dps','sub_dps','support','balanced'].includes(p.role))
  if('skill_order' in p) requireField(distinct(p.skill_order,1,2) && p.skill_order.every(k=>['e','q'].includes(k)))
  for(const [k,range] of Object.entries(limits)) if(k in p) requireField(inRange(p[k],...range))
  if('priority' in p) requireField(Number.isInteger(p.priority))
  for(const k of flags) if(k in p) requireField(typeof p[k]==='boolean')
  if(!('mechanics' in p))return
  allowed(p.mechanics,['e','q'])
  for(const m of Object.values(p.mechanics)){
    allowed(m,['kind','interface','timeout_seconds','max_stages','preferred_slots'])
    requireField(['selection','staged','directional'].includes(m.kind)&&validString(m.interface,60))
    if('timeout_seconds' in m) requireField(inRange(m.timeout_seconds,2,40))
    if('max_stages' in m) requireField(Number.isInteger(m.max_stages) && inRange(m.max_stages,1,5))
    if('preferred_slots' in m) requireField(distinct(m.preferred_slots,0,4) && m.preferred_slots.every(s=>[1,2,3,4].includes(s)))
  }
}
export function validatePack(pack){
  requireField(new TextEncoder().encode(JSON.stringify(pack)).length<=packLimit,'文件超过 128 KiB，请减少角色数量。')
  allowed(pack,['version','profiles'])
  requireField(validString(pack.version,80) && Array.isArray(pack.profiles) && pack.profiles.length<=100)
  const seen=new Set()
  for(const p of pack.profiles) {
    validateProfile(p)
    const name=canonical(p.character)
    requireField(!seen.has(name),'档案里有重复角色「'+name+'」。')
    seen.add(name)
  }
  return pack
}
export function prepareTeam(builtin,team){
  const profiles=builtin.profiles.map(p=>({...p,...team.changes[p.character]}))
  return validatePack({version:'cloud-nte-'+builtin.version+'-'+team.id,profiles})
}
export function mergeProfiles(base, proposed, overrides=[]){
  validatePack(proposed)
  if(!base) return {pack:proposed,conflicts:[],added:proposed.profiles.length}
  validatePack(base)
  const merged=[...base.profiles]
  const conflicts=[]
  for(const next of proposed.profiles){
    const name=canonical(next.character)
    const i=merged.findIndex(p=>canonical(p.character)===name)
    if(i<0){merged.push(next);continue}
    const old=merged[i]
    const fields=[...new Set([...Object.keys(old),...Object.keys(next)])]
    const diff=fields.filter(k=>JSON.stringify(old[k])!==JSON.stringify(next[k]))
      .map(k=>({field:k,old:old[k],next:next[k]}))
    if(diff.length) conflicts.push({name,diff})
    if(overrides.includes(name)) merged[i]=next
  }
  return {pack:validatePack({version:base.version,profiles:merged}),conflicts,added:merged.length-base.profiles.length}
}
