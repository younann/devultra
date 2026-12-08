// Client pages API: anyone with an id can read it, the rest needs the admin password
/* global process */
import crypto from 'node:crypto'
import { getStore } from '@netlify/blobs'

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const hash = (s) => crypto.createHash('sha256').update(s).digest()

export async function handle(req, store, password) {
  const id = new URL(req.url).searchParams.get('id')

  if (req.method === 'GET' && id) {
    const data = await store.get(id, { type: 'json' })
    return data ? json(data) : json({ error: 'not found' }, 404)
  }

  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '')
  if (!password || !crypto.timingSafeEqual(hash(token), hash(password))) return json({ error: 'unauthorized' }, 401)

  if (req.method === 'GET') {
    // shortcut: one read per client, add paging past a few hundred clients
    const { blobs } = await store.list()
    return json(await Promise.all(blobs.map(async ({ key }) => ({ id: key, data: await store.get(key, { type: 'json' }) }))))
  }
  if (req.method === 'PUT') {
    const { slug, data } = (await req.json().catch(() => null)) || {}
    if (typeof data?.client !== 'string' || !data.client.trim()) return json({ error: 'client name required' }, 400)
    if (id ? !(await store.get(id)) : !SLUG.test(slug || '')) return json({ error: id ? 'not found' : 'bad slug' }, id ? 404 : 400)
    const key = id || `${slug}-${crypto.randomBytes(6).toString('hex')}`
    await store.setJSON(key, data)
    return json({ id: key })
  }
  if (req.method === 'DELETE' && id) {
    await store.delete(id)
    return json({ ok: true })
  }
  return json({ error: 'method not allowed' }, 405)
}

export default (req) => handle(req, getStore({ name: 'clients', consistency: 'strong' }), process.env.ADMIN_PASSWORD)
export const config = { path: '/api/clients' }
