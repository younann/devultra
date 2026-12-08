import React, { useEffect, useRef, useState } from 'react'
import { CheckCircle, WarningCircle } from '@phosphor-icons/react'
import { send } from './send'
import { SECTIONS, FIELDS } from './questions'

const choice = 'flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-bg px-4 py-3 text-[0.95rem] transition-colors has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent'

function Field({ f, initial, invalid }) {
  const id = `q-${f.name}`
  const star = f.required && <span className="text-red-600 dark:text-red-400" aria-hidden="true"> *</span>

  if (f.type === 'checks' || f.type === 'radio') {
    return (
      <fieldset className="sm:col-span-2">
        <legend className="mb-3 text-sm font-medium">{f.label}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {f.options.map((o) => (
            <label key={o} className={choice}>
              <input
                type={f.type === 'radio' ? 'radio' : 'checkbox'}
                name={f.name}
                value={o}
                defaultChecked={[].concat(initial || []).includes(o)}
                className="size-4 shrink-0 accent-[var(--accent)]"
              />
              {o}
            </label>
          ))}
        </div>
      </fieldset>
    )
  }

  const props = {
    id,
    name: f.name,
    required: f.required,
    defaultValue: initial || '',
    autoComplete: f.autoComplete,
    dir: f.ltr ? 'ltr' : undefined,
    'aria-invalid': invalid || undefined,
    'aria-describedby': invalid ? `${id}-err` : undefined,
    className: `field ${f.ltr ? 'text-end' : ''} ${invalid ? '!border-red-500' : ''}`
  }
  return (
    <div className={`grid content-start gap-2 ${f.type === 'textarea' || f.wide ? 'sm:col-span-2' : ''}`}>
      <label htmlFor={id} className="text-sm font-medium">{f.label}{star}</label>
      {f.type === 'textarea' ? <textarea rows={3} {...props} /> : <input type={f.type} {...props} />}
      {invalid && <p id={`${id}-err`} className="text-sm text-red-700 dark:text-red-300">{f.type === 'email' ? 'צריך כתובת אימייל תקינה' : 'שדה חובה'}</p>}
    </div>
  )
}

// Checkbox groups stay arrays so they restore cleanly
function collect(form) {
  const fd = new FormData(form)
  const out = {}
  for (const f of FIELDS) {
    const v = f.type === 'checks' ? fd.getAll(f.name) : (fd.get(f.name) || '').trim()
    if (v.length) out[f.name] = v
  }
  return out
}

export default function Questionnaire({ slug, data, saved }) {
  const [status, setStatus] = useState(saved?.submitted ? 'done' : 'idle')
  const [invalid, setInvalid] = useState([])
  const bar = useRef(null)
  const timer = useRef(null)
  // Client pages keep their answers on the server
  const synced = !!(slug && saved)

  const initial = {
    business: data?.client || new URLSearchParams(window.location.search).get('client') || '',
    contact: data?.contact,
    ...data?.prefill,
    ...saved?.answers
  }

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      clearTimeout(timer.current)
    }
  }, [])

  // POST is the final send and locks the answers
  const save = (form, method = 'PUT') =>
    fetch(`/api/answers?id=${encodeURIComponent(slug)}`, { method, body: JSON.stringify({ answers: collect(form) }) })

  const onChange = (e) => {
    if (!synced) return
    const form = e.currentTarget
    clearTimeout(timer.current)
    timer.current = setTimeout(() => save(form).then((r) => r.status === 409 && setStatus('done')).catch(() => {}), 1200)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const bad = [...form.querySelectorAll('[required]')].filter((el) => !el.value.trim() || !el.checkValidity())
    setInvalid(bad.map((el) => el.name))
    if (bad.length) {
      bad[0].scrollIntoView({ block: 'center' })
      bad[0].focus({ preventScroll: true })
      return
    }

    clearTimeout(timer.current)
    setStatus('sending')
    try {
      // Bots fill the hidden field; drop quietly
      if (!new FormData(form).get('_gotcha')) {
        if (synced) {
          const res = await save(form)
          if (res.status === 409) return setStatus('done')
          if (!res.ok) throw new Error('save failed')
        }
        const raw = collect(form)
        const answers = {}
        for (const f of FIELDS) if (raw[f.name]) answers[f.name === 'email' ? 'email' : f.label] = [].concat(raw[f.name]).join(', ')
        await send(`שאלון אפיון חדש – ${raw.business}`, { ...answers, 'מזהה לקוח': slug || 'כללי' })
        // The email is out, so a failed lock is retried once and never shown as an error
        if (synced) await save(form, 'POST').catch(() => save(form, 'POST')).catch(() => {})
      }
      setStatus('success')
      window.scrollTo(0, 0)
    } catch {
      setStatus('error')
    }
  }

  if (status === 'success' || status === 'done') {
    return (
      <div className="card mx-auto my-16 max-w-xl p-10 text-center shadow-[var(--shadow)]" role="status">
        <CheckCircle size={56} weight="fill" className="mx-auto text-accent" />
        <h1 className="mt-5 text-3xl font-semibold">{status === 'done' ? 'השאלון כבר נשלח' : `תודה${data?.contact ? `, ${data.contact}` : ''}!`}</h1>
        <p className="mt-3 text-ink-2">
          {status === 'done'
            ? 'התשובות שלכם כבר אצלי. אם צריך לעדכן משהו, כתבו לי בוואטסאפ או במייל.'
            : 'התשובות התקבלו. אעבור עליהן ואחזור אליכם תוך יום עסקים אחד עם הצעה מסודרת.'}
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 h-1.5 bg-surface-2" aria-hidden="true">
        <div ref={bar} className="bg-grad h-full origin-right scale-x-0" />
      </div>

      <header className="night aurora">
        <div className="mx-auto max-w-3xl px-4 pb-12 pt-10 sm:px-6">
          <img src="/brand/logo-full-light.webp" alt="DevUltra" width="188" height="30" className="h-[30px] w-auto" />
          <p className="mt-10 text-sm font-medium text-ink-3">שאלון אפיון</p>
          <h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">
            {data ? <>{data.contact ? `שלום ${data.contact},` : 'שלום,'}<br /><span className="text-grad">{data.client}</span></> : 'ספרו לי על הפרויקט'}
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg text-ink-2">
            {data?.intro || 'כמה שאלות קצרות שיעזרו לי להבין מה אתם צריכים ולהכין הצעה מדויקת.'} זה לוקח בערך 10 דקות, ורק ארבעת השדות המסומנים בכוכבית הם חובה.
          </p>
        </div>
      </header>

      <form onSubmit={onSubmit} onChange={onChange} noValidate className="mx-auto grid max-w-3xl gap-5 px-4 py-10 sm:px-6">
        {/* Honeypot */}
        <div className="hidden" aria-hidden="true">
          <label>לא למלא<input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" /></label>
        </div>

        {SECTIONS.map((s, i) => (
          <section key={s.title} className="card p-6 shadow-[var(--shadow)] sm:p-8" aria-labelledby={`sec-${i}`}>
            <h2 id={`sec-${i}`} className="mb-6 flex items-center gap-3 text-xl font-semibold">
              <span className="bg-grad-deep grid size-8 shrink-0 place-items-center rounded-full text-sm text-white">{i + 1}</span>
              {s.title}
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              {s.fields.map((f) => <Field key={f.name} f={f} initial={initial[f.name]} invalid={invalid.includes(f.name)} />)}
            </div>
          </section>
        ))}

        {status === 'error' && (
          <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <WarningCircle size={20} className="shrink-0" />
            השליחה נכשלה. התשובות שלכם עדיין כאן, נסו שוב או שלחו לי הודעה בוואטסאפ.
          </div>
        )}
        <button type="submit" disabled={status === 'sending'} className="btn btn-primary w-full disabled:cursor-wait disabled:opacity-70">
          {status === 'sending' ? 'שולח...' : 'שליחת השאלון'}
        </button>
        {synced && (
          <p className="text-center text-sm text-ink-3">התשובות נשמרות אוטומטית, ואפשר להמשיך מכל מכשיר עם אותו קישור. אחרי השליחה אי אפשר לשלוח שוב.</p>
        )}
      </form>
    </>
  )
}
