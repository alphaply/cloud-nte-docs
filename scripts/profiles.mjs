import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
const native = '../cloud-nte-script/.venv/' + (process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const python = process.env.PYTHON || (existsSync(native) ? native : 'python')
execFileSync(python, ['-I', '-B', 'scripts/profiles.py', ...process.argv.slice(2)], {stdio:'inherit'})
