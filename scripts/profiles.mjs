import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { profiles, compose, builtin } from '../lib/roster.mjs'

const [repo = '../cloud-nte-script', site = 'dist/nas', ...options] = process.argv.slice(2)
const native = join(repo, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const python = process.env.PYTHON || (existsSync(native) ? native : process.platform === 'win32' ? 'python' : 'python3')
const live = profiles.filter(p => builtin.profiles.some(b => b.character === p.character))
const examples = profiles.map(p => compose([p, ...live.filter(c => c !== p).slice(0,3)]).pack)
execFileSync(python, ['-I', '-B', 'scripts/profiles.py', repo, site, ...options], {
  stdio:['pipe','inherit','inherit'], input:JSON.stringify(examples)
})
