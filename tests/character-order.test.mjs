import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../docs/.vitepress/config.mjs'
import characters from '../data/characters.json' with { type: 'json' }
import tuning from '../data/profiles.json' with { type: 'json' }
import { profiles } from '../lib/roster.mjs'

const order = JSON.parse(config.vite.define.__CHARACTER_ORDER__)
const byId = new Map(characters.map(c => [c.slug,c.name]))

test('the collection and team picker use CN debuts, not reruns or catalog order', () => {
  const postLaunch = ['妮夏','Exe','曳尔沐','明音凛','黑羽','灵可','残虹','伊洛伊','真红','卡厄斯','安魂曲','浔']
  const launch = ['娜娜莉','法帝娅','早雾','九原','哈索尔','达芙蒂尔','白藏','小吱','埃德嘉','阿德勒','哈尼娅','海月','翳','薄荷','异能者·零']
  const known = [...postLaunch, ...launch]
  assert.deepEqual(order.map(id => byId.get(id)).filter(name => known.includes(name)), known)
  assert.deepEqual(order.toSorted(), profiles.map(p => p.id).sort(), 'all playable profiles appear exactly once')
  assert.deepEqual(profiles.map(p => p.character), tuning.profiles.map(p => p.character), 'keep the updater catalog unchanged')
})

test('the strategy sidebar shows the newest two versions and follows the same character order', () => {
  const groups = config.themeConfig.sidebar['/strategies/'].filter(group => group.text.startsWith('版本 '))
  assert.deepEqual(groups.filter(group => !group.collapsed), groups.slice(0,2))
  assert.deepEqual(groups.flatMap(group => group.items), order.map(id => ({
    text:byId.get(id), link:'/strategies/' + id
  })))
  assert.deepEqual(groups.find(group => group.text === '版本 1.5').items.map(item => item.text), ['Exe','曳尔沐'])
})
