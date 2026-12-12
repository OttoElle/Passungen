import { KENNUNGEN_BOHRUNG, KENNUNGEN_WELLE, type Art, type Grad, type Toleranzklasse } from '../norm/iso286.ts'
import { gradeFuer } from '../norm/katalog.ts'

interface Props {
  art: Art
  wert: Toleranzklasse
  onChange: (k: Toleranzklasse) => void
  /** feste Grundabmaßkennung (Einheitsbohrung H, Einheitswelle h) */
  festeKennung?: string
  label: string
}

export function KlassenWahl({ art, wert, onChange, festeKennung, label }: Props) {
  const kennungen = festeKennung ? [festeKennung] : art === 'bohrung' ? KENNUNGEN_BOHRUNG : [...KENNUNGEN_WELLE]
  const grade = gradeFuer(art, wert.kennung)
  const setzeKennung = (k: string) => {
    const g = gradeFuer(art, k)
    const grad: Grad = g.includes(wert.grad) ? wert.grad : (g.find((x) => x === '7') ?? g[Math.floor(g.length / 2)])
    onChange({ art, kennung: k, grad })
  }
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="field-input">
        <select
          className="kennung"
          aria-label={`${label}: Grundabmaß`}
          value={wert.kennung}
          disabled={!!festeKennung}
          onChange={(e) => setzeKennung(e.target.value)}
        >
          {kennungen.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        <select className="grad" aria-label={`${label}: Toleranzgrad`} value={wert.grad} onChange={(e) => onChange({ ...wert, grad: e.target.value as Grad })}>
          {grade.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
