import type { Art } from '../norm/iso286.ts'
import { nenn, um, umBetrag } from './format.ts'

export interface Feld {
  id: string
  name: string
  art: Art
  oben: number
  unten: number
  blass?: boolean
  aktiv?: boolean
  gestrichelt?: boolean
  unterschrift?: { text: string; klasse?: string }
}

export interface Bemassung {
  /** zwischen Feld links und Feld rechts (Index) */
  links: number
  rechts: number
  /** y-Werte in µm: von = Grenzabmaß des linken Feldes, bis = des rechten */
  von: number
  bis: number
  text: string
  klasse: 'spiel' | 'uebermass'
  /** relative Lage zwischen den Feldern (0 … 1) */
  lage: number
}

interface Props {
  felder: Feld[]
  nennmass: number
  bemassungen?: Bemassung[]
  hoehe?: number
  breite?: number
  feldBreiteMax?: number
  onFeld?: (id: string) => void
  titel?: string
  /** gemeinsamer Wertebereich in µm, z. B. für Bohrung und Welle im gleichen Maßstab */
  bereich?: [number, number]
}

function schritt(spanne: number): number {
  const roh = spanne / 6
  const p = Math.pow(10, Math.floor(Math.log10(roh)))
  for (const f of [1, 2, 2.5, 5, 10]) if (f * p >= roh) return f * p
  return 10 * p
}

/** Toleranzfelder relativ zur Nulllinie, maßstäblich in µm. */
export function FeldBild({ felder, nennmass, bemassungen = [], hoehe = 360, breite = 720, feldBreiteMax = 120, onFeld, titel, bereich }: Props) {
  const L = 62
  const R = 24
  const T = 22
  const B = felder.some((f) => f.unterschrift) ? 44 : 26
  const werte = [0, ...felder.flatMap((f) => [f.oben, f.unten]), ...(bereich ?? [])]
  let lo = Math.min(...werte)
  let hi = Math.max(...werte)
  if (hi - lo < 1e-9) hi = lo + 1
  const pad = (hi - lo) * 0.14
  lo -= pad
  hi += pad
  const y = (v: number) => T + ((hi - v) / (hi - lo)) * (hoehe - T - B)
  const st = schritt(hi - lo)
  const ticks: number[] = []
  for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) ticks.push(Math.round(v * 1000) / 1000)

  const n = felder.length
  const spalte = (breite - L - R) / n
  const fb = Math.min(spalte * (n <= 2 ? 0.34 : 0.62), feldBreiteMax)
  const xMitte = (i: number) => L + spalte * (i + 0.5)
  const kompakt = n > 6

  return (
    <svg className="feldbild" viewBox={`0 0 ${breite} ${hoehe}`} role="img" aria-label={titel ?? 'Toleranzfelder'}>
      {ticks.map((t) => (
        <g key={t}>
          <line className="gitter" x1={L} x2={breite - R} y1={y(t)} y2={y(t)} />
          <text x={L - 8} y={y(t) + 4} textAnchor="end">
            {t === 0 ? '0' : um(t)}
          </text>
        </g>
      ))}
      <text x={12} y={T - 6}>µm</text>
      <line className="achse" x1={L} x2={L} y1={T - 4} y2={hoehe - B + 4} />
      <line className="null" x1={L} x2={breite - R} y1={y(0)} y2={y(0)} />
      <text className="null-text" x={breite - R} y={y(0) - 6} textAnchor="end">
        Nulllinie · Nennmaß {nenn(nennmass)} mm
      </text>

      {felder.map((f, i) => {
        const x0 = xMitte(i) - fb / 2
        const yo = y(f.oben)
        const yu = y(f.unten)
        const h = Math.max(yu - yo, 1.5)
        const innen = h > 22 && !kompakt
        const g = (
          <g key={f.id} className={onFeld ? 'klick' : undefined} onClick={onFeld ? () => onFeld(f.id) : undefined}>
            <title>{onFeld ? `${f.name} auswählen` : `${f.name}: ${um(f.oben)} / ${um(f.unten)} µm`}</title>
            <rect className={`feld ${f.art}${f.blass ? ' blass' : ''}${f.aktiv ? ' aktiv' : ''}${f.gestrichelt ? ' gestrichelt' : ''}`} x={x0} y={yo} width={fb} height={h} />
            {!(n > 24 && f.blass) && <text
              className={`feld-name ${f.art}${f.aktiv ? ' aktiv' : ''}`}
              style={n > 20 ? { fontSize: 11 } : undefined}
              x={xMitte(i)}
              y={innen ? (yo + yu) / 2 + 4.5 : f.oben >= 0 || f.unten > 0 ? yo - 6 : yu + 15}
              textAnchor="middle"
            >
              {f.name}
            </text>}
            {!kompakt && (
              <>
                <text className="wert" x={n === 2 && i === 0 ? x0 - 5 : x0 + fb + 5} y={yo + 4} textAnchor={n === 2 && i === 0 ? 'end' : 'start'}>
                  {um(f.oben)}
                </text>
                <text className="wert" x={n === 2 && i === 0 ? x0 - 5 : x0 + fb + 5} y={yu + 4} textAnchor={n === 2 && i === 0 ? 'end' : 'start'}>
                  {um(f.unten)}
                </text>
              </>
            )}
            {f.unterschrift && (
              <text x={xMitte(i)} y={hoehe - 14} textAnchor="middle" className={f.unterschrift.klasse}>
                {f.unterschrift.text}
              </text>
            )}
          </g>
        )
        return g
      })}

      {bemassungen.map((b, j) => {
        const xa = xMitte(b.links) + fb / 2
        const xb = xMitte(b.rechts) - fb / 2
        const x = xa + (xb - xa) * b.lage
        const y1 = y(b.von)
        const y2 = y(b.bis)
        const lang = Math.abs(y2 - y1) > 10
        const dir = y2 > y1 ? 1 : -1
        return (
          <g key={j}>
            <line className="gitter" x1={xa} x2={x + 4} y1={y1} y2={y1} strokeDasharray="3 3" />
            <line className="gitter" x1={x - 4} x2={xb} y1={y2} y2={y2} strokeDasharray="3 3" />
            <line className="mass" x1={x} x2={x} y1={y1} y2={y2} />
            {lang && (
              <>
                <path className="mass-pfeil" d={`M${x},${y1} l-3.5,${7 * dir} h7 z`} />
                <path className="mass-pfeil" d={`M${x},${y2} l-3.5,${-7 * dir} h7 z`} />
              </>
            )}
            <text
              className={`mass-text ${b.klasse}`}
              x={b.lage < 0.5 ? x + 7 : x - 7}
              y={(y1 + y2) / 2 + 4}
              textAnchor={b.lage < 0.5 ? 'start' : 'end'}
            >
              {b.text} {umBetrag(b.bis - b.von)} µm
            </text>
          </g>
        )
      })}
    </svg>
  )
}
