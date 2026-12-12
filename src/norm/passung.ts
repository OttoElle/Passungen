// Passungen nach DIN EN ISO 286-1:2019-09, Abschnitt 5 und Anhang B.
import { grenzabmasse, parseKlasse, type Grenzabmasse, type Toleranzklasse } from './iso286.ts'
import { gradeFuer, GRADE_BOHRUNG, GRADE_WELLE, PASSUNGEN_EINHEITSBOHRUNG, PASSUNGEN_EINHEITSWELLE, rangKlasse } from './katalog.ts'

export type Passungsart = 'spiel' | 'uebergang' | 'uebermass'

export interface Passung {
  nennmass: number
  bohrung: Toleranzklasse
  welle: Toleranzklasse
  B: Grenzabmasse
  W: Grenzabmasse
  /** Höchstmaß Bohrung − Mindestmaß Welle in µm (positiv = Spiel, negativ = Übermaß) */
  pMax: number
  /** Mindestmaß Bohrung − Höchstmaß Welle in µm */
  pMin: number
  art: Passungsart
  /** Spanne der Passung (Passtoleranz) in µm */
  spanne: number
}

export type PassungsErgebnis = { ok: true; wert: Passung } | { ok: false; grund: string }

const r3 = (x: number) => Math.round(x * 1000) / 1000

export function passung(nennmass: number, bohrung: Toleranzklasse, welle: Toleranzklasse): PassungsErgebnis {
  const b = grenzabmasse(nennmass, bohrung)
  if (!b.ok) return { ok: false, grund: `Bohrung: ${b.grund}` }
  const w = grenzabmasse(nennmass, welle)
  if (!w.ok) return { ok: false, grund: `Welle: ${w.grund}` }
  const pMax = r3(b.wert.oben - w.wert.unten)
  const pMin = r3(b.wert.unten - w.wert.oben)
  const art: Passungsart = pMin >= 0 ? 'spiel' : pMax <= 0 ? 'uebermass' : 'uebergang'
  return { ok: true, wert: { nennmass, bohrung, welle, B: b.wert, W: w.wert, pMax, pMin, art, spanne: r3(pMax - pMin) } }
}

export function passungAusText(nennmass: number, text: string): PassungsErgebnis {
  const [b, w] = text.split('/')
  const kb = parseKlasse(b ?? '')
  const kw = parseKlasse(w ?? '')
  if (!kb || kb.art !== 'bohrung' || !kw || kw.art !== 'welle') return { ok: false, grund: 'Ungültige Passung.' }
  return passung(nennmass, kb, kw)
}

export const ART_TEXT: Record<Passungsart, string> = {
  spiel: 'Spielpassung',
  uebergang: 'Übergangspassung',
  uebermass: 'Übermaßpassung',
}

export type System = 'bohrung' | 'welle' | 'frei'

export interface Vorschlag {
  passung: Passung
  text: string
  /** in Bild 12/13 fett (erste Wahl) */
  bevorzugt: boolean
  /** in Bild 12/13 enthalten */
  bewaehrt: boolean
  /** beide Toleranzklassen innerhalb der Umrahmung in Bild 10/11 */
  ersteWahl: boolean
  /** Anteil der verfügbaren Spanne, den die Passung nutzt (0 … 1) */
  ausnutzung: number
}

const bewaehrtMap = new Map<string, boolean>()
for (const p of [...PASSUNGEN_EINHEITSBOHRUNG, ...PASSUNGEN_EINHEITSWELLE]) bewaehrtMap.set(`${p.bohrung}/${p.welle}`, p.bevorzugt)

export function istBewaehrt(text: string): { bewaehrt: boolean; bevorzugt: boolean } {
  return { bewaehrt: bewaehrtMap.has(text), bevorzugt: bewaehrtMap.get(text) === true }
}

/**
 * Sucht Passungen, deren Spiele/Übermaße vollständig im geforderten Bereich liegen
 * (Anhang B.4: Spanne der Passung ≥ IT Bohrung + IT Welle).
 * minP/maxP in µm, positiv = Spiel, negativ = Übermaß.
 */
export function vorschlaege(nennmass: number, minP: number, maxP: number, system: System, grobsteGrad = 13): Vorschlag[] {
  if (!(maxP > minP)) return []
  const bohrungen: Toleranzklasse[] = []
  const wellen: Toleranzklasse[] = []
  const nurGrad = (g: string) => Number(g) >= 3 && Number(g) <= grobsteGrad && g !== '01'
  for (const [k, grade] of Object.entries(GRADE_BOHRUNG)) {
    if (system === 'bohrung' && k !== 'H') continue
    for (const g of grade.filter(nurGrad)) bohrungen.push({ art: 'bohrung', kennung: k, grad: g })
  }
  for (const [k, grade] of Object.entries(GRADE_WELLE)) {
    if (system === 'welle' && k !== 'h') continue
    for (const g of grade.filter(nurGrad)) wellen.push({ art: 'welle', kennung: k, grad: g })
  }
  const spanne = maxP - minP
  const res: Vorschlag[] = []
  for (const b of bohrungen) {
    for (const w of wellen) {
      // Gradunterschied begrenzen: Bohrung gleich oder bis zwei Grade gröber als die Welle
      const d = Number(b.grad) - Number(w.grad)
      if (d < 0 || d > 2) continue
      const p = passung(nennmass, b, w)
      if (!p.ok) continue
      if (p.wert.pMin < minP - 1e-9 || p.wert.pMax > maxP + 1e-9) continue
      const text = `${b.kennung}${b.grad}/${w.kennung}${w.grad}`
      const { bewaehrt, bevorzugt } = istBewaehrt(text)
      res.push({
        passung: p.wert,
        text,
        bewaehrt,
        bevorzugt,
        ersteWahl: rangKlasse(`${b.kennung}${b.grad}`) === 'erste' && rangKlasse(`${w.kennung}${w.grad}`) === 'erste',
        ausnutzung: p.wert.spanne / spanne,
      })
    }
  }
  const punkte = (v: Vorschlag) =>
    (v.bevorzugt ? 4 : v.bewaehrt ? 2 : 0) + (v.ersteWahl ? 1.5 : 0) + 3 * v.ausnutzung - (Number(v.passung.bohrung.grad) - Number(v.passung.welle.grad) === 1 ? 0 : 0.3)
  res.sort((a, b) => punkte(b) - punkte(a))
  return res
}

export { gradeFuer }
