import characters from '../../data/characters.json'

export default {
  paths: () => characters.map(c => ({
    params: { slug: c.slug },
    content: `# ${c.name} · ${c.element}属性出招策略\n\n${c.tip}`
  }))
}
