import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { profiles, compose } from '../lib/roster.mjs'
import characters from '../data/characters.json' with { type:'json' }

const [repo = '../cloud-nte-script', site = 'dist/nas', ...options] = process.argv.slice(2)
const native = join(repo, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const python = process.env.PYTHON || (existsSync(native) ? native : process.platform === 'win32' ? 'python' : 'python3')
const examples = characters.flatMap(c => [1,2,3,4].map(n => {
  const members = [c.slug, ...c.partners].slice(0,n).map(id => profiles.find(p => p.id === id))
  const { main, pack, reactions } = compose(members)
  return { names:members.map(p => p.character), primary:main?.character, pack, reactions:reactions.map(r => r.name) }
}))
execFileSync(python, ['-I', '-B', 'scripts/profiles.py', repo, site, ...options], {
  stdio:['pipe','inherit','inherit'], input:JSON.stringify(examples)
})
