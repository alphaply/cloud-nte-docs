export function siteBase(){
  const base = process.env.DOCS_BASE || '/'
  if (!/^\/(?:[\w.-]+\/)*$/.test(base) || base.split('/').some(part=>part==='..'||part==='.')) throw Error('DOCS_BASE 需要以 / 开头和结尾')
  return base
}
