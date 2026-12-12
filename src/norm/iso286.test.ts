import { describe, expect, it } from 'vitest'
import { grenzabmasse, parseKlasse, type Grad } from './iso286.ts'
import tabellen from './testdaten/iso286-2.json'

function ga(n: number, k: string) {
  const kl = parseKlasse(k)
  if (!kl) throw new Error(k)
  const r = grenzabmasse(n, kl)
  if (!r.ok) throw new Error(`${n} ${k}: ${r.grund}`)
  return [r.wert.oben, r.wert.unten]
}

describe('Beispiele aus ISO 286-1', () => {
  it('4.3.2.4', () => {
    expect(ga(90, 'F7')).toEqual([71, 36])
    expect(ga(90, 'f7')).toEqual([-36, -71])
    expect(ga(28, 'P9')).toEqual([-22, -74])
  })
  it('4.3.2.5 mit Δ', () => {
    expect(ga(20, 'K7')).toEqual([6, -15])
    expect(ga(40, 'U6')).toEqual([-55, -71])
  })
  it('Anhang B', () => {
    expect(ga(36, 'H8')).toEqual([39, 0])
    expect(ga(36, 'f7')).toEqual([-25, -50])
    expect(ga(36, 'n6')).toEqual([33, 17])
    expect(ga(36, 's6')).toEqual([59, 43])
  })
  it('Sonderfall M6 über 250 bis 315', () => {
    expect(ga(300, 'M6')).toEqual([-9, -41])
  })
})

// Werte, die der Textauszug der Tabellen nicht sauber lesen konnte, hier von Hand aus der Norm geprüft
describe('Stichproben ISO 286-2 (von Hand abgelesen)', () => {
  it('Tabelle 3, D und E', () => {
    expect(ga(300, 'E7')).toEqual([162, 110])
    expect(ga(450, 'D13')).toEqual([1200, 230])
    expect(ga(2800, 'E8')).toEqual([620, 290])
    expect(ga(1800, 'D11')).toEqual([1350, 430])
    expect(ga(5, 'CD8')).toEqual([64, 46])
  })
  it('Tabelle 24, k über 500 mm', () => {
    expect(ga(600, 'k11')).toEqual([440, 0])
  })
})

// In ISO 286-2, Tabelle 31, steht für za11 über 225 bis 250 mm +1 100 µm.
// Nach ISO 286-1 ergibt sich ei + IT11 = 820 + 290 = 1 110 µm; das Tool rechnet nach Teil 1.
const DRUCKFEHLER = new Set(['T31 za11 225–250'])

describe('Vergleich mit allen Tabellen aus ISO 286-2', () => {
  const eintraege = tabellen as { t: number; letter: string; grade: number; von: number; bis: number; upper: number; lower: number }[]
  it(`stimmt für ${eintraege.length} Tabellenwerte`, () => {
    const abweichungen: string[] = []
    for (const e of eintraege) {
      // Mitte des Bereichs als Prüfmaß
      const n = e.von === 0 ? Math.min(e.bis, 2) : (e.von + e.bis) / 2
      const kl = parseKlasse(`${e.letter}${e.grade}`)
      const r = kl && grenzabmasse(n, { ...kl, grad: String(e.grade) as Grad })
      if (!r || !r.ok) {
        abweichungen.push(`T${e.t} ${e.letter}${e.grade} ${e.von}–${e.bis}: ${r ? r.grund : 'ungültig'}`)
        continue
      }
      if (DRUCKFEHLER.has(`T${e.t} ${e.letter}${e.grade} ${e.von}–${e.bis}`)) continue
      if (Math.abs(r.wert.oben - e.upper) > 1e-9 || Math.abs(r.wert.unten - e.lower) > 1e-9)
        abweichungen.push(`T${e.t} ${e.letter}${e.grade} ${e.von}–${e.bis}: ${r.wert.oben}/${r.wert.unten} statt ${e.upper}/${e.lower}`)
    }
    expect(abweichungen).toEqual([])
  })
})

import { passungAusText, vorschlaege } from './passung.ts'

describe('Passungen nach Anhang B', () => {
  it('36 H8/f7 ist Spielpassung', () => {
    const p = passungAusText(36, 'H8/f7')
    expect(p.ok && [p.wert.pMax, p.wert.pMin, p.wert.art, p.wert.spanne]).toEqual([89, 25, 'spiel', 64])
  })
  it('36 H7/n6 ist Übergangspassung', () => {
    const p = passungAusText(36, 'H7/n6')
    expect(p.ok && [p.wert.pMax, p.wert.pMin, p.wert.art, p.wert.spanne]).toEqual([8, -33, 'uebergang', 41])
  })
  it('36 H7/s6 ist Übermaßpassung', () => {
    const p = passungAusText(36, 'H7/s6')
    expect(p.ok && [p.wert.pMax, p.wert.pMin, p.wert.art]).toEqual([-18, -59, 'uebermass'])
  })
  it('Vorschlag B.4: 40 mm, Spiel 24 … 92 µm, Einheitsbohrung', () => {
    const v = vorschlaege(40, 24, 92, 'bohrung')
    expect(v.length).toBeGreaterThan(0)
    for (const x of v) {
      expect(x.passung.pMin).toBeGreaterThanOrEqual(24)
      expect(x.passung.pMax).toBeLessThanOrEqual(92)
      expect(x.passung.bohrung.kennung).toBe('H')
    }
    expect(v.map((x) => x.text)).toContain('H8/f7')
  })
})
