// Client pages API: anyone with an id can read it, the rest needs an admin session
/* global process */
import crypto from 'node:crypto'
import { getStore } from '@netlify/blobs'

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MIN_PASSWORD = 20
const MAX_FAILS = 5
const LOCK_MS = 15 * 60e3
const SESSION_MS = 4 * 60 * 60e3
const MAX_ANSWERS = 50_000
const EVENTS = ['view', 'time', 'print', 'whatsapp', 'email', 'approve']
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest()
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b))

function base32(s) {
  let bits = ''
  for (const c of s.toUpperCase().replace(/[\s=]/g, '')) {
    const v = B32.indexOf(c)
    if (v < 0) throw new Error('bad base32')
    bits += v.toString(2).padStart(5, '0')
  }
  return Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)))
}

// RFC 6238, 30 second steps, 6 digits
export function totp(secret, now) {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30e3)))
  const h = crypto.createHmac('sha1', base32(secret)).update(counter).digest()
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1e6).padStart(6, '0')
}

const sign = (env, exp) => crypto.createHmac('sha256', hash(`${env.password}:${env.totpSecret}`)).update(String(exp)).digest('hex')

async function login(req, env) {
  const key = `fail-${hash(env.ip).toString('hex').slice(0, 32)}`
  const fails = (await env.auth.get(key, { type: 'json' })) || { count: 0, until: 0 }
  if (fails.until > env.now) return json({ error: 'locked' }, 429)

  const { password, code } = (await req.json().catch(() => null)) || {}
  // One step either side covers clock drift; check everything so timing says nothing
  const codeOk = [-30e3, 0, 30e3].map((d) => same(code, totp(env.totpSecret, env.now + d))).includes(true)
  if (!(same(password, env.password) && codeOk)) {
    // shortcut: fail records are never cleaned up, add expiry if the store grows
    const count = fails.count + 1
    await env.auth.setJSON(key, count >= MAX_FAILS ? { count: 0, until: env.now + LOCK_MS } : { count, until: 0 })
    return json({ error: 'unauthorized' }, 401)
  }
  await env.auth.delete(key)
  const exp = env.now + SESSION_MS
  return json({ token: `${exp}.${sign(env, exp)}`, exp })
}

// Questionnaire answers: the client's link reads and saves them until the final send
async function answersApi(req, env, id) {
  if (!id || !(await env.store.get(id))) return json({ error: 'not found' }, 404)
  const saved = (await env.answers.get(id, { type: 'json' })) || { answers: {}, submitted: false }
  if (req.method === 'GET') return json(saved)
  if (req.method !== 'PUT' && req.method !== 'POST') return json({ error: 'method not allowed' }, 405)
  if (saved.submitted) return json({ error: 'already submitted' }, 409)

  const text = await req.text()
  let answers
  try { answers = JSON.parse(text).answers } catch { /* rejected below */ }
  const isText = (v) => typeof v === 'string'
  const ok = text.length <= MAX_ANSWERS && answers && typeof answers === 'object' && !Array.isArray(answers) &&
    Object.values(answers).every((v) => isText(v) || (Array.isArray(v) && v.every(isText)))
  if (!ok) return json({ error: 'bad answers' }, 400)

  await env.answers.setJSON(id, { answers, submitted: req.method === 'POST', updatedAt: env.now })
  return json({ ok: true })
}

// Page stats per client link: views, visible time and button clicks
async function track(req, env, id) {
  if (req.method !== 'POST' || !id || !(await env.store.get(id))) return json({ error: 'not found' }, 404)
  const { kind, event, seconds } = await req.json().catch(() => ({}))
  if (!['questionnaire', 'proposal'].includes(kind) || !EVENTS.includes(event)) return json({ error: 'bad event' }, 400)

  // shortcut: read then write, two events in the same instant can lose one; fine at this volume
  const stats = (await env.stats.get(id, { type: 'json' })) || { log: [] }
  const page = (stats[kind] ||= { views: 0, seconds: 0 })
  if (event === 'time') {
    page.seconds += Math.min(Math.max(Math.round(Number(seconds)) || 0, 0), 3600)
  } else {
    if (event === 'view') Object.assign(page, { views: page.views + 1, first: page.first || env.now, last: env.now })
    else page[event] = (page[event] || 0) + 1
    const device = /Mobi|Android|iPhone|iPad/.test(req.headers.get('user-agent') || '') ? 'mobile' : 'desktop'
    stats.log = [{ t: env.now, kind, event, device }, ...stats.log].slice(0, 50)
  }
  await env.stats.setJSON(id, stats)
  return json({ ok: true })
}

export async function handle(req, env) {
  const { store } = env
  const url = new URL(req.url)
  const id = url.searchParams.get('id')
  if (url.pathname.endsWith('/answers')) return answersApi(req, env, id)
  if (url.pathname.endsWith('/track')) return track(req, env, id)

  if (req.method === 'GET' && id) {
    const data = await store.get(id, { type: 'json' })
    return data ? json(data) : json({ error: 'not found' }, 404)
  }

  if ((env.password || '').length < MIN_PASSWORD || !env.totpSecret) return json({ error: 'admin not configured' }, 503)
  if (req.method === 'POST') return login(req, env)

  const [exp, sig] = (req.headers.get('authorization') || '').replace(/^Bearer /, '').split('.')
  if (!(Number(exp) > env.now && same(sig, sign(env, exp)))) return json({ error: 'unauthorized' }, 401)

  if (req.method === 'GET') {
    // shortcut: one read per client, add paging past a few hundred clients
    const { blobs } = await store.list()
    return json(await Promise.all(blobs.map(async ({ key }) => ({ id: key, data: await store.get(key, { type: 'json' }), answers: await env.answers.get(key, { type: 'json' }), stats: await env.stats.get(key, { type: 'json' }) }))))
  }
  if (req.method === 'PUT') {
    const { slug, data } = (await req.json().catch(() => null)) || {}
    if (typeof data?.client !== 'string' || !data.client.trim()) return json({ error: 'client name required' }, 400)
    if (id ? !(await store.get(id)) : !SLUG.test(slug || '')) return json({ error: id ? 'not found' : 'bad slug' }, id ? 404 : 400)
    const key = id || `${slug}-${crypto.randomBytes(6).toString('hex')}`
    await store.setJSON(key, data)
    return json({ id: key })
  }
  // Lets a client send the questionnaire again, answers kept
  if (req.method === 'PATCH' && id) {
    const saved = await env.answers.get(id, { type: 'json' })
    if (saved) await env.answers.setJSON(id, { ...saved, submitted: false })
    return json({ ok: true })
  }
  if (req.method === 'DELETE' && id) {
    await store.delete(id)
    await env.answers.delete(id)
    await env.stats.delete(id)
    return json({ ok: true })
  }
  return json({ error: 'method not allowed' }, 405)
}

export default (req, context) =>
  handle(req, {
    store: getStore({ name: 'clients', consistency: 'strong' }),
    answers: getStore({ name: 'answers', consistency: 'strong' }),
    stats: getStore({ name: 'stats', consistency: 'strong' }),
    auth: getStore({ name: 'admin-auth', consistency: 'strong' }),
    password: process.env.ADMIN_PASSWORD,
    totpSecret: process.env.ADMIN_TOTP_SECRET,
    ip: context.ip,
    now: Date.now()
  })
export const config = { path: ['/api/clients', '/api/answers', '/api/track'] }
