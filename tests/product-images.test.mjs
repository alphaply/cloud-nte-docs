import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'

test('product screenshots have the advertised dimensions, no metadata and a small transfer size', () => {
  const dir = new URL('../docs/public/images/product/', import.meta.url)
  const scenes = ['workspace', 'week', 'stamina', 'results']
  const images = scenes.flatMap(name => ['', '-dark', '-mobile', '-dark-mobile'].map(kind => name + kind + '.webp'))
  images.push('module-week.webp', 'run-export.webp')
  assert.deepEqual(readdirSync(dir).sort(), images.sort())
  for (const name of images) {
    const data = readFileSync(new URL(name, dir))
    assert(data.length <= 200 * 1024, name)
    // A single, lossless VP8L chunk leaves no room for embedded EXIF or XMP.
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', name)
    assert.equal(data.readUInt32LE(4) + 8, data.length, name)
    assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8L', name)
    assert.equal(20 + Math.ceil(data.readUInt32LE(16) / 2) * 2, data.length, name)
    assert.equal(data[20], 0x2f, name)
    const dimensions = data.readUInt32LE(21)
    const width = (dimensions & 0x3fff) + 1
    const height = ((dimensions >> 14) & 0x3fff) + 1
    assert.deepEqual([width, height], name.endsWith('-mobile.webp') ? [880, 1960] : [1980, 1377], name)
  }
})
