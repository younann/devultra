// First-party page stats for client links, no cookies
export function track(slug, kind, event, extra) {
  // Links opened from the admin carry ?preview and are not counted
  if (!slug || slug === '_template' || new URLSearchParams(window.location.search).has('preview')) return
  navigator.sendBeacon(`/api/track?id=${encodeURIComponent(slug)}`, JSON.stringify({ kind, event, ...extra }))
}

// One view, then visible time each time the tab is hidden
export function trackPage(slug, kind) {
  track(slug, kind, 'view')
  let since = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) track(slug, kind, 'time', { seconds: Math.round((Date.now() - since) / 1000) })
    else since = Date.now()
  })
}
