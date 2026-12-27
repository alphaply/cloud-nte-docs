import { writeFile, mkdir } from 'node:fs/promises'
import characters from '../data/characters.json' with { type: 'json' }

const base = 'https://www.ntestation.com'
async function get(path) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(30000), redirect: 'error' })
  if (!response.ok) throw Error(`百科请求失败 ${response.status}`)
  return response.json()
}

// The 角色 page loads its roster via Widget:CharacterGallery. Both avatars link to the same protagonist.
const cards = await get('/images/character_data.json')
if (!Array.isArray(cards) || !cards.length) throw Error('图鉴格式有变化，请检查百科数据源')
const drafts = new Map()
for (const card of cards) {
  const name = card.link === '异能者·零' ? card.link : card.name
  if (!name || !card.link || !card.rare || !card.class || !card.arc) throw Error('图鉴字段不全')
  const current = characters.find(c => c.name === name)
  if (current) {
    if (current.rarity !== card.rare || current.element !== card.class || current.arc !== card.arc) console.warn('属性待复核',name)
    continue
  }
  if (drafts.has(name)) continue
  const query = new URLSearchParams({ action:'query', prop:'revisions', rvprop:'content', rvslots:'main', format:'json', titles:card.link })
  const page = Object.values((await get('/api.php?' + query)).query.pages)[0]
  const source = page.revisions?.[0]?.slots.main['*'] ?? ''
  const position = source.match(/^\|\s*定位\s*=\s*(.+)$/m)?.[1].replaceAll("'",'') ?? ''
  if (!position) console.warn(`${name} 暂无技能定位资料，请等待百科补全后再定档。`)
  const role = !position ? 'balanced' : position.includes('生存') ? 'sustain' : position.includes('增益：') ? 'buffer' : position.includes('主力输出') ? 'main_dps' : 'sub_dps'
  drafts.set(name, {
    source: `${base}/${encodeURIComponent(card.link)}`, position,
    skills: Array.from(source.matchAll(/^===(变轨技能|极轨终结)[：:]([^=\n]+)===/gm), m => m[2]),
    character: { name, slug:'', rarity:card.rare, element:card.class, arc:card.arc, tip:'', detail:'', check:'', partners:[] },
    kit: { character:name, element:card.class, codex_id:'', mechanism:'', moves:[] },
    profile: { character:name, role, verified:'community', tags:[], aliases:[], ocr_fixes:[], is_protagonist:name === '异能者·零',
      skill_order:['e','q'], field_seconds:4, priority:10, burst_seconds:0, ultimate_lock_seconds:3, cooldown_recheck_seconds:4,
      enhanced_e_after_q:false, repeat_e_during_burst:false, e_settle_seconds:.35, q_settle_seconds:.7,
      e_hold_seconds:.06, q_hold_seconds:.06, mechanics:{}, e_mode:'tap', q_mode:'tap', jump_attack:false,
      quick_swap_after_skills:false, prefer_reaction_entry:false,
      role_variants:role === 'main_dps' ? {as_sub_dps:{field_seconds:3,quick_swap_after_skills:true}} : {} }
  })
}
await mkdir('dist', {recursive:true})
await writeFile('dist/wiki-drafts.json', JSON.stringify([...drafts.values()], null, 2) + '\n')
console.log(`发现 ${drafts.size} 位待复核角色 ${[...drafts.keys()].join('、')}，草稿在 dist/wiki-drafts.json，未修改正式数据。`)
