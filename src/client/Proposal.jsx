import React, { useState } from 'react'
import { Check, X, WhatsappLogo, EnvelopeSimple, Printer, CheckCircle, WarningCircle } from '@phosphor-icons/react'
import { legalContact } from '../legal'
import { totals, money } from './totals'
import { send } from './send'
import { track } from './track'

const WHATSAPP = '972506598192'
const date = (d) => d.toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' })

function Section({ title, children }) {
  return (
    <section className="card p-6 shadow-[var(--shadow)] sm:p-8">
      <h2 className="mb-5 text-2xl font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Approve({ slug, data, total }) {
  const [status, setStatus] = useState('idle')

  const onSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setStatus('sending')
    try {
      if (!fd.get('_gotcha')) {
        await send(`הצעת מחיר אושרה – ${data.client}`, {
          'מספר הצעה': data.proposal.number,
          'שם המאשר/ת': fd.get('name'),
          'תפקיד': fd.get('role'),
          'סה״כ כולל מע״מ': money(total),
          'מזהה לקוח': slug
        })
      }
      track(slug, 'proposal', 'approve')
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <p role="status" className="flex items-center justify-center gap-2 text-lg font-medium">
        <CheckCircle size={26} weight="fill" /> תודה! האישור התקבל, אחזור אליכם היום עם ההסכם.
      </p>
    )
  }
  return (
    <form onSubmit={onSubmit} className="mx-auto grid max-w-xl gap-4 text-start sm:grid-cols-2">
      <div className="hidden" aria-hidden="true">
        <label>לא למלא<input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-2">
        <label htmlFor="ap-name" className="text-sm font-medium">שם מלא</label>
        <input id="ap-name" name="name" required autoComplete="name" defaultValue={data.contact} className="field" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="ap-role" className="text-sm font-medium">תפקיד</label>
        <input id="ap-role" name="role" autoComplete="organization-title" className="field" />
      </div>
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" required className="mt-1 size-4 shrink-0 accent-[var(--accent)]" />
        קראתי את ההצעה ואני מאשר/ת אותה בשם {data.client}
      </label>
      {status === 'error' && (
        <p role="alert" className="flex items-center gap-2 text-sm text-red-300 sm:col-span-2">
          <WarningCircle size={18} className="shrink-0" /> השליחה נכשלה. נסו שוב או אשרו בוואטסאפ.
        </p>
      )}
      <button type="submit" disabled={status === 'sending'} className="btn btn-primary disabled:cursor-wait disabled:opacity-70 sm:col-span-2">
        {status === 'sending' ? 'שולח...' : 'אישור ההצעה'}
      </button>
    </form>
  )
}

export default function Proposal({ slug, data }) {
  const p = data.proposal
  const t = totals(p)
  const issued = new Date(p.date)
  const validUntil = new Date(issued.getTime() + p.validDays * 864e5)
  const waText = `היי יונאן, אני מאשר/ת את הצעת המחיר ${p.number} עבור ${data.client}.`
  const mail = `mailto:${legalContact.email}?subject=${encodeURIComponent(`שאלה על הצעת מחיר ${p.number} – ${data.client}`)}`

  return (
    <>
      <header className="night aurora">
        <div className="mx-auto max-w-4xl px-4 pb-12 pt-10 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <img src="/brand/logo-full-light.webp" alt="DevUltra" width="188" height="30" className="h-[30px] w-auto" />
            <button type="button" onClick={() => { track(slug, 'proposal', 'print'); window.print() }} className="btn btn-secondary btn-sm no-print">
              <Printer size={18} /> הורדה כ-PDF / הדפסה
            </button>
          </div>
          <p className="mt-10 text-sm font-medium text-ink-3">הצעת מחיר</p>
          <h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">
            {p.title}<br /><span className="text-grad">{data.client}</span>
          </h1>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-4">
            {[
              ['לכבוד', data.contact],
              ['מספר הצעה', p.number],
              ['תאריך', date(issued)],
              ['בתוקף עד', `${date(validUntil)} (${p.validDays} ימים)`]
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-ink-3">{k}</dt>
                <dd className="mt-1 font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="mx-auto grid max-w-4xl gap-5 px-4 py-10 sm:px-6">
        <Section title="מי אני">
          <p className="text-ink-2">
            אני יונאן, מפתח בכיר והבעלים של DevUltra. אני בונה אתרים, אפליקציות וכלי AI לעסקים בישראל.
            אתם עובדים ישירות איתי, מהשיחה הראשונה ועד אחרי ההשקה: מחיר קבוע בכתב, גרסה לצפייה בכל שבוע, וליווי בעברית, ערבית ואנגלית.
          </p>
        </Section>

        <Section title="מה הבנתי שאתם צריכים">
          {p.need.map((text) => <p key={text} className="mb-3 text-ink-2 last:mb-0">{text}</p>)}
        </Section>

        <Section title="הפתרון המוצע">
          <p className="mb-6 text-ink-2">{p.solution.summary}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {p.solution.features.map((f) => (
              <li key={f.title} className="avoid-break rounded-2xl border border-line bg-bg p-5">
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1 text-[0.95rem] text-ink-2">{f.text}</p>
              </li>
            ))}
          </ul>
          {p.solution.tech?.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="טכנולוגיות">
              {p.solution.tech.map((tag) => (
                <li key={tag} dir="ltr" className="rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent">{tag}</li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="שלבי העבודה">
          <ol className="grid gap-5">
            {p.stages.map((s, i) => (
              <li key={s.title} className="avoid-break flex gap-4">
                <span className="bg-grad-deep grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold text-white">{i + 1}</span>
                <div>
                  <h3 className="font-semibold">{s.title} <span className="text-sm font-normal text-ink-3">· {s.duration}</span></h3>
                  <p className="mt-1 text-[0.95rem] text-ink-2">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="ההשקעה">
          <table className="w-full text-start">
            <thead className="sr-only">
              <tr><th scope="col">פריט</th><th scope="col">מחיר</th></tr>
            </thead>
            <tbody>
              {p.items.map((item) => (
                <tr key={item.title} className="border-b border-line">
                  <th scope="row" className="py-3 pe-4 text-start font-medium">
                    {item.title}
                    {item.text && <span className="block text-sm font-normal text-ink-3">{item.text}</span>}
                  </th>
                  <td className="whitespace-nowrap py-3 text-end align-top tabular-nums">{money(item.price)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="pt-4 text-start font-normal text-ink-2">סה״כ לפני מע״מ</th>
                <td className="pt-4 text-end tabular-nums">{money(t.subtotal)}</td>
              </tr>
              <tr>
                <th scope="row" className="py-1 text-start font-normal text-ink-2">מע״מ ({t.rate}%)</th>
                <td className="py-1 text-end tabular-nums">{money(t.vat)}</td>
              </tr>
              <tr className="text-xl font-semibold">
                <th scope="row" className="pt-3 text-start">סה״כ לתשלום</th>
                <td className="pt-3 text-end tabular-nums text-accent">{money(t.total)}</td>
              </tr>
            </tfoot>
          </table>
        </Section>

        {p.extras?.length > 0 && (
          <Section title="תוספות אפשריות">
            <p className="mb-4 text-sm text-ink-3">לא כלולות במחיר. אפשר להוסיף עכשיו או בהמשך. המחירים לפני מע״מ.</p>
            <ul>
              {p.extras.map((x) => (
                <li key={x.title} className="flex justify-between gap-4 border-b border-line py-3 last:border-0">
                  <span className="font-medium">
                    {x.title}
                    {x.text && <span className="block text-sm font-normal text-ink-3">{x.text}</span>}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">{money(x.price)}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="תנאי תשלום">
          <ul className="grid gap-3 sm:grid-cols-3">
            {t.payments.map((pay) => (
              <li key={pay.label} className="avoid-break rounded-2xl border border-line bg-bg p-5">
                <span className="text-sm text-ink-3">{pay.percent}%</span>
                <strong className="block text-xl tabular-nums">{money(pay.amount)}</strong>
                <span className="mt-1 block text-[0.95rem] text-ink-2">{pay.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-3">הסכומים כוללים מע״מ.</p>
        </Section>

        <div className="grid gap-5 sm:grid-cols-2">
          <Section title="מה כלול">
            <ul className="grid gap-2">
              {p.included.map((x) => (
                <li key={x} className="flex gap-3"><Check size={20} weight="bold" className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />{x}</li>
              ))}
            </ul>
          </Section>
          <Section title="מה לא כלול">
            <ul className="grid gap-2 text-ink-2">
              {p.excluded.map((x) => (
                <li key={x} className="flex gap-3"><X size={20} weight="bold" className="mt-0.5 shrink-0 text-ink-3" aria-hidden="true" />{x}</li>
              ))}
            </ul>
          </Section>
        </div>

        {p.maintenance && (
          <Section title="תחזוקה שוטפת (לא חובה)">
            <p className="text-ink-2">
              <strong className="text-xl text-ink tabular-nums">{money(p.maintenance.price)}</strong> לחודש, לפני מע״מ. אפשר לבטל בכל עת.
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {p.maintenance.items.map((x) => (
                <li key={x} className="flex gap-3"><Check size={20} weight="bold" className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />{x}</li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="מה עכשיו?">
          <ol className="list-decimal space-y-2 ps-5 text-ink-2">
            {p.nextSteps.map((x) => <li key={x}>{x}</li>)}
          </ol>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {['שם הלקוח', 'חתימה', 'תאריך'].map((x) => (
              <div key={x} className="border-t border-ink-3 pt-2 text-sm text-ink-3">{x}</div>
            ))}
          </div>
        </Section>

        <section className="night aurora no-print rounded-[24px] p-7 text-center sm:p-10">
          <h2 className="text-3xl font-semibold">מתאים לכם? בואו נתחיל</h2>
          <p className="mx-auto mt-3 max-w-[44ch] text-ink-2">אשרו כאן, או שלחו לי הודעה אם יש שאלה. אני עונה באותו יום.</p>
          <div className="mt-8"><Approve slug={slug} data={data} total={t.total} /></div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" onClick={() => track(slug, 'proposal', 'whatsapp')} className="btn btn-secondary">
              <WhatsappLogo size={20} /> אישור בוואטסאפ
            </a>
            <a href={mail} onClick={() => track(slug, 'proposal', 'email')} className="btn btn-secondary">
              <EnvelopeSimple size={20} /> שאלה במייל
            </a>
          </div>
        </section>
      </div>
    </>
  )
}
