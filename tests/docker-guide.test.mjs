import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createMarkdownRenderer } from 'vitepress'
import config from '../docs/.vitepress/config.mjs'

test('Docker guide copies the complete published compose.yaml, including the last newline', async () => {
  const path = resolve('docs/guide/docker.md')
  const file = resolve('docs/public/downloads/compose.yaml')
  const source = readFileSync(path, 'utf8')
  const includes = []
  const md = await createMarkdownRenderer(resolve('docs'), config.markdown)
  const html = md.render(source, { path, includes })
  assert.deepEqual(includes, [file], 'Use the full VitePress file snippet instead of a duplicate YAML block')
  assert.doesNotMatch(html, /<a\b[^>]*href="[^"]*\/downloads\/compose\.yaml"/)
  const blocks = [...html.matchAll(/<div class="language-yaml\b[^>]*>([\s\S]*?)<\/div>/g)]
  assert.equal(blocks.length, 1)
  const block = blocks[0][1]
  assert.match(block, /<button [^>]*class="copy"/)
  assert.match(block, /<pre class="shiki\b/)
  const text = block.match(/<code>([\s\S]*?)<\/code>/)[1].replace(/<[^>]+>/g, '')
  assert.equal(md.utils.unescapeAll(text), readFileSync(file, 'utf8'))
})
