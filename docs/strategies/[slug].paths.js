import characters from '../../data/characters.json'

export default {
  paths: () => characters.map(c => ({
    params: { slug: c.slug },
    content: `# ${c.name} · 自动出招`
  }))
}
