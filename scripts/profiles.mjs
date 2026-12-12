import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import teams from '../data/teams.json' with {type:'json'}
import builtins from '../data/profiles.json' with {type:'json'}
import {prepareTeam} from '../lib/pack.mjs'
const native = '../cloud-nte-script/.venv/' + (process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const python = process.env.PYTHON || (existsSync(native) ? native : 'python')
const candidates = teams.map(t=>prepareTeam(builtins,t))
execFileSync(python, ['-I', '-B', 'scripts/profiles.py', '--candidates', ...process.argv.slice(2)], {
  stdio:['pipe','inherit','inherit'], input:JSON.stringify(candidates)
})
