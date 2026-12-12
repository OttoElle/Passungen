import { bereichText, grenzabmasse, NENNMASS_MAX, parseKlasse, type Art } from '../norm/iso286.ts'
import { ALLGEMEIN_BOHRUNG, ALLGEMEIN_WELLE } from '../norm/katalog.ts'
import { ersetze, link } from '../route.ts'
import { FeldBild, type Feld } from '../ui/FeldBild.tsx'
import { leseZahl, mass, nenn, um, umBetrag } from '../ui/format.ts'

/** Sortierung wie in Bild 10/11: nach Grundabmaß, dann Grad. */
function sortiere(liste: string[]): string[] {
  const ordnung = ['a', 'b', 'c', 'cd', 'd', 'e', 'ef', 'f', 'fg', 'g', 'h', 'js', 'j', 'k', 'm', 'n', 'p', 'r', 's', 't', 'u', 'v', 'x', 'y', 'z', 'za', 'zb', 'zc']
  return [...liste].sort((a, b) => {
    const ka = parseKlasse(a)!
    const kb = parseKlasse(b)!
    return ordnung.indexOf(ka.kennung.toLowerCase()) - ordnung.indexOf(kb.kennung.toLowerCase()) || Number(ka.grad) - Number(kb.grad)
  })
}

export function KlassenView({ params }: { params: URLSearchParams }) {
  const nText = params.get('n') ?? '25'
  const art: Art = params.get('a') === 'welle' ? 'welle' : 'bohrung'
  const umfang = params.get('u') === 'alle' ? 'alle' : 'erste'
  const n = leseZahl(nText)
  const ok = n > 0 && n <= NENNMASS_MAX
  const setze = (p: { n?: string; a?: Art; u?: string }) => ersetze('klassen', { n: p.n ?? nText, a: p.a ?? art, u: p.u ?? umfang })

  const quelle = art === 'bohrung' ? ALLGEMEIN_BOHRUNG : ALLGEMEIN_WELLE
  const klassen = sortiere(umfang === 'alle' ? [...quelle.erste, ...quelle.weitere] : quelle.erste)
  const zeilen = ok
    ? klassen
        .map((k) => ({ k, r: grenzabmasse(n, parseKlasse(k)!) }))
        .flatMap((x) => (x.r.ok ? [{ k: x.k, g: x.r.wert, erste: quelle.erste.includes(x.k) }] : []))
    : []
  const felder: Feld[] = zeilen.map((z) => ({ id: z.k, name: z.k, art, oben: z.g.oben, unten: z.g.unten, blass: !z.erste }))

  return (
    <>
      <div className="page-head">
        <h1>Toleranzklassen</h1>
        <span className="muted">Lage der Toleranzfelder für allgemeine Zwecke, ISO 286-1, Bild 10 und 11</span>
      </div>
      <div className="card">
        <div className="eingaben">
          <div className="field">
            <label htmlFor="kn">Nennmaß</label>
            <div className="field-input">
              <input
                id="kn"
                className={`zahl${ok ? '' : ' invalid'}`}
                inputMode="decimal"
                value={nText}
                onChange={(e) => setze({ n: e.target.value })}
              />
              <span className="unit">mm</span>
            </div>
          </div>
          <div className="field">
            <span className="label">Teil</span>
            <div className="segment">
              <button className={art === 'bohrung' ? 'aktiv' : ''} onClick={() => setze({ a: 'bohrung' })}>
                Bohrungen
              </button>
              <button className={art === 'welle' ? 'aktiv' : ''} onClick={() => setze({ a: 'welle' })}>
                Wellen
              </button>
            </div>
          </div>
          <div className="field">
            <span className="label">Umfang</span>
            <div className="segment">
              <button className={umfang === 'erste' ? 'aktiv' : ''} onClick={() => setze({ u: 'erste' })}>
                Erste Wahl
              </button>
              <button className={umfang === 'alle' ? 'aktiv' : ''} onClick={() => setze({ u: 'alle' })}>
                Alle aus Bild {art === 'bohrung' ? '10' : '11'}
              </button>
            </div>
          </div>
        </div>
        {ok && <p className="hint">Nennmaßbereich {bereichText(n, true)}.</p>}
      </div>

      {ok && zeilen.length > 0 && (
        <>
          <div className="card">
            <h2>
              Toleranzfelder <span className="card-sub">Ø{nenn(n)}</span>
            </h2>
            <FeldBild nennmass={n} felder={felder} breite={1100} hoehe={380} feldBreiteMax={40} />
          </div>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Klasse</th>
                    <th className="num">IT</th>
                    <th className="num">{art === 'bohrung' ? 'ES' : 'es'}</th>
                    <th className="num">{art === 'bohrung' ? 'EI' : 'ei'}</th>
                    <th className="num">Höchstmaß</th>
                    <th className="num">Mindestmaß</th>
                    <th className="num">Toleranzmitte</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {zeilen.map((z) => (
                    <tr key={z.k}>
                      <td className="mono">
                        <strong>{z.k}</strong> {umfang === 'alle' && z.erste && <span className="badge info">erste Wahl</span>}
                      </td>
                      <td className="num">{umBetrag(z.g.it)}</td>
                      <td className="num">{um(z.g.oben)}</td>
                      <td className="num">{um(z.g.unten)}</td>
                      <td className="num">{mass(n, z.g.oben)}</td>
                      <td className="num">{mass(n, z.g.unten)}</td>
                      <td className="num">{mass(n, (z.g.oben + z.g.unten) / 2)}</td>
                      <td>
                        <a href={link('passung', art === 'bohrung' ? { n: nText, s: 'frei', b: z.k, w: 'h6' } : { n: nText, s: 'frei', b: 'H7', w: z.k })}>
                          In Passung
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="hint">Abmaße in µm, Maße in mm.</p>
          </div>
        </>
      )}
    </>
  )
}
