import test from 'node:test'
import assert from 'node:assert/strict'
import { handle, totp } from '../../netlify/functions/clients.mjs'

const fake = () => {
  const map = new Map()
  return {
    get: async (k) => map.get(k) ?? null,
    setJSON: async (k, v) => void map.set(k, v),
    delete: async (k) => void map.delete(k),
    list: async () => ({ blobs: [...map.keys()].map((key) => ({ key })) })
  }
}
const SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
const PW = 'a-long-enough-password-123'
const env = { store: fake(), answers: fake(), stats: fake(), auth: fake(), password: PW, totpSecret: SECRET, ip: '1.2.3.4', now: 1e12 }

const call = (method, { id, token, body, path = 'clients', ...over } = {}) =>
  handle(
    new Request(`https://x/api/${path}${id ? `?id=${id}` : ''}`, {
      method,
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: body && JSON.stringify(body)
    }),
    { ...env, ...over }
  )
const login = (password, code, over) => call('POST', { body: { password, code }, ...over })

test('totp matches RFC 6238', () => {
  assert.equal(totp(SECRET, 59e3), '287082')
  assert.equal(totp(SECRET, 1111111109e3), '081804')
})

test('login, session and lockout', async () => {
  const code = totp(SECRET, env.now)
  assert.equal((await login(PW, '000000')).status, 401)
  assert.equal((await login('wrong', code)).status, 401)
  assert.equal((await login(PW, totp(SECRET, env.now - 90e3))).status, 401)
  assert.equal((await login(PW, code, { password: 'short' })).status, 503)
  assert.equal((await login(PW, code, { totpSecret: undefined })).status, 503)

  const { token } = await (await login(PW, totp(SECRET, env.now - 30e3))).json()
  assert.equal((await call('GET', { token })).status, 200)
  assert.equal((await call('GET')).status, 401)
  assert.equal((await call('GET', { token: `${env.now + 1e9}.${token.split('.')[1]}` })).status, 401)
  assert.equal((await call('GET', { token, now: env.now + 5 * 60 * 60e3 })).status, 401)
  assert.equal((await call('GET', { token, password: PW + 'x' })).status, 401)

  // Fifth miss locks the IP, even for the right password
  const ip = '9.9.9.9'
  for (let i = 0; i < 5; i++) assert.equal((await login('wrong', code, { ip })).status, 401)
  assert.equal((await login(PW, code, { ip })).status, 429)
  assert.equal((await login(PW, code)).status, 200)
  const later = env.now + 16 * 60e3
  assert.equal((await login(PW, totp(SECRET, later), { ip, now: later })).status, 200)
})

test('clients crud', async () => {
  const { token } = await (await login(PW, totp(SECRET, env.now))).json()
  const body = { slug: 'acme', data: { client: 'Acme' } }
  assert.equal((await call('PUT', { body })).status, 401)
  assert.equal((await call('PUT', { token, body: { slug: 'Bad Slug', data: { client: 'A' } } })).status, 400)
  assert.equal((await call('PUT', { token, body: { slug: 'acme', data: {} } })).status, 400)

  const { id } = await (await call('PUT', { token, body })).json()
  assert.match(id, /^acme-[0-9a-f]{12}$/)
  assert.deepEqual(await (await call('GET', { id })).json(), { client: 'Acme' })
  assert.equal((await call('GET', { id: 'acme' })).status, 404)

  assert.equal((await call('PUT', { id, token, body: { data: { client: 'Acme 2' } } })).status, 200)
  assert.equal((await call('PUT', { id: 'nope', token, body: { data: { client: 'X' } } })).status, 404)
  assert.deepEqual(await (await call('GET', { token })).json(), [{ id, data: { client: 'Acme 2' }, answers: null, stats: null }])

  assert.equal((await call('DELETE', { id })).status, 401)
  assert.equal((await call('DELETE', { id, token })).status, 200)
  assert.equal((await call('GET', { id })).status, 404)
})

test('questionnaire answers', async () => {
  const { token } = await (await login(PW, totp(SECRET, env.now))).json()
  const { id } = await (await call('PUT', { token, body: { slug: 'bakery', data: { client: 'Bakery' } } })).json()
  const ans = (method, answers, over) => call(method, { id, path: 'answers', body: answers && { answers }, ...over })

  assert.equal((await ans('GET', null, { id: 'nope' })).status, 404)
  assert.deepEqual(await (await ans('GET')).json(), { answers: {}, submitted: false })
  assert.equal((await ans('PUT', { phone: 5 })).status, 400)
  assert.equal((await ans('PUT', { notes: 'x'.repeat(60000) })).status, 400)

  // A draft saved on one device is what the next device reads
  assert.equal((await ans('PUT', { phone: '050', features: ['a', 'b'] })).status, 200)
  assert.deepEqual((await (await ans('GET')).json()).answers, { phone: '050', features: ['a', 'b'] })

  assert.equal((await ans('POST', { phone: '051' })).status, 200)
  assert.equal((await ans('POST', { phone: '052' })).status, 409)
  assert.equal((await ans('PUT', { phone: '052' })).status, 409)
  const saved = await (await ans('GET')).json()
  assert.deepEqual([saved.answers.phone, saved.submitted], ['051', true])
  assert.equal((await (await call('GET', { token })).json()).find((c) => c.id === id).answers.submitted, true)

  assert.equal((await call('PATCH', { id })).status, 401)
  assert.equal((await call('PATCH', { id, token })).status, 200)
  assert.equal((await ans('PUT', { phone: '053' })).status, 200)

  await call('DELETE', { id, token })
  assert.equal((await ans('GET')).status, 404)
})

test('page stats', async () => {
  const { token } = await (await login(PW, totp(SECRET, env.now))).json()
  const { id } = await (await call('PUT', { token, body: { slug: 'cafe', data: { client: 'Cafe' } } })).json()
  const hit = (body, over) => call('POST', { id, path: 'track', body, ...over })

  assert.equal((await hit({ kind: 'proposal', event: 'view' }, { id: 'nope' })).status, 404)
  assert.equal((await hit({ kind: 'admin', event: 'view' })).status, 400)
  assert.equal((await hit({ kind: 'proposal', event: 'hack' })).status, 400)

  await hit({ kind: 'proposal', event: 'view' })
  await hit({ kind: 'proposal', event: 'view' }, { now: env.now + 5000 })
  await hit({ kind: 'proposal', event: 'time', seconds: 90 })
  await hit({ kind: 'proposal', event: 'time', seconds: 1e9 })
  await hit({ kind: 'proposal', event: 'print' })
  await hit({ kind: 'questionnaire', event: 'view' })

  const { stats } = (await (await call('GET', { token })).json()).find((c) => c.id === id)
  assert.deepEqual(stats.proposal, { views: 2, seconds: 3690, first: env.now, last: env.now + 5000, print: 1 })
  assert.equal(stats.questionnaire.views, 1)
  assert.deepEqual(stats.log.map((e) => e.event), ['view', 'print', 'view', 'view'])
  assert.equal(stats.log[0].device, 'desktop')
})
