import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { randomUUID } from 'node:crypto'
import feedback from '../netlify/functions/feedback.mjs'

const siteverify = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
const issues = 'https://api.github.com/repos/alphaply/cloud-nte-script/issues'
const issue = { number:17, html_url:'https://github.com/alphaply/cloud-nte-script/issues/17' }
const success = { success:true, hostname:'cloudnte.netlify.app' }
const context = { ip:'192.0.2.10' }
const valid = {
  type:'Bug 报错', environment:'NAS Docker', version:'v1.0.1', nickname:'测试玩家',
  description:'启动后不显示主界面，请协助排查。\n![图片](https://example.invalid)',
  'bot-field':'', token:randomUUID()
}

// Per-process synthetic values only. Never read or print deployment credentials.
const secret = randomUUID(), token = randomUUID()
beforeEach(() => {
  process.env.TURNSTILE_SECRET_KEY = secret
  process.env.GITHUB_FEEDBACK_TOKEN = token
})

function mockServices(t, ...responses) {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options })
    const response = responses.shift()
    if (response instanceof Error) throw response
    return response
  })
  return calls
}

function safe(text) {
  for (const value of [secret, token, valid.token]) assert(!text.includes(value), 'private value exposed')
}

async function run(changes = {}, { method = 'POST', body, type = 'application/json; charset=utf-8' } = {}) {
  const request = new Request('https://cloudnte.netlify.app/.netlify/functions/feedback', {
    method, headers:{ 'Content-Type':type },
    body:method === 'GET' ? undefined : body ?? JSON.stringify({ ...valid, ...changes })
  })
  const response = await feedback(request, context)
  const raw = await response.text()
  safe(raw)
  return { status:response.status, headers:response.headers, data:JSON.parse(raw) }
}

test('feedback only accepts bounded POST JSON requests', async t => {
  const calls = mockServices(t)
  const rejected = await run({}, { method:'GET' })
  assert.equal(rejected.status, 405)
  assert.equal(rejected.headers.get('allow'), 'POST')
  assert.equal((await run({}, { type:'text/plain' })).status, 415)
  for (const body of ['{', 'null', '[]', '"text"']) assert.equal((await run({}, { body })).status, 400)
  assert.equal((await run({}, { body:'字'.repeat(11000) })).status, 413)
  assert.equal(calls.length, 0)
})

test('honeypot, private data and invalid fields never reach either service', async t => {
  const calls = mockServices(t)
  for (const invalid of [
    ...['bot-field','type','environment','version','description','token'].map(key => ({ [key]:undefined })),
    { 'bot-field':'spam' }, { 'bot-field':null }, { type:'unknown' }, { environment:[] },
    { version:' ' }, { version:'a'.repeat(33) }, { version:'v1\n# header' },
    { nickname:'字'.repeat(41) }, { nickname:0 }, { nickname:'line\nbreak' },
    { description:{} }, { description:'少于十字      \n' }, { description:'字'.repeat(2001) },
    { email:'test@example.invalid' }, { nickname:'test@example.invalid' },
    { description:'测试手机号 13800000000' }, { description:'问题详见 test@example.invalid' },
    { token:false }, { token:'  ' }, { token:'t'.repeat(2049) }
  ]) assert.equal((await run(invalid)).status, 400)
  assert.equal(calls.length, 0)
})

test('missing service configuration returns 503 without contacting upstream', async t => {
  const calls = mockServices(t)
  for (const key of ['TURNSTILE_SECRET_KEY', 'GITHUB_FEEDBACK_TOKEN']) {
    delete process.env[key]
    const result = await run()
    assert.equal(result.status, 503)
    assert.match(result.data.error, /尚未配置/)
    process.env[key] = ' '
    assert.equal((await run()).status, 503)
    process.env[key] = key === 'TURNSTILE_SECRET_KEY' ? secret : token
  }
  assert.equal(calls.length, 0)
})

test('only strict Turnstile success on permitted hosts can reach GitHub', async t => {
  const invalid = [
    { success:false }, { success:'true' }, {}, null,
    ...['', null, 'other.netlify.app','cloudnte.netlify.app.invalid','bad.example--cloudnte.netlify.app']
      .map(hostname => ({ success:true, hostname }))
  ]
  const responses = [...invalid.map(value => Response.json(value)), new Response(secret, { status:400 })]
  const calls = mockServices(t, ...responses)
  for (let i = 0; i < responses.length; i++) assert.equal((await run()).status, 403)
  assert.equal(calls.length, responses.length)
  assert(calls.every(call => call.url === siteverify))
})

test('verified text creates one public issue and returns only its number and URL', async t => {
  const calls = mockServices(t, Response.json(success), Response.json({ ...issue, extra:secret }, { status:201 }))
  const result = await run()
  assert.equal(result.status, 201)
  assert.deepEqual(result.data, { number:17, url:issue.html_url })
  assert.equal(calls.length, 2)
  const [verify, create] = calls
  assert.equal(verify.url, siteverify)
  assert.equal(verify.method, 'POST')
  assert(verify.body.get('secret') === secret && verify.body.get('response') === valid.token)
  assert.equal(verify.body.get('remoteip'), context.ip)
  assert.equal(create.url, issues)
  assert.equal(create.method, 'POST')
  assert(create.headers.Authorization === 'Bearer ' + token)
  safe(create.body)
  const payload = JSON.parse(create.body)
  assert.deepEqual(payload.labels, ['web-feedback'])
  assert.match(payload.title, /^\[网页反馈\]\[Bug 报错\] 启动后/)
  assert.doesNotMatch(payload.title, /[\r\n]/)
  for (const value of [valid.type,valid.environment,valid.version,valid.nickname,'启动后','\n    ![图片]','来自官网网页反馈']) {
    assert(payload.body.includes(value))
  }
  assert(!payload.body.includes(context.ip))
})

test('preview, localhost and absent hostname work only after verification, 422 retries without labels', async t => {
  const hosts = ['deploy-preview-2--cloudnte.netlify.app','localhost',undefined]
  const calls = mockServices(t, ...hosts.flatMap(hostname => [
    Response.json({ success:true, hostname }), Response.json({}, { status:422 }), Response.json(issue, { status:201 })
  ]))
  for (const hostname of hosts) {
    assert.equal((await run({ nickname:undefined })).status, 201)
    const [verify, first, second] = calls.splice(0)
    assert.equal(verify.url, siteverify)
    assert.equal(first.url, issues)
    assert.equal(second.url, issues)
    const { labels, ...unlabelled } = JSON.parse(first.body)
    assert.deepEqual(labels, ['web-feedback'])
    assert.deepEqual(JSON.parse(second.body), unlabelled)
    assert(!unlabelled.body.includes('称呼'))
  }
})

test('upstream errors fail closed, with no credentials, redirects or unbounded retries', async t => {
  const scenarios = [
    [new Error(secret)], [new Response(secret)], [Response.json(success, { status:500 })],
    [Response.json(success), new Error(token)], [Response.json(success), new Response(token, { status:401 })],
    [Response.json(success), new Response(token, { status:422 }), new Response(token, { status:422 })],
    [Response.json(success), Response.json({ number:17, html_url:'https://example.invalid/' }, { status:201 })]
  ]
  const calls = mockServices(t, ...scenarios.flat())
  for (const scenario of scenarios) {
    assert.equal((await run()).status, 502)
    assert.equal(calls.length, scenario.length)
    assert(calls.splice(0).every(call => call.redirect === 'error'))
  }
})
