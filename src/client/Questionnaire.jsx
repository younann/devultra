import React, { useEffect, useRef, useState } from 'react'
import { CheckCircle, WarningCircle } from '@phosphor-icons/react'
import { send } from './send'

const SECTIONS = [
  {
    title: 'פרטי העסק',
    fields: [
      { name: 'business', label: 'שם העסק', type: 'text', required: true, autoComplete: 'organization' },
      { name: 'contact', label: 'איש קשר', type: 'text', required: true, autoComplete: 'name' },
      { name: 'phone', label: 'טלפון', type: 'tel', required: true, autoComplete: 'tel', ltr: true },
      { name: 'email', label: 'אימייל', type: 'email', required: true, autoComplete: 'email', ltr: true },
      { name: 'website', label: 'אתר או עמוד עסקי קיים', type: 'text', ltr: true, wide: true },
      { name: 'about', label: 'בכמה מילים, מה העסק עושה?', type: 'textarea' }
    ]
  },
  {
    title: 'מטרת האפליקציה',
    fields: [
      { name: 'goal', label: 'מה האפליקציה צריכה לעשות? איזו בעיה היא פותרת?', type: 'textarea' },
      { name: 'success', label: 'איך תדעו שהפרויקט הצליח?', type: 'textarea' },
      { name: 'existing', label: 'יש היום פתרון קיים?', type: 'radio', options: ['אין, עובדים ידנית', 'אקסל או וואטסאפ', 'יש מערכת וצריך להחליף אותה', 'יש מערכת וצריך לשדרג אותה'] }
    ]
  },
  {
    title: 'המשתמשים',
    fields: [
      { name: 'users', label: 'מי ישתמש באפליקציה?', type: 'checks', options: ['לקוחות פרטיים', 'לקוחות עסקיים', 'עובדי העסק', 'מנהלים', 'ספקים או שותפים'] },
      { name: 'volume', label: 'כמה משתמשים צפויים בשנה הראשונה?', type: 'radio', options: ['עד 100', '100 עד 1,000', '1,000 עד 10,000', 'יותר מ-10,000', 'עדיין לא ידוע'] },
      { name: 'languages', label: 'באילו שפות?', type: 'checks', options: ['עברית', 'ערבית', 'אנגלית', 'רוסית'] }
    ]
  },
  {
    title: 'פלטפורמה',
    fields: [
      { name: 'platform', label: 'איפה האפליקציה צריכה לעבוד?', type: 'checks', options: ['אתר / אפליקציית ווב', 'אייפון (iOS)', 'אנדרואיד', 'מערכת ניהול פנימית', 'לא בטוח, אשמח להמלצה'] }
    ]
  },
  {
    title: 'פיצ׳רים',
    fields: [
      { name: 'features', label: 'מה צריך להיות באפליקציה?', type: 'checks', options: ['הרשמה והתחברות', 'תשלומים אונליין', 'הזמנת תורים / יומן', 'קטלוג מוצרים או שירותים', 'עגלת קניות והזמנות', 'התראות (Push / SMS / וואטסאפ)', 'צ׳אט או הודעות', 'מפות ומיקום', 'העלאת קבצים ותמונות', 'דוחות וסטטיסטיקות', 'פאנל ניהול', 'צ׳אטבוט AI'] },
      { name: 'featuresOther', label: 'פיצ׳רים נוספים שלא ברשימה', type: 'textarea' },
      { name: 'must', label: 'שלושת הדברים שחייבים להיות בגרסה הראשונה', type: 'textarea' }
    ]
  },
  {
    title: 'חיבורים למערכות אחרות',
    fields: [
      { name: 'integrations', label: 'לאילו מערכות צריך להתחבר?', type: 'checks', options: ['חשבוניות (חשבונית ירוקה, iCount וכד׳)', 'סליקת אשראי', 'CRM', 'וואטסאפ עסקי', 'Google Calendar / יומן', 'מלאי / ERP', 'דיוור (מייל / SMS)', 'אין צורך'] },
      { name: 'integrationsOther', label: 'מערכת אחרת', type: 'text', wide: true }
    ]
  },
  {
    title: 'עיצוב',
    fields: [
      { name: 'brand', label: 'יש לכם מיתוג קיים?', type: 'radio', options: ['יש לוגו וצבעים', 'יש לוגו בלבד', 'אין, צריך מיתוג'] },
      { name: 'style', label: 'איזה סגנון מתאים לכם?', type: 'checks', options: ['נקי ומינימליסטי', 'צבעוני ושמח', 'יוקרתי', 'טכנולוגי', 'חם ואישי'] },
      { name: 'inspiration', label: 'אתרים או אפליקציות שאתם אוהבים (קישורים)', type: 'textarea' }
    ]
  },
  {
    title: 'לוח זמנים ותקציב',
    fields: [
      { name: 'timeline', label: 'מתי תרצו לעלות לאוויר?', type: 'radio', options: ['כמה שיותר מהר', 'תוך חודש עד חודשיים', 'תוך 3 עד 4 חודשים', 'גמיש'] },
      { name: 'deadline', label: 'יש תאריך יעד מחייב?', type: 'text', wide: true },
      { name: 'budget', label: 'מה מסגרת התקציב?', type: 'radio', options: ['עד ₪10,000', '₪10,000 עד ₪25,000', '₪25,000 עד ₪50,000', '₪50,000 עד ₪100,000', 'מעל ₪100,000', 'עדיין לא ידוע'] }
    ]
  },
  {
    title: 'אחרי ההשקה',
    fields: [
      { name: 'maintenance', label: 'תרצו ליווי ותחזוקה שוטפת?', type: 'radio', options: ['כן, כולל אחסון, גיבויים ועדכונים', 'רק תיקונים לפי הצורך', 'עדיין לא ידוע'] },
      { name: 'content', label: 'מי יעדכן את התוכן?', type: 'radio', options: ['אנחנו, בעצמנו', 'DevUltra', 'עוד לא החלטנו'] },
      { name: 'growth', label: 'לאן תרצו שהמוצר יגיע בעוד שנה?', type: 'textarea' }
    ]
  },
  {
    title: 'משהו נוסף',
    fields: [
      { name: 'notes', label: 'כל דבר שחשוב שאדע', type: 'textarea' },
      { name: 'reply', label: 'איך נוח לכם שאחזור אליכם?', type: 'radio', options: ['וואטסאפ', 'טלפון', 'מייל'] }
    ]
  }
]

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

export default function Questionnaire({ slug, data }) {
  const [status, setStatus] = useState('idle')
  const [invalid, setInvalid] = useState([])
  const bar = useRef(null)

  const initial = {
    business: data?.client || new URLSearchParams(window.location.search).get('client') || '',
    contact: data?.contact,
    ...data?.prefill
  }

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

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

    const fd = new FormData(form)
    setStatus('sending')
    try {
      // Bots fill the hidden field; drop quietly
      if (!fd.get('_gotcha')) {
        const answers = {}
        for (const f of SECTIONS.flatMap((s) => s.fields)) {
          const value = fd.getAll(f.name).join(', ').trim()
          if (value) answers[f.name === 'email' ? 'email' : f.label] = value
        }
        await send(`שאלון אפיון חדש – ${fd.get('business')}`, { ...answers, 'מזהה לקוח': slug || 'כללי' })
      }
      setStatus('success')
      window.scrollTo(0, 0)
    } catch {
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <div className="card mx-auto my-16 max-w-xl p-10 text-center shadow-[var(--shadow)]" role="status">
        <CheckCircle size={56} weight="fill" className="mx-auto text-accent" />
        <h1 className="mt-5 text-3xl font-semibold">תודה{data?.contact ? `, ${data.contact}` : ''}!</h1>
        <p className="mt-3 text-ink-2">התשובות התקבלו. אעבור עליהן ואחזור אליכם תוך יום עסקים אחד עם הצעה מסודרת.</p>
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

      <form onSubmit={onSubmit} noValidate className="mx-auto grid max-w-3xl gap-5 px-4 py-10 sm:px-6">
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
      </form>
    </>
  )
}
