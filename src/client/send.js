const ENDPOINT = import.meta.env.VITE_FORMSPREE_ENDPOINT || 'https://formspree.io/f/mykjwpbj'

// Formspree stores each submission and emails it
export async function send(subject, fields) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ _subject: subject, ...fields })
  })
  if (!res.ok) throw new Error(`send failed: ${res.status}`)
}
