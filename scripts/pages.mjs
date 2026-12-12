import {execFileSync} from 'node:child_process'
process.env.DOCS_BASE = process.env.DOCS_BASE || '/cloud-nte-docs/'
execFileSync(process.execPath,[process.env.npm_execpath,'run','build'],{stdio:'inherit'})
