/* eslint-disable react-refresh/only-export-components -- entry, not hot-reloaded */
import React from 'react'
import ReactDOM from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import { LangContext } from '../App'
import { translations } from '../translations'
import { legalContact } from '../legal'
import AccessibilityMenu from '../components/AccessibilityMenu'
import Questionnaire from './Questionnaire'
import Proposal from './Proposal'
import Admin from './Admin'
import template from './template.json'
import { trackPage } from './track'

async function load(slug) {
  if (!slug) return null
  if (import.meta.env.DEV && slug === '_template') return template
  try {
    const res = await fetch(`/api/clients?id=${encodeURIComponent(slug)}`)
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}

function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4 text-center">
      <div>
        <h1 className="text-4xl font-semibold">404</h1>
        <p className="mt-2 text-ink-2">הדף לא נמצא.</p>
      </div>
    </div>
  )
}

export default async function mount(root, kind, slug) {
  const data = kind === 'admin' ? null : await load(slug)
  const saved = kind === 'questionnaire' && data && slug !== '_template'
    ? await fetch(`/api/answers?id=${encodeURIComponent(slug)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    : null
  const found = kind === 'admin' ? !slug : kind === 'proposal' ? data?.proposal : !slug || data
  document.title = `${{ proposal: 'הצעת מחיר', admin: 'ניהול לקוחות' }[kind] || 'שאלון אפיון'}${data ? ` – ${data.client}` : ''} | DevUltra`

  if (found && slug && kind !== 'admin') trackPage(slug, kind)

  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <LangContext.Provider value={{ lang: 'he', t: translations.he }}>
        <MotionConfig reducedMotion="user">
          <main className="client-page">
            {!found ? <NotFound /> : kind === 'admin' ? <Admin /> : kind === 'proposal' ? <Proposal slug={slug} data={data} /> : <Questionnaire slug={slug} data={data} saved={saved} />}
          </main>
          <footer className="mx-auto max-w-4xl px-4 pb-24 pt-2 text-center text-sm text-ink-3 sm:px-6">
            DevUltra · <a href={`tel:${legalContact.phone.replace(/[^+\d]/g, '')}`} dir="ltr">{legalContact.phone}</a> · <a href={`mailto:${legalContact.email}`} dir="ltr">{legalContact.email}</a>
          </footer>
          <div className="no-print"><AccessibilityMenu onStillChange={() => {}} /></div>
        </MotionConfig>
      </LangContext.Provider>
    </React.StrictMode>
  )
}
