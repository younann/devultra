import React, { useState } from 'react'
import template from './template.json'
import { totals } from './totals'
import { FIELDS } from './questions'

const blank = () => ({
  id: null,
  slug: '',
  client: '',
  contact: '',
  intro: template.intro,
  phone: '',
  email: '',
  hasProposal: false,
  proposal: JSON.stringify({ ...template.proposal, number: `Q-${Date.now().toString().slice(-6)}`, date: new Date().toISOString().slice(0, 10) }, null, 2)
})

const toForm = ({ id, data }) => ({
  ...blank(),
  id,
  client: data.client,
  contact: data.contact || '',
  intro: data.intro || '',
  phone: data.prefill?.phone || '',
  email: data.prefill?.email || '',
  hasProposal: !!data.proposal,
  ...(data.proposal && { proposal: JSON.stringify(data.proposal, null, 2) })
})

const when = (t) => new Date(t).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' })
const span = (s) => (s < 60 ? `${s} שנ׳` : `${Math.round(s / 60)} דק׳`)
const lines = (a, skip = []) => FIELDS.filter((f) => a[f.name] && !skip.includes(f.name)).map((f) => `${f.label}: ${[].concat(a[f.name]).join(', ')}`).join('\n')
const toPrompt = (a) =>
  'Client questionnaire answers for a new project, in Hebrew. Translate them and write a project brief in English: business and goal, users and languages, version one scope (the three must-haves first, other features later), platform and stack, integrations, design direction, deadline, and open questions. Ask about anything unclear instead of guessing.\n\n' +
  lines(a)
// Contact details stay out of the pricing prompt
const toPricePrompt = (a) =>
  `I run a one-person software studio in Israel. Below are a client's questionnaire answers, in Hebrew, describing the app they want. Search the web, in Hebrew and English, for what Israeli freelancers and small studios (1 to 5 people, not large agencies, offshore teams or no-code builders) charge in ${new Date().getFullYear()} for a comparable app, and give me a rough fixed-price estimate for this project.

All prices in ILS before VAT. Reply in English with:
1. One paragraph on what the app is and what drives its cost.
2. A table: the base build, then every feature, integration, platform and language the client asked for, each with low, typical and high price, estimated hours, and source links.
3. Total low, typical and high, and a monthly maintenance price.
4. What is unclear in the answers and how much it could move the price.
5. The typical prices as a JSON array of line items, titles and texts in Hebrew, whole shekels: [{ "title": "", "text": "", "price": 0 }]

Say where you found too little Israeli data and had to estimate. If sources disagree widely, say so.

${lines(a, ['contact', 'phone', 'email', 'reply'])}`
const KIND = { questionnaire: 'שאלון', proposal: 'הצעת מחיר' }
const EVENT = { view: 'צפייה', print: 'הדפסה / PDF', whatsapp: 'לחיצה על וואטסאפ', email: 'לחיצה על מייל', approve: 'אישור ההצעה' }

function Stats({ stats }) {
  if (!stats) return <p className="text-sm text-ink-3">הלקוח עדיין לא פתח את הקישורים.</p>
  const pages = Object.keys(KIND).filter((k) => stats[k])
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">
        פעילות: {pages.map((k) => `${KIND[k]} ${stats[k].views} צפיות`).join(' · ')}
      </summary>
      <ul className="mt-3 grid gap-1">
        {pages.map((k) => {
          const p = stats[k]
          const clicks = Object.keys(EVENT).filter((e) => e !== 'view' && p[e]).map((e) => `${EVENT[e]} ×${p[e]}`)
          return (
            <li key={k}>
              <strong>{KIND[k]}:</strong> {p.views} צפיות · זמן בעמוד {span(p.seconds)}
              {p.first && ` · ראשונה ${when(p.first)} · אחרונה ${when(p.last)}`}
              {clicks.length > 0 && ` · ${clicks.join(' · ')}`}
            </li>
          )
        })}
      </ul>
      <ol className="mt-3 grid gap-1 text-ink-2">
        {stats.log.map((e, i) => (
          <li key={i}>{when(e.t)} · {KIND[e.kind]} · {EVENT[e.event]} · {e.device === 'mobile' ? 'נייד' : 'מחשב'}</li>
        ))}
      </ol>
    </details>
  )
}

export default function Admin() {
  // Session lives in memory only; a reload asks to log in again
  const [token, setToken] = useState('')
  const [pw, setPw] = useState('')
  const [code, setCode] = useState('')
  const [clients, setClients] = useState(null)
  const [form, setForm] = useState(blank)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const request = async (method, { id, body, auth = token } = {}) => {
    const res = await fetch(`/api/clients${id ? `?id=${encodeURIComponent(id)}` : ''}`, {
      method,
      headers: auth ? { Authorization: `Bearer ${auth}` } : {},
      body: body && JSON.stringify(body)
    })
    if (res.status === 401) {
      setClients(null)
      throw new Error(auth ? 'פג תוקף החיבור, התחברו שוב' : 'סיסמה או קוד שגויים')
    }
    if (res.status === 429) throw new Error('יותר מדי ניסיונות. נסו שוב בעוד 15 דקות')
    if (res.status === 503) throw new Error('הכניסה לא הוגדרה בשרת')
    if (!res.ok) throw new Error(`שגיאה ${res.status}`)
    return res.json()
  }

  // Runs a request, shows its error, then reloads the list
  const run = async (fn) => {
    setBusy(true)
    setMsg('')
    try {
      const auth = (await fn()) || token
      setClients(await request('GET', { auth }))
    } catch (e) {
      setMsg(e.message)
    }
    setBusy(false)
  }

  const login = (e) => {
    e.preventDefault()
    run(async () => {
      const { token: fresh } = await request('POST', { body: { password: pw, code }, auth: '' })
      setToken(fresh)
      setPw('')
      setCode('')
      return fresh
    })
  }

  const save = (e) => {
    e.preventDefault()
    let proposal
    if (form.hasProposal) {
      try {
        proposal = JSON.parse(form.proposal)
        totals(proposal)
        for (const k of ['need', 'stages', 'included', 'excluded', 'nextSteps']) if (!Array.isArray(proposal[k])) throw new Error(k)
        if (!proposal.solution?.features) throw new Error('solution')
      } catch (err) {
        return setMsg(`הצעת המחיר לא תקינה: ${err.message}`)
      }
    }
    const data = {
      client: form.client.trim(),
      contact: form.contact.trim(),
      intro: form.intro.trim(),
      prefill: { ...(form.phone && { phone: form.phone }), ...(form.email && { email: form.email }) },
      ...(proposal && { proposal })
    }
    run(async () => {
      await request('PUT', { id: form.id, body: { slug: form.slug, data } })
      setForm(blank())
    })
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const input = (k, label, props = {}) => (
    <div className="grid content-start gap-2">
      <label htmlFor={`admin-${k}`} className="text-sm font-medium">{label}</label>
      <input id={`admin-${k}`} value={form[k]} onChange={set(k)} className="field" {...props} />
    </div>
  )
  const error = msg && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{msg}</p>

  if (!clients) {
    return (
      <form onSubmit={login} className="card mx-auto my-24 grid max-w-sm gap-4 p-8 shadow-[var(--shadow)]">
        <h1 className="text-2xl font-semibold">ניהול לקוחות</h1>
        <div className="grid gap-2">
          <label htmlFor="admin-pw" className="text-sm font-medium">סיסמה</label>
          <input id="admin-pw" type="password" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className="field" dir="ltr" />
        </div>
        <div className="grid gap-2">
          <label htmlFor="admin-code" className="text-sm font-medium">קוד מאפליקציית האימות</label>
          <input id="admin-code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className="field" dir="ltr" />
        </div>
        {error}
        <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-70">כניסה</button>
      </form>
    )
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-5 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold">ניהול לקוחות</h1>

      <form onSubmit={save} className="card grid gap-5 p-6 shadow-[var(--shadow)] sm:grid-cols-2 sm:p-8">
        <h2 className="text-xl font-semibold sm:col-span-2">{form.id ? `עריכה: ${form.id}` : 'לקוח חדש'}</h2>
        {input('client', 'שם העסק', { required: true })}
        {input('contact', 'איש קשר')}
        {!form.id && input('slug', 'מזהה באנגלית לקישור (למשל acme-bakery)', { required: true, dir: 'ltr', pattern: '[a-z0-9]+(-[a-z0-9]+)*', title: 'אותיות קטנות באנגלית, ספרות ומקפים' })}
        {input('phone', 'טלפון (ימולא מראש בשאלון)', { dir: 'ltr', type: 'tel' })}
        {input('email', 'אימייל (ימולא מראש בשאלון)', { dir: 'ltr', type: 'email' })}
        <div className="grid gap-2 sm:col-span-2">
          <label htmlFor="admin-intro" className="text-sm font-medium">פתיח אישי בשאלון</label>
          <textarea id="admin-intro" rows={2} value={form.intro} onChange={set('intro')} className="field" />
        </div>
        <label className="flex items-center gap-3 sm:col-span-2">
          <input type="checkbox" checked={form.hasProposal} onChange={set('hasProposal')} className="size-4 accent-[var(--accent)]" />
          לפרסם הצעת מחיר
        </label>
        {form.hasProposal && (
          <div className="grid gap-2 sm:col-span-2">
            <label htmlFor="admin-proposal" className="text-sm font-medium">הצעת המחיר (JSON)</label>
            <textarea id="admin-proposal" rows={22} value={form.proposal} onChange={set('proposal')} spellCheck={false} dir="ltr" className="field font-mono text-sm" />
          </div>
        )}
        <div className="sm:col-span-2">{error}</div>
        <div className="flex gap-3 sm:col-span-2">
          <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-70">{form.id ? 'שמירה' : 'יצירת לקוח'}</button>
          {form.id && <button type="button" onClick={() => setForm(blank())} className="btn btn-secondary">ביטול</button>}
        </div>
      </form>

      <section className="card p-6 shadow-[var(--shadow)] sm:p-8">
        <h2 className="mb-4 text-xl font-semibold">לקוחות ({clients.length})</h2>
        {clients.length === 0 && <p className="text-ink-2">עדיין אין לקוחות.</p>}
        <ul>
          {clients.map((c) => (
            <li key={c.id} className="grid gap-2 border-b border-line py-4 last:border-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <strong>{c.data.client}{c.data.contact && <span className="font-normal text-ink-3"> · {c.data.contact}</span>}</strong>
                <span className="flex gap-2">
                  <button type="button" onClick={() => { setForm(toForm(c)); window.scrollTo(0, 0) }} className="btn btn-secondary btn-sm">עריכה</button>
                  <button type="button" disabled={busy} onClick={() => window.confirm(`למחוק את ${c.data.client}? הקישורים יפסיקו לעבוד.`) && run(async () => { await request('DELETE', { id: c.id }) })} className="btn btn-secondary btn-sm">מחיקה</button>
                </span>
              </div>
              {['questionnaire', ...(c.data.proposal ? ['proposal'] : [])].map((kind) => {
                const url = `${window.location.origin}/${kind}/${c.id}/`
                return (
                  <div key={kind} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="w-24 text-ink-3">{kind === 'proposal' ? 'הצעת מחיר' : 'שאלון'}</span>
                    <a href={`${url}?preview=1`} target="_blank" rel="noopener noreferrer" dir="ltr" className="min-w-0 flex-1 truncate underline underline-offset-4">{url}</a>
                    <button type="button" onClick={() => navigator.clipboard.writeText(url)} className="btn btn-secondary btn-sm">העתקה</button>
                  </div>
                )
              })}
              <Stats stats={c.stats} />
              {c.answers && (
                <details className="text-sm">
                  <summary className="cursor-pointer font-medium">
                    {c.answers.submitted ? 'השאלון נשלח' : 'טיוטת שאלון'} · {new Date(c.answers.updatedAt).toLocaleString('he-IL')}
                  </summary>
                  <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
                    {FIELDS.filter((f) => c.answers.answers[f.name]).map((f) => (
                      <React.Fragment key={f.name}>
                        <dt className="text-ink-3">{f.label}</dt>
                        <dd className="whitespace-pre-wrap">{[].concat(c.answers.answers[f.name]).join(', ')}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                  <button type="button" onClick={() => navigator.clipboard.writeText(toPrompt(c.answers.answers))} className="btn btn-secondary btn-sm me-2 mt-3">העתקה כפרומפט</button>
                  <button type="button" onClick={() => navigator.clipboard.writeText(toPricePrompt(c.answers.answers))} className="btn btn-secondary btn-sm me-2 mt-3">העתקת פרומפט תמחור</button>
                  {c.answers.submitted && (
                    <button type="button" disabled={busy} onClick={() => run(async () => { await request('PATCH', { id: c.id }) })} className="btn btn-secondary btn-sm mt-3">פתיחה מחדש לעריכה</button>
                  )}
                </details>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
