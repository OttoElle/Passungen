import { useRoute, type Ansicht } from './route.ts'
import { KlassenView } from './views/KlassenView.tsx'
import { PassungView } from './views/PassungView.tsx'
import { VorschlagView } from './views/VorschlagView.tsx'

const NAV: { key: Ansicht; text: string }[] = [
  { key: 'passung', text: 'Passungsübersicht' },
  { key: 'vorschlag', text: 'Passung finden' },
  { key: 'klassen', text: 'Toleranzklassen' },
]

export default function App() {
  const { ansicht, params } = useRoute()
  return (
    <div className="layout">
      <header className="topbar">
        <a className="brand" href="#/passung">
          <span className="logo">Passungen</span>
          <span className="brand-sub">Toleranzen und Passungen nach DIN EN ISO 286</span>
        </a>
        <nav className="nav">
          {NAV.map((n) => (
            <a key={n.key} href={`#/${n.key}`} className={ansicht === n.key ? 'aktiv' : ''}>
              {n.text}
            </a>
          ))}
        </nav>
      </header>
      <main className="content">
        {ansicht === 'passung' && <PassungView key="p" params={params} />}
        {ansicht === 'vorschlag' && <VorschlagView key="v" params={params} />}
        {ansicht === 'klassen' && <KlassenView key="k" params={params} />}
      </main>
      <footer className="footer">
        Werte berechnet nach DIN EN ISO 286-1:2019-09 und geprüft gegen DIN EN ISO 286-2:2019-09 · Version {__VERSION__}
        {__STAND__ ? ` (${__STAND__})` : ''}
      </footer>
    </div>
  )
}
