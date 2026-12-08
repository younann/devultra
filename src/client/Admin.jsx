import React, { useState } from 'react'
import template from './template.json'
import { totals } from './totals'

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

export default function Admin() {
  const [pw, setPw] = useState(() => sessionStorage.getItem('admin-pw') || '')
  const [clients, setClients] = useState(null)
  const [form, setForm] = useState(blank)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const api = async (method, { id, body } = {}) => {
    const res = await fetch(`/api/clients${id ? `?id=${encodeURIComponent(id)}` : ''}`, {
      method,
      headers: { Authorization: `Bearer ${pw}` },
      body: body && JSON.stringify(body)
    })
    if (res.status === 401) throw new Error('סיסמה שגויה')
    if (!res.ok) throw new Error(`שגיאה ${res.status}`)
    return res.json()
  }

  // Runs a request, shows its error, then reloads the list
  const run = async (fn) => {
    setBusy(true)
    setMsg('')
    try {
      await fn()
      setClients(await api('GET'))
      sessionStorage.setItem('admin-pw', pw)
    } catch (e) {
      setMsg(e.message)
    }
    setBusy(false)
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
      await api('PUT', { id: form.id, body: { slug: form.slug, data } })
      setForm(blank())
    })
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const input = (k, label, props = {}) => (
    <div className="grid content-start gap-2">
      <label htmlFor={`ad-${k}`} className="text-sm font-medium">{label}</label>
      <input id={`ad-${k}`} value={form[k]} onChange={set(k)} className="field" {...props} />
    </div>
  )
  const error = msg && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{msg}</p>

  if (!clients) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); run(async () => {}) }} className="card mx-auto my-24 grid max-w-sm gap-4 p-8 shadow-[var(--shadow)]">
        <h1 className="text-2xl font-semibold">ניהול לקוחות</h1>
        <div className="grid gap-2">
          <label htmlFor="ad-pw" className="text-sm font-medium">סיסמה</label>
          <input id="ad-pw" type="password" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className="field" dir="ltr" />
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
          <label htmlFor="ad-intro" className="text-sm font-medium">פתיח אישי בשאלון</label>
          <textarea id="ad-intro" rows={2} value={form.intro} onChange={set('intro')} className="field" />
        </div>
        <label className="flex items-center gap-3 sm:col-span-2">
          <input type="checkbox" checked={form.hasProposal} onChange={set('hasProposal')} className="size-4 accent-[var(--accent)]" />
          לפרסם הצעת מחיר
        </label>
        {form.hasProposal && (
          <div className="grid gap-2 sm:col-span-2">
            <label htmlFor="ad-proposal" className="text-sm font-medium">הצעת המחיר (JSON)</label>
            <textarea id="ad-proposal" rows={22} value={form.proposal} onChange={set('proposal')} spellCheck={false} dir="ltr" className="field font-mono text-sm" />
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
                  <button type="button" disabled={busy} onClick={() => window.confirm(`למחוק את ${c.data.client}? הקישורים יפסיקו לעבוד.`) && run(() => api('DELETE', { id: c.id }))} className="btn btn-secondary btn-sm">מחיקה</button>
                </span>
              </div>
              {['questionnaire', ...(c.data.proposal ? ['proposal'] : [])].map((kind) => {
                const url = `${window.location.origin}/${kind}/${c.id}/`
                return (
                  <div key={kind} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="w-24 text-ink-3">{kind === 'proposal' ? 'הצעת מחיר' : 'שאלון'}</span>
                    <a href={url} target="_blank" rel="noopener noreferrer" dir="ltr" className="min-w-0 flex-1 truncate underline underline-offset-4">{url}</a>
                    <button type="button" onClick={() => navigator.clipboard.writeText(url)} className="btn btn-secondary btn-sm">העתקה</button>
                  </div>
                )
              })}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
