import test from 'node:test'
import assert from 'node:assert/strict'
import { handle } from '../../netlify/functions/clients.mjs'

const map = new Map()
const store = {
  get: async (k) => map.get(k) ?? null,
  setJSON: async (k, v) => void map.set(k, v),
  delete: async (k) => void map.delete(k),
  list: async () => ({ blobs: [...map.keys()].map((key) => ({ key })) })
}
const call = (method, { id, pw, body } = {}) =>
  handle(
    new Request(`https://x/api/clients${id ? `?id=${id}` : ''}`, {
      method,
      headers: pw ? { authorization: `Bearer ${pw}` } : {},
      body: body && JSON.stringify(body)
    }),
    store,
    'secret'
  )

test('clients api', async () => {
  const body = { slug: 'acme', data: { client: 'Acme' } }
  assert.equal((await call('PUT', { body })).status, 401)
  assert.equal((await call('PUT', { body, pw: 'wrong' })).status, 401)
  assert.equal((await call('GET')).status, 401)
  assert.equal((await handle(new Request('https://x/api/clients'), store, undefined)).status, 401)
  assert.equal((await call('PUT', { pw: 'secret', body: { slug: 'Bad Slug', data: { client: 'A' } } })).status, 400)
  assert.equal((await call('PUT', { pw: 'secret', body: { slug: 'acme', data: {} } })).status, 400)

  const { id } = await (await call('PUT', { body, pw: 'secret' })).json()
  assert.match(id, /^acme-[0-9a-f]{12}$/)
  assert.deepEqual(await (await call('GET', { id })).json(), { client: 'Acme' })
  assert.equal((await call('GET', { id: 'acme' })).status, 404)

  assert.equal((await call('PUT', { id, pw: 'secret', body: { data: { client: 'Acme 2' } } })).status, 200)
  assert.equal((await call('PUT', { id: 'nope', pw: 'secret', body: { data: { client: 'X' } } })).status, 404)
  assert.deepEqual(await (await call('GET', { pw: 'secret' })).json(), [{ id, data: { client: 'Acme 2' } }])

  assert.equal((await call('DELETE', { id })).status, 401)
  assert.equal((await call('DELETE', { id, pw: 'secret' })).status, 200)
  assert.equal((await call('GET', { id })).status, 404)
})
