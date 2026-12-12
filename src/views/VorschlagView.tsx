import { useMemo, useState } from 'react'
import { klasseText, NENNMASS_MAX } from '../norm/iso286.ts'
import { ANWENDUNG } from '../norm/katalog.ts'
import { ART_TEXT, vorschlaege, type System } from '../norm/passung.ts'
import { ersetze, link } from '../route.ts'
import { leseZahl, nenn, um, umBetrag } from '../ui/format.ts'

const SYSTEME: { key: System; text: string }[] = [
  { key: 'bohrung', text: 'Einheitsbohrung' },
  { key: 'welle', text: 'Einheitswelle' },
  { key: 'frei', text: 'Frei' },
]

export function VorschlagView({ params }: { params: URLSearchParams }) {
  const t = {
    n: params.get('n') ?? '40',
    min: params.get('min') ?? '24',
    max: params.get('max') ?? '92',
  }
  const system = (['bohrung', 'welle', 'frei'].includes(params.get('s') ?? '') ? params.get('s') : 'bohrung') as System
  const grob = Number(params.get('g') ?? '11')
  const n = leseZahl(t.n)
  const minP = leseZahl(t.min)
  const maxP = leseZahl(t.max)
  const nOk = n > 0 && n <= NENNMASS_MAX
  const bereichOk = Number.isFinite(minP) && Number.isFinite(maxP) && maxP > minP
  const [alle, setAlle] = useState(false)

  const setze = (p: Partial<typeof t> & { s?: System; g?: number }) => {
    const neu = { ...t, ...p }
    ersetze('vorschlag', { n: neu.n, min: neu.min, max: neu.max, s: p.s ?? system, g: p.g ?? grob })
  }

  const liste = useMemo(() => (nOk && bereichOk ? vorschlaege(n, minP, maxP, system, grob) : []), [n, minP, maxP, system, grob, nOk, bereichOk])
  const gezeigt = alle ? liste : liste.slice(0, 15)

  // Skala für die Balken
  const lo = Math.min(0, minP, ...gezeigt.map((v) => v.passung.pMin))
  const hi = Math.max(0, maxP, ...gezeigt.map((v) => v.passung.pMax))
  const pad = (hi - lo) * 0.06 || 1
  const bx = (v: number) => 4 + ((v - lo + pad) / (hi - lo + 2 * pad)) * 172

  return (
    <>
      <div className="page-head">
        <h1>Passung finden</h1>
        <span className="muted">aus dem zulässigen Spiel oder Übermaß, nach ISO 286-1, Anhang B.4</span>
      </div>
      <div className="card">
        <div className="eingaben">
          <Zahl id="vn" label="Nennmaß" einheit="mm" wert={t.n} ok={nOk} onChange={(v) => setze({ n: v })} />
          <Zahl id="vmin" label="Kleinstes zulässiges Spiel" einheit="µm" wert={t.min} ok={bereichOk} onChange={(v) => setze({ min: v })} />
          <Zahl id="vmax" label="Größtes zulässiges Spiel" einheit="µm" wert={t.max} ok={bereichOk} onChange={(v) => setze({ max: v })} />
          <div className="field">
            <span className="label">Passungssystem</span>
            <div className="segment">
              {SYSTEME.map((s) => (
                <button key={s.key} className={system === s.key ? 'aktiv' : ''} onClick={() => setze({ s: s.key })}>
                  {s.text}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="vg">Gröbster Grad</label>
            <select id="vg" className="breit" value={grob} onChange={(e) => setze({ g: Number(e.target.value) })}>
              {[6, 7, 8, 9, 10, 11, 12, 13].map((g) => (
                <option key={g} value={g}>
                  IT{g}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="hint">
          Negative Werte bedeuten Übermaß, z. B. −20 bis −60 µm für eine Übermaßpassung. Gesucht werden Passungen, deren Spiele und Übermaße vollständig im
          Bereich liegen. Sortiert wird nach bevorzugten Passungen (Bild 12/13), Toleranzklassen erster Wahl (Bild 10/11) und danach, wie viel der
          zulässigen Spanne die Toleranzen nutzen: größere Toleranzen sind günstiger zu fertigen.
        </p>
      </div>

      {nOk && bereichOk && (
        <div className="card">
          <h2>
            Vorschläge <span className="card-sub">Ø{nenn(n)} · {um(minP)} … {um(maxP)} µm · {liste.length} Treffer</span>
          </h2>
          {liste.length === 0 ? (
            <p className="muted">
              Keine Passung liegt vollständig im Bereich. Bereich vergrößern, feinere Grade zulassen oder das Passungssystem auf „Frei“ stellen.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Passung</th>
                    <th>Art</th>
                    <th className="num">kleinstes</th>
                    <th className="num">größtes</th>
                    <th className="num">Spanne</th>
                    <th className="num">genutzt</th>
                    <th>Lage im Bereich</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {gezeigt.map((v) => (
                    <tr
                      key={v.text}
                      className="klickbar"
                      title={ANWENDUNG[v.text] ?? ''}
                      onClick={() => (window.location.hash = link('passung', { n: t.n, s: system, b: klasseText(v.passung.bohrung), w: klasseText(v.passung.welle) }))}
                    >
                      <td className="mono">
                        <strong>{v.text}</strong>{' '}
                        {v.bevorzugt ? <span className="badge info">bevorzugt</span> : v.bewaehrt ? <span className="badge leise">bewährt</span> : v.ersteWahl ? <span className="badge leise">erste Wahl</span> : null}
                      </td>
                      <td>
                        <span className={`badge ${v.passung.art}`}>{ART_TEXT[v.passung.art]}</span>
                      </td>
                      <td className="num">{um(v.passung.pMin)}</td>
                      <td className="num">{um(v.passung.pMax)}</td>
                      <td className="num">{umBetrag(v.passung.spanne)}</td>
                      <td className="num">{Math.round(v.ausnutzung * 100)} %</td>
                      <td>
                        <svg className="balken" viewBox="0 0 180 18" aria-hidden>
                          <rect className="band" x={bx(minP)} y={2} width={bx(maxP) - bx(minP)} height={14} />
                          <line className="null" x1={bx(0)} x2={bx(0)} y1={0} y2={18} />
                          <rect className="p" x={bx(v.passung.pMin)} y={6} width={Math.max(bx(v.passung.pMax) - bx(v.passung.pMin), 1.5)} height={6} />
                        </svg>
                      </td>
                      <td>
                        <a href={link('passung', { n: t.n, s: system, b: klasseText(v.passung.bohrung), w: klasseText(v.passung.welle) })}>Öffnen</a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {liste.length > 15 && (
            <p>
              <button className="link" onClick={() => setAlle(!alle)}>
                {alle ? 'Weniger zeigen' : `Alle ${liste.length} zeigen`}
              </button>
            </p>
          )}
          <p className="hint">Grün: zulässiger Bereich, blau: Spiel/Übermaß der Passung, senkrechter Strich: Nulllinie (links Übermaß, rechts Spiel).</p>
        </div>
      )}
    </>
  )
}

function Zahl({ id, label, einheit, wert, ok, onChange }: { id: string; label: string; einheit: string; wert: string; ok: boolean; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-input">
        <input id={id} className={`zahl${ok ? '' : ' invalid'}`} inputMode="decimal" value={wert} onChange={(e) => onChange(e.target.value)} />
        <span className="unit">{einheit}</span>
      </div>
    </div>
  )
}
