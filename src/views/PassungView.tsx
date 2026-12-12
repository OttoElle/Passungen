import { useState } from 'react'
import { bereichText, klasseText, NENNMASS_MAX, parseKlasse, type Toleranzklasse } from '../norm/iso286.ts'
import { ANWENDUNG, PASSUNGEN_EINHEITSBOHRUNG, PASSUNGEN_EINHEITSWELLE, rangKlasse } from '../norm/katalog.ts'
import { ART_TEXT, istBewaehrt, passung, type Passung, type System } from '../norm/passung.ts'
import { ersetze } from '../route.ts'
import { FeldBild, type Feld } from '../ui/FeldBild.tsx'
import { abmassMm, leseZahl, mass, nenn, um, umBetrag } from '../ui/format.ts'
import { KlassenWahl } from '../ui/KlassenWahl.tsx'

const SYSTEME: { key: System; text: string }[] = [
  { key: 'bohrung', text: 'Einheitsbohrung' },
  { key: 'welle', text: 'Einheitswelle' },
  { key: 'frei', text: 'Frei' },
]

export function PassungView({ params }: { params: URLSearchParams }) {
  const n = leseZahl(params.get('n') ?? '25')
  const system = (['bohrung', 'welle', 'frei'].includes(params.get('s') ?? '') ? params.get('s') : 'bohrung') as System
  const bohrung = parseKlasse(params.get('b') ?? '') ?? parseKlasse('H7')!
  const welle = parseKlasse(params.get('w') ?? '') ?? parseKlasse('g6')!
  const nText = params.get('n') ?? '25'

  const setze = (p: Partial<{ n: string; s: System; b: Toleranzklasse; w: Toleranzklasse }>) => {
    const s = p.s ?? system
    let b = p.b ?? bohrung
    let w = p.w ?? welle
    if (s === 'bohrung' && b.kennung !== 'H') b = { ...b, kennung: 'H' }
    if (s === 'welle' && w.kennung !== 'h') w = { ...w, kennung: 'h' }
    ersetze('passung', { n: p.n ?? nText, s, b: klasseText(b), w: klasseText(w) })
  }

  const nGueltig = n > 0 && n <= NENNMASS_MAX
  const erg = nGueltig ? passung(n, bohrung, welle) : null
  const text = `${klasseText(bohrung)}/${klasseText(welle)}`

  return (
    <>
      <div className="page-head">
        <h1>Passung</h1>
        <span className="muted">Toleranzfelder, Spiel und Übermaß nach ISO 286-1</span>
      </div>

      <div className="card">
        <div className="eingaben">
          <div className="field">
            <label htmlFor="nenn">Nennmaß</label>
            <div className="field-input">
              <input
                id="nenn"
                className={`zahl${nGueltig ? '' : ' invalid'}`}
                inputMode="decimal"
                value={nText}
                onChange={(e) => setze({ n: e.target.value })}
              />
              <span className="unit">mm</span>
            </div>
          </div>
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
          <KlassenWahl art="bohrung" label="Bohrung" wert={bohrung} festeKennung={system === 'bohrung' ? 'H' : undefined} onChange={(b) => setze({ b })} />
          <KlassenWahl art="welle" label="Welle" wert={welle} festeKennung={system === 'welle' ? 'h' : undefined} onChange={(w) => setze({ w })} />
        </div>
        <p className="hint">
          {nGueltig ? `Nennmaßbereich ${bereichText(n)} (Grundtoleranzen), ${bereichText(n, true)} (Grundabmaße).` : `Nennmaß zwischen 0 und ${NENNMASS_MAX} mm eingeben.`}
        </p>
      </div>

      {erg && !erg.ok && (
        <div className="card">
          <p className="error">{erg.grund}</p>
        </div>
      )}
      {erg && erg.ok && <Ergebnis p={erg.wert} text={text} />}
      {nGueltig && <Uebersicht n={n} system={system} bohrung={bohrung} welle={welle} onWahl={(b, w) => setze({ b, w })} />}
    </>
  )
}

function Ergebnis({ p, text }: { p: Passung; text: string }) {
  const [huelle, setHuelle] = useState(true)
  const { bewaehrt, bevorzugt } = istBewaehrt(text)
  const anwendung = ANWENDUNG[text]
  const felder: Feld[] = [
    { id: 'b', name: klasseText(p.bohrung), art: 'bohrung', oben: p.B.oben, unten: p.B.unten },
    { id: 'w', name: klasseText(p.welle), art: 'welle', oben: p.W.oben, unten: p.W.unten },
  ]
  const mitte = (p.pMax + p.pMin) / 2
  const hinweise = [...p.B.hinweise, ...p.W.hinweise]
  const e = huelle ? ' Ⓔ' : ''
  const angaben = [
    `Ø${nenn(p.nennmass)} ${text}${e}`,
    `Ø${nenn(p.nennmass)} ${klasseText(p.bohrung)} (${abmassMm(p.B.oben)}/${abmassMm(p.B.unten)})${e}`,
    `Ø${nenn(p.nennmass)} ${klasseText(p.welle)} (${abmassMm(p.W.oben)}/${abmassMm(p.W.unten)})${e}`,
  ]
  return (
    <div className="zwei-spalten">
      <div className="card">
        <h2>
          Toleranzfelder <span className="card-sub">Ø{nenn(p.nennmass)} {text}</span>
          <span className={`badge ${p.art}`}>{ART_TEXT[p.art].toUpperCase()}</span>
          {bevorzugt ? <span className="badge info">Bevorzugte Passung</span> : bewaehrt ? <span className="badge leise">Bewährte Passung</span> : null}
        </h2>
        <FeldBild
          nennmass={p.nennmass}
          felder={felder}
          bemassungen={[
            { links: 0, rechts: 1, von: p.B.oben, bis: p.W.unten, text: p.pMax >= 0 ? 'Höchstspiel' : 'Mindestübermaß', klasse: p.pMax >= 0 ? 'spiel' : 'uebermass', lage: 0.22 },
            { links: 0, rechts: 1, von: p.B.unten, bis: p.W.oben, text: p.pMin >= 0 ? 'Mindestspiel' : 'Höchstübermaß', klasse: p.pMin >= 0 ? 'spiel' : 'uebermass', lage: 0.78 },
          ]}
        />
        <div className="legend">
          <span>
            <i className="bohrung" />
            Bohrung (Innenmaß)
          </span>
          <span>
            <i className="welle" />
            Welle (Außenmaß)
          </span>
          <span>Maßstab in µm, bezogen auf die Nulllinie</span>
        </div>
      </div>

      <div>
        <div className="card">
          <h2>Passung</h2>
          <div className="result-cards">
            <Karte label={p.pMax >= 0 ? 'Höchstspiel' : 'Mindestübermaß'} wert={p.pMax} />
            <Karte label={p.pMin >= 0 ? 'Mindestspiel' : 'Höchstübermaß'} wert={p.pMin} />
            <div className="result-card">
              <div className="result-label">Passtoleranz (Spanne)</div>
              <div className="result-value">
                {umBetrag(p.spanne)}
                <small>µm</small>
              </div>
              <div className="result-ref">IT {umBetrag(p.B.it)} + {umBetrag(p.W.it)}</div>
            </div>
            <Karte label={mitte >= 0 ? 'Mittleres Spiel' : 'Mittleres Übermaß'} wert={mitte} />
          </div>
          {anwendung && (
            <ul className="notes">
              <li className="info">
                <strong>Typische Anwendung:</strong> {anwendung}
              </li>
            </ul>
          )}
          {hinweise.length > 0 && (
            <ul className="notes">
              {hinweise.map((h) => (
                <li key={h} className="warn">
                  {h}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2>Zeichnungsangabe</h2>
          {angaben.map((a) => (
            <div className="angabe" key={a} style={{ marginBottom: '0.4rem' }}>
              <code style={{ flex: 1 }}>{a}</code>
              <button className="chip" onClick={() => navigator.clipboard?.writeText(a)}>
                Kopieren
              </button>
            </div>
          ))}
          <label className="hint" style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <input type="checkbox" checked={huelle} onChange={(e) => setHuelle(e.target.checked)} />
            Hüllbedingung Ⓔ anfügen (ISO 14405-1; ohne sie gilt nur das Zweipunktmaß, siehe ISO 286-1, Anhang A)
          </label>
        </div>
      </div>

      <div className="card" style={{ gridColumn: '1 / -1' }}>
        <h2>Maße</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Teil</th>
                <th>Toleranzklasse</th>
                <th className="num">IT</th>
                <th className="num">Grundabmaß</th>
                <th className="num">oberes Abmaß</th>
                <th className="num">unteres Abmaß</th>
                <th className="num">Höchstmaß</th>
                <th className="num">Mindestmaß</th>
                <th className="num">Toleranzmitte</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['Bohrung', p.bohrung, p.B, 'ES', 'EI'],
                  ['Welle', p.welle, p.W, 'es', 'ei'],
                ] as const
              ).map(([name, k, g, o, u]) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td className="mono">
                    {klasseText(k)} <RangBadge text={klasseText(k)} />
                  </td>
                  <td className="num">{umBetrag(g.it)} µm</td>
                  <td className="num">
                    {um(g.grundabmass)} µm{g.delta ? <span className="muted"> (Δ = {umBetrag(g.delta)})</span> : null}
                  </td>
                  <td className="num">
                    {o} = {um(g.oben)} µm
                  </td>
                  <td className="num">
                    {u} = {um(g.unten)} µm
                  </td>
                  <td className="num">{mass(p.nennmass, g.oben)}</td>
                  <td className="num">{mass(p.nennmass, g.unten)}</td>
                  <td className="num">{mass(p.nennmass, (g.oben + g.unten) / 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">Maße in mm. Die Toleranzmitte eignet sich als Modellmaß im CAD, damit Fertigung und Simulation mittig im Toleranzfeld liegen.</p>
      </div>
    </div>
  )
}

function Karte({ label, wert }: { label: string; wert: number }) {
  return (
    <div className={`result-card ${wert >= 0 ? 'spiel' : 'uebermass'}`}>
      <div className="result-label">{label}</div>
      <div className="result-value">
        {umBetrag(wert)}
        <small>µm</small>
      </div>
      <div className="result-ref">{wert >= 0 ? 'Spiel' : 'Übermaß'}</div>
    </div>
  )
}

export function RangBadge({ text }: { text: string }) {
  const r = rangKlasse(text)
  if (r === 'erste') return <span className="badge info">erste Wahl</span>
  if (r === 'weitere') return <span className="badge leise">allgemein</span>
  return null
}

function Uebersicht({
  n,
  system,
  bohrung,
  welle,
  onWahl,
}: {
  n: number
  system: System
  bohrung: Toleranzklasse
  welle: Toleranzklasse
  onWahl: (b: Toleranzklasse, w: Toleranzklasse) => void
}) {
  const eb = system !== 'welle'
  const liste = eb ? PASSUNGEN_EINHEITSBOHRUNG : PASSUNGEN_EINHEITSWELLE
  const basen = [...new Set(liste.map((p) => (eb ? p.bohrung : p.welle)))]
  const aktBasis = eb ? klasseText(bohrung) : klasseText(welle)
  const basis = basen.includes(aktBasis) ? aktBasis : eb ? 'H7' : 'h6'
  const reihe = liste.filter((p) => (eb ? p.bohrung : p.welle) === basis)
  const passungen = reihe
    .map((r) => ({ r, p: passung(n, parseKlasse(r.bohrung)!, parseKlasse(r.welle)!) }))
    .filter((x): x is { r: (typeof reihe)[number]; p: { ok: true; wert: Passung } } => x.p.ok)
  if (passungen.length === 0) return null
  const b0 = passungen[0].p.wert
  const basisFeld: Feld = eb
    ? { id: '_', name: basis, art: 'bohrung', oben: b0.B.oben, unten: b0.B.unten }
    : { id: '_', name: basis, art: 'welle', oben: b0.W.oben, unten: b0.W.unten }
  const kurz = { spiel: 'Spiel', uebergang: 'Übergang', uebermass: 'Übermaß' } as const
  const felder: Feld[] = [
    basisFeld,
    ...passungen.map(({ r, p }) => {
      const partner = eb ? p.wert.welle : p.wert.bohrung
      const g = eb ? p.wert.W : p.wert.B
      const aktiv = r.bohrung === klasseText(bohrung) && r.welle === klasseText(welle)
      return {
        id: `${r.bohrung}/${r.welle}`,
        name: klasseText(partner),
        art: partner.art,
        oben: g.oben,
        unten: g.unten,
        blass: !aktiv,
        unterschrift: { text: kurz[p.wert.art], klasse: `mass-text ${p.wert.art === 'uebergang' ? '' : p.wert.art}` },
      }
    }),
  ]
  return (
    <div className="card">
      <h2>
        Bewährte Passungen im Überblick <span className="card-sub">{eb ? 'Einheitsbohrung, Bild 12' : 'Einheitswelle, Bild 13'} · Ø{nenn(n)}</span>
      </h2>
      <div className="chip-gruppe" style={{ marginBottom: '0.75rem' }}>
        <span className="basis">{eb ? 'Bohrung' : 'Welle'}</span>
        <div className="chips">
          {basen.map((b) => (
            <button
              key={b}
              className={`chip${b === basis ? ' aktiv' : ''}`}
              onClick={() => {
                const r = liste.find((p) => (eb ? p.bohrung : p.welle) === b && p.bevorzugt) ?? liste.find((p) => (eb ? p.bohrung : p.welle) === b)!
                onWahl(parseKlasse(r.bohrung)!, parseKlasse(r.welle)!)
              }}
            >
              {b}
            </button>
          ))}
        </div>
        <span className="basis">{eb ? 'Welle' : 'Bohrung'}</span>
        <div className="chips">
          {reihe.map((r) => {
            const aktiv = r.bohrung === klasseText(bohrung) && r.welle === klasseText(welle)
            return (
              <button
                key={`${r.bohrung}/${r.welle}`}
                className={`chip${aktiv ? ' aktiv' : ''}${r.bevorzugt ? ' bevorzugt' : ''}`}
                title={ANWENDUNG[`${r.bohrung}/${r.welle}`] ?? ''}
                onClick={() => onWahl(parseKlasse(r.bohrung)!, parseKlasse(r.welle)!)}
              >
                {eb ? r.welle : r.bohrung}
              </button>
            )
          })}
        </div>
      </div>
      <FeldBild
        nennmass={n}
        felder={felder}
        hoehe={330}
        breite={1100}
        feldBreiteMax={46}
        onFeld={(id) => {
          if (id === '_') return
          const [b, w] = id.split('/')
          onWahl(parseKlasse(b)!, parseKlasse(w)!)
        }}
      />
      <p className="hint">Fett umrandete Kennungen sind nach ISO 286-1, Bild {eb ? '12' : '13'}, erste Wahl. Ein Klick auf ein Feld übernimmt die Passung.</p>
    </div>
  )
}
