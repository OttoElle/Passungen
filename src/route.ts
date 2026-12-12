import { useEffect, useState } from 'react'

export type Ansicht = 'passung' | 'vorschlag' | 'klassen'

export interface Route {
  ansicht: Ansicht
  params: URLSearchParams
}

function lese(): Route {
  const h = window.location.hash.replace(/^#\/?/, '')
  const [pfad, query] = h.split('?')
  const ansicht: Ansicht = pfad === 'vorschlag' || pfad === 'klassen' ? pfad : 'passung'
  return { ansicht, params: new URLSearchParams(query ?? '') }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(lese)
  useEffect(() => {
    const f = () => setRoute(lese())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return route
}

export function link(ansicht: Ansicht, params: Record<string, string | number>): string {
  const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()
  return `#/${ansicht}${q ? `?${q}` : ''}`
}

/** Ersetzt die Parameter der aktuellen Ansicht, ohne einen Verlaufseintrag anzulegen. */
export function ersetze(ansicht: Ansicht, params: Record<string, string | number>) {
  const ziel = link(ansicht, params)
  if (window.location.hash !== ziel) {
    history.replaceState(null, '', ziel)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  }
}
