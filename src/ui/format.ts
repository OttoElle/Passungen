const MINUS = '−'

function zahl(x: number, min: number, max: number): string {
  return x.toLocaleString('de-DE', { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: false })
}

/** Abmaß in µm mit Vorzeichen, z. B. "+21", "−7,5", "0". */
export function um(x: number): string {
  if (Math.abs(x) < 1e-9) return '0'
  return (x > 0 ? '+' : MINUS) + zahl(Math.abs(x), 0, 3)
}

/** Betrag in µm ohne Vorzeichen. */
export function umBetrag(x: number): string {
  return zahl(Math.abs(x), 0, 3)
}

/** Abmaß in mm mit Vorzeichen, z. B. "+0,021", "0". */
export function abmassMm(x: number): string {
  if (Math.abs(x) < 1e-9) return '0'
  return (x > 0 ? '+' : MINUS) + zahl(Math.abs(x) / 1000, 3, 4)
}

/** Grenzmaß in mm, z. B. "25,021". */
export function mass(nenn: number, abmassUm: number): string {
  return zahl(nenn + abmassUm / 1000, 3, 4)
}

export function nenn(n: number): string {
  return zahl(n, 0, 3)
}

/** Deutsches Zahlenformat einlesen ("12,5" oder "12.5"). */
export function leseZahl(text: string): number {
  const t = text.trim().replace(MINUS, '-').replace(',', '.')
  if (t === '' || t === '-') return NaN
  return Number(t)
}
