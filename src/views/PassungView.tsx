import { useState } from 'react'
import {
  bereichText,
  GRADE,
  grenzabmasse,
  grundtoleranz,
  KENNUNGEN_WELLE,
  klasseText,
  NENNMASS_MAX,
  parseKlasse,
  type Art,
  type Grad,
  type Grenzabmasse,
  type Toleranzklasse,
} from '../norm/iso286.ts'
import { ANWENDUNG, gradeFuer, PASSUNGEN_EINHEITSBOHRUNG, PASSUNGEN_EINHEITSWELLE, rangKlasse } from '../norm/katalog.ts'
import { ART_TEXT, istBewaehrt, passung, type Passung, type System } from '../norm/passung.ts'
import { ersetze } from '../route.ts'
import { FeldBild, type Feld } from '../ui/FeldBild.tsx'
import { abmassMm, leseZahl, mass, nenn, um, umBetrag } from '../ui/format.ts'

const AUSSCHNITT_KERN = ['d', 'e', 'ef', 'f', 'fg', 'g', 'h', 'js', 'j', 'k', 'm', 'n', 'p', 'r', 's', 't', 'u']

export function PassungView({ params }: { params: URLSearchParams }) {
  const n = leseZahl(params.get('n') ?? '25')
  const bohrung = parseKlasse(params.get('b') ?? '') ?? parseKlasse('H7')!
  const welle = parseKlasse(params.get('w') ?? '') ?? parseKlasse('g6')!
  const ausschnitt = params.get('a') === 'kern' ? 'kern' : 'alle'
  const nText = params.get('n') ?? '25'

  const setze = (p: Partial<{ n: string; b: Toleranzklasse; w: Toleranzklasse; a: string }>) => {
    const b = p.b ?? bohrung
    const w = p.w ?? welle
    ersetze('passung', { n: p.n ?? nText, b: klasseText(b), w: klasseText(w), a: p.a ?? ausschnitt })
  }

  const nGueltig = n > 0 && n <= NENNMASS_MAX
  const erg = nGueltig ? passung(n, bohrung, welle) : null
  const text = `${klasseText(bohrung)}/${klasseText(welle)}`
  const system: System = bohrung.kennung === 'H' || welle.kennung !== 'h' ? 'bohrung' : 'welle'

  return (
    <>
      <div className="page-head">
        <h1>Passungsübersicht</h1>
        <span className="muted">alle Toleranzfelder für Nennmaß und Grundtoleranzgrad nach ISO 286-1</span>
      </div>

      <div className="card">
        <div className="eingaben">
          <div className="field">
            <label htmlFor="nenn">Nennmaß</label>
            <div className="field-input">
              <input id="nenn" className={`zahl${nGueltig ? '' : ' invalid'}`} inputMode="decimal" value={nText} onChange={(e) => setze({ n: e.target.value })} />
              <span className="unit">mm</span>
            </div>
          </div>
          <GradWahl id="itb" label="IT Bohrung" wert={bohrung.grad} onChange={(g) => setze({ b: { ...bohrung, grad: g } })} />
          <GradWahl id="itw" label="IT Welle" wert={welle.grad} onChange={(g) => setze({ w: { ...welle, grad: g } })} />
          <div className="field">
            <span className="label">Gleicher Grad</span>
            <div className="segment">
              {(['5', '6', '7', '8', '9', '11'] as Grad[]).map((g) => (
                <button key={g} className={bohrung.grad === g && welle.grad === g ? 'aktiv' : ''} onClick={() => setze({ b: { ...bohrung, grad: g }, w: { ...welle, grad: g } })}>
                  IT{g}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="label">Grundabmaße</span>
            <div className="segment">
              <button className={ausschnitt === 'alle' ? 'aktiv' : ''} onClick={() => setze({ a: 'alle' })}>
                Alle A … ZC
              </button>
              <button className={ausschnitt === 'kern' ? 'aktiv' : ''} onClick={() => setze({ a: 'kern' })}>
                Gebräuchlich D … U
              </button>
            </div>
          </div>
        </div>
        <p className="hint">
          {nGueltig
            ? `Nennmaßbereich ${bereichText(n)} (Grundtoleranzen), ${bereichText(n, true)} (Grundabmaße). IT${bohrung.grad} = ${grundtoleranzText(bohrung.grad, n)}, IT${welle.grad} = ${grundtoleranzText(welle.grad, n)}. Bohrung und Welle per Klick auf ein Feld oder eine Tabellenzeile wählen.`
            : `Nennmaß zwischen 0 und ${NENNMASS_MAX} mm eingeben.`}
        </p>
      </div>

      {nGueltig && (
        <>
          <AlleFelder n={n} art="bohrung" grad={bohrung.grad} aktiv={bohrung.kennung} ausschnitt={ausschnitt} bereich={gemeinsam(n, bohrung.grad, welle.grad, ausschnitt)} onWahl={(k) => setze({ b: { ...bohrung, kennung: k } })} />
          <AlleFelder n={n} art="welle" grad={welle.grad} aktiv={welle.kennung} ausschnitt={ausschnitt} bereich={gemeinsam(n, bohrung.grad, welle.grad, ausschnitt)} onWahl={(k) => setze({ w: { ...welle, kennung: k } })} />
        </>
      )}

      {erg && !erg.ok && (
        <div className="card">
          <p className="error">{erg.grund}</p>
        </div>
      )}
      {erg && erg.ok && <Ergebnis p={erg.wert} text={text} />}
      {nGueltig && (
        <div className="zwei-gleich">
          <Tabelle n={n} art="bohrung" grad={bohrung.grad} aktiv={bohrung.kennung} onWahl={(k) => setze({ b: { ...bohrung, kennung: k } })} />
          <Tabelle n={n} art="welle" grad={welle.grad} aktiv={welle.kennung} onWahl={(k) => setze({ w: { ...welle, kennung: k } })} />
        </div>
      )}
      {nGueltig && <Uebersicht n={n} system={system} bohrung={bohrung} welle={welle} onWahl={(b, w) => setze({ b, w })} />}
    </>
  )
}

function grundtoleranzText(g: Grad, n: number): string {
  const it = grundtoleranz(g, n)
  return it == null ? 'nicht festgelegt' : `${umBetrag(it)} µm`
}

function GradWahl({ id, label, wert, onChange }: { id: string; label: string; wert: Grad; onChange: (g: Grad) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="breit" value={wert} onChange={(e) => onChange(e.target.value as Grad)}>
        {GRADE.map((g) => (
          <option key={g} value={g}>
            IT{g}
          </option>
        ))}
      </select>
    </div>
  )
}

function klassenFuer(n: number, art: Art, grad: Grad, ausschnitt: string) {
  const kennungen = KENNUNGEN_WELLE.filter((k) => ausschnitt !== 'kern' || AUSSCHNITT_KERN.includes(k)).map((k) => (art === 'bohrung' ? k.toUpperCase() : k))
  const ok: { k: string; g: Grenzabmasse; teil2: boolean }[] = []
  const fehlt: string[] = []
  for (const k of kennungen) {
    const r = grenzabmasse(n, { art, kennung: k, grad })
    if (r.ok) ok.push({ k, g: r.wert, teil2: gradeFuer(art, k).includes(grad) })
    else fehlt.push(k)
  }
  return { ok, fehlt }
}

/** Wertebereich über Bohrungen und Wellen, damit beide Bilder denselben Maßstab haben. */
function gemeinsam(n: number, gb: Grad, gw: Grad, ausschnitt: string): [number, number] {
  const alle = [...klassenFuer(n, 'bohrung', gb, ausschnitt).ok, ...klassenFuer(n, 'welle', gw, ausschnitt).ok].flatMap((x) => [x.g.oben, x.g.unten])
  return [Math.min(0, ...alle), Math.max(0, ...alle)]
}

function AlleFelder({
  n,
  art,
  grad,
  aktiv,
  ausschnitt,
  bereich,
  onWahl,
}: {
  n: number
  art: Art
  grad: Grad
  aktiv: string
  ausschnitt: string
  bereich: [number, number]
  onWahl: (k: string) => void
}) {
  const { ok, fehlt } = klassenFuer(n, art, grad, ausschnitt)
  const felder: Feld[] = ok.map(({ k, g, teil2 }) => ({
    id: k,
    name: k,
    art,
    oben: g.oben,
    unten: g.unten,
    aktiv: k === aktiv,
    gestrichelt: !teil2,
  }))
  return (
    <div className="card">
      <h2>
        {art === 'bohrung' ? 'Bohrungen' : 'Wellen'} <span className="card-sub">IT{grad} · Ø{nenn(n)}</span>
      </h2>
      {felder.length > 0 ? (
        <FeldBild nennmass={n} felder={felder} breite={1200} hoehe={340} feldBreiteMax={34} onFeld={onWahl} bereich={bereich} />
      ) : (
        <p className="muted">Für IT{grad} ist hier keine Toleranzklasse festgelegt.</p>
      )}
      <p className="hint">
        Ausgewählt: <strong className="mono">{aktiv}{grad}</strong>. Bohrungen und Wellen im gleichen Maßstab. Gestrichelt: nach ISO 286-1 berechnet, in ISO 286-2 nicht tabelliert.
        {fehlt.length > 0 && ` Nicht festgelegt für IT${grad} bei diesem Nennmaß: ${fehlt.join(', ')}.`}
      </p>
    </div>
  )
}

function Tabelle({ n, art, grad, aktiv, onWahl }: { n: number; art: Art; grad: Grad; aktiv: string; onWahl: (k: string) => void }) {
  const { ok } = klassenFuer(n, art, grad, 'alle')
  const [o, u] = art === 'bohrung' ? ['ES', 'EI'] : ['es', 'ei']
  return (
    <div className="card">
      <h2>
        {art === 'bohrung' ? 'Bohrungen' : 'Wellen'} <span className="card-sub">IT{grad} · Ø{nenn(n)}</span>
      </h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Klasse</th>
              <th className="num">{o} µm</th>
              <th className="num">{u} µm</th>
              <th className="num">Höchstmaß</th>
              <th className="num">Mindestmaß</th>
              <th className="num">Mitte</th>
            </tr>
          </thead>
          <tbody>
            {ok.map(({ k, g }) => (
              <tr key={k} className={`klickbar${k === aktiv ? ' gewaehlt' : ''}`} onClick={() => onWahl(k)}>
                <td className="mono">
                  <strong>
                    {k}
                    {grad}
                  </strong>{' '}
                  <RangBadge text={`${k}${grad}`} />
                </td>
                <td className="num">{um(g.oben)}</td>
                <td className="num">{um(g.unten)}</td>
                <td className="num">{mass(n, g.oben)}</td>
                <td className="num">{mass(n, g.unten)}</td>
                <td className="num">{mass(n, (g.oben + g.unten) / 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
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
