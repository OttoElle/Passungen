// Grenzabmaße nach DIN EN ISO 286-1:2019-09, Abschnitt 4.3.2 (Berechnung aus den Tabellen 1 bis 5).
import { BOHRUNG_J, DELTA, GRADE, HAUPT_BIS, IT, UNTER_BIS, WELLE, WELLE_J, type Grad } from './tabellen.ts'

export type { Grad }
export { GRADE }

export type Art = 'bohrung' | 'welle'

export const NENNMASS_MAX = 3150

/** Grundabmaßkennungen in Normreihenfolge. */
export const KENNUNGEN_WELLE = ['a', 'b', 'c', 'cd', 'd', 'e', 'ef', 'f', 'fg', 'g', 'h', 'js', 'j', 'k', 'm', 'n', 'p', 'r', 's', 't', 'u', 'v', 'x', 'y', 'z', 'za', 'zb', 'zc'] as const
export const KENNUNGEN_BOHRUNG = KENNUNGEN_WELLE.map((k) => k.toUpperCase())

export interface Toleranzklasse {
  art: Art
  /** Grundabmaßkennung, z. B. "H", "g", "JS", "zc" */
  kennung: string
  grad: Grad
}

export interface Grenzabmasse {
  /** oberes Grenzabmaß (ES bzw. es) in µm */
  oben: number
  /** unteres Grenzabmaß (EI bzw. ei) in µm */
  unten: number
  /** Grundtoleranz IT in µm */
  it: number
  /** Grundabmaß (das der Nulllinie nähere Grenzabmaß) in µm */
  grundabmass: number
  /** Δ, falls angewendet */
  delta?: number
  /** Hinweise, z. B. Sonderfälle */
  hinweise: string[]
}

export type Ergebnis = { ok: true; wert: Grenzabmasse } | { ok: false; grund: string }

/** Index des Hauptbereichs (Tabelle 1) für ein Nennmaß in mm. */
export function hauptIndex(n: number): number {
  return HAUPT_BIS.findIndex((b) => n <= b)
}

/** Index des Unterbereichs (Tabellen 2 bis 5). */
export function unterIndex(n: number): number {
  return UNTER_BIS.findIndex((b) => n <= b)
}

/** Bereichsgrenzen als Text, z. B. "über 18 bis 30 mm". */
export function bereichText(n: number, unter = false): string {
  const grenzen = unter ? UNTER_BIS : HAUPT_BIS
  const i = unter ? unterIndex(n) : hauptIndex(n)
  if (i < 0) return '—'
  return i === 0 ? `bis ${grenzen[0]} mm` : `über ${grenzen[i - 1]} bis ${grenzen[i]} mm`
}

/** Grundtoleranz IT in µm oder null, wenn nicht festgelegt. */
export function grundtoleranz(grad: Grad, n: number): number | null {
  if (!(n > 0) || n > NENNMASS_MAX) return null
  return IT[grad][hauptIndex(n)] ?? null
}

function gradZahl(grad: Grad): number {
  return grad === '01' ? -1 : Number(grad)
}

/** Toleranzklasse aus Text, z. B. "H7", "js6", "ZC10", "h01". */
export function parseKlasse(text: string): Toleranzklasse | null {
  const m = /^\s*([A-Za-z]{1,2})\s*(01|0|1[0-8]|[1-9])\s*$/.exec(text)
  if (!m) return null
  const k = m[1]
  const istGross = k === k.toUpperCase()
  const istKlein = k === k.toLowerCase()
  if (!istGross && !istKlein) return null
  const art: Art = istGross ? 'bohrung' : 'welle'
  if (!(KENNUNGEN_WELLE as readonly string[]).includes(k.toLowerCase())) return null
  return { art, kennung: k, grad: m[2] as Grad }
}

export function klasseText(k: Toleranzklasse): string {
  return `${k.kennung}${k.grad}`
}

const fehler = (grund: string): Ergebnis => ({ ok: false, grund })

function rund(x: number): number {
  return Math.round(x * 1000) / 1000
}

/**
 * Grenzabmaße einer Toleranzklasse für ein Nennmaß (mm), in µm.
 * Folgt ISO 286-1, 4.3.2 mit den Regeln für Δ (4.3.2.5) und den Fußnoten der Tabellen 2 bis 5.
 */
export function grenzabmasse(n: number, klasse: Toleranzklasse): Ergebnis {
  if (!(n > 0)) return fehler('Nennmaß muss größer als 0 sein.')
  if (n > NENNMASS_MAX) return fehler(`ISO 286 gilt nur bis ${NENNMASS_MAX} mm.`)
  const { art, grad } = klasse
  const k = klasse.kennung.toLowerCase()
  const it = grundtoleranz(grad, n)
  if (it == null) return fehler(`IT${grad} ist für Nennmaße über 500 mm nicht festgelegt.`)
  const g = gradZahl(grad)
  const h = hauptIndex(n)
  const u = unterIndex(n)
  const hinweise: string[] = []

  if (g >= 14 && n <= 1) return fehler('Die Grundtoleranzgrade IT14 bis IT18 sind für Nennmaße bis 1 mm nicht anzuwenden.')
  if ((k === 'a' || k === 'b') && n <= 1) return fehler(`Das Grundabmaß ${klasse.kennung} ist für Nennmaße bis 1 mm nicht anzuwenden.`)

  // symmetrisch
  if (k === 'js') {
    return { ok: true, wert: { oben: it / 2, unten: -it / 2, it, grundabmass: it / 2, hinweise } }
  }

  // j / J: nur bis 500 mm und nur für bestimmte Grade
  if (k === 'j') {
    if (n > 500) return fehler(`${klasse.kennung} ist nur bis 500 mm festgelegt.`)
    if (art === 'welle') {
      const ei = g === 5 || g === 6 ? WELLE_J.it5_6[h] : g === 7 ? WELLE_J.it7[h] : g === 8 ? WELLE_J.it8[h] : null
      if (ei == null) return fehler(`j${grad} ist ${g === 8 ? 'nur bis 3 mm' : 'nicht'} festgelegt (j5 bis j7, j8 bis 3 mm; sonst js).`)
      return { ok: true, wert: { oben: rund(ei + it), unten: ei, it, grundabmass: ei, hinweise } }
    }
    const es = g === 6 ? BOHRUNG_J.it6[h] : g === 7 ? BOHRUNG_J.it7[h] : g === 8 ? BOHRUNG_J.it8[h] : null
    if (es == null) return fehler(`J${grad} ist nicht festgelegt (J6 bis J8; sonst JS).`)
    return { ok: true, wert: { oben: es, unten: rund(es - it), it, grundabmass: es, hinweise } }
  }

  const welleWert = WELLE[k]?.[u] ?? null

  if (art === 'welle') {
    if (k === 'k') {
      const ei = g >= 4 && g <= 7 ? (welleWert ?? 0) : 0
      return { ok: true, wert: { oben: rund(ei + it), unten: ei, it, grundabmass: ei, hinweise } }
    }
    if (welleWert == null) return fehler(`Das Grundabmaß ${klasse.kennung} ist für ${bereichText(n, true)} nicht festgelegt.`)
    const istOben = KENNUNGEN_WELLE.indexOf(k as (typeof KENNUNGEN_WELLE)[number]) <= KENNUNGEN_WELLE.indexOf('h')
    if (istOben) return { ok: true, wert: { oben: welleWert, unten: rund(welleWert - it), it, grundabmass: welleWert, hinweise } }
    return { ok: true, wert: { oben: rund(welleWert + it), unten: welleWert, it, grundabmass: welleWert, hinweise } }
  }

  // Bohrungen
  if (welleWert == null && k !== 'k') return fehler(`Das Grundabmaß ${klasse.kennung} ist für ${bereichText(n, true)} nicht festgelegt.`)
  const istEI = KENNUNGEN_WELLE.indexOf(k as (typeof KENNUNGEN_WELLE)[number]) <= KENNUNGEN_WELLE.indexOf('h')
  if (istEI) {
    const ei = -(welleWert as number) + 0
    return { ok: true, wert: { oben: rund(ei + it), unten: ei, it, grundabmass: ei, hinweise } }
  }

  // K, M, N, P … ZC: ES = −ei (+ Δ)
  const deltaFuer = (): number | null => {
    if (n > 500) return 0
    if (g < 3 || g > 8) return null
    return DELTA[String(g) as keyof typeof DELTA][h]
  }
  let es: number
  let delta: number | undefined
  if (k === 'k') {
    if (n <= 3) es = 0
    else if (n > 500) es = 0
    else {
      if (g > 8) return fehler('K ist für Grundtoleranzgrade über IT8 nur bis 3 mm festgelegt.')
      const d = deltaFuer()
      if (d == null) return fehler(`K${grad} ist nicht festgelegt (Δ nur für IT3 bis IT8).`)
      es = -(WELLE.k[u] as number) + d
      delta = d
    }
  } else if (k === 'm' || k === 'n') {
    const basis = -(welleWert as number)
    if (n <= 3 || n > 500) es = basis
    else if (g <= 8) {
      const d = deltaFuer()
      if (d == null) return fehler(`${klasse.kennung}${grad} ist nicht festgelegt (Δ nur für IT3 bis IT8).`)
      es = basis + d
      delta = d
    } else es = k === 'n' ? 0 : basis
    if (k === 'n' && g > 8 && n <= 1) return fehler('N über IT8 ist für Nennmaße bis 1 mm nicht anzuwenden.')
    if (k === 'm' && g === 6 && n > 250 && n <= 315) {
      es = -9
      delta = undefined
      hinweise.push('Sonderfall nach Tabelle 2, Fußnote b: M6 über 250 bis 315 mm hat ES = −9 µm.')
    }
  } else {
    // P bis ZC
    const basis = -(welleWert as number)
    if (g <= 7 && n > 3 && n <= 500) {
      const d = deltaFuer()
      if (d == null) return fehler(`${klasse.kennung}${grad} ist nicht festgelegt (Δ nur für IT3 bis IT7).`)
      es = basis + d
      delta = d
    } else es = basis
  }
  es = rund(es)
  return { ok: true, wert: { oben: es, unten: rund(es - it), it, grundabmass: es, delta, hinweise } }
}
