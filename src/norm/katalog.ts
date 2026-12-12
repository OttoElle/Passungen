// Auswahl und Empfehlungen nach DIN EN ISO 286-1:2019-09, 4.4 und 5.3.4, sowie Umfang von ISO 286-2.
import type { Grad } from './tabellen.ts'
import type { Art } from './iso286.ts'

const bereich = (von: number, bis: number): Grad[] => {
  const r: Grad[] = []
  for (let g = von; g <= bis; g++) r.push(String(g) as Grad)
  return r
}

/** Grade, für die ISO 286-2 Grenzabmaße tabelliert (H/h und JS/js: alle). */
export const GRADE_WELLE: Record<string, Grad[]> = {
  a: bereich(9, 13), b: bereich(8, 13), c: bereich(8, 12), cd: bereich(5, 10), d: bereich(5, 13), e: bereich(5, 10),
  ef: bereich(3, 10), f: bereich(3, 10), fg: bereich(3, 10), g: bereich(3, 10), h: ['01', '0', ...bereich(1, 18)],
  js: ['01', '0', ...bereich(1, 18)], j: bereich(5, 8), k: bereich(3, 13), m: bereich(3, 9), n: bereich(3, 9),
  p: bereich(3, 10), r: bereich(3, 10), s: bereich(3, 10), t: bereich(5, 8), u: bereich(5, 9), v: bereich(5, 8),
  x: bereich(5, 10), y: bereich(6, 10), z: bereich(6, 11), za: bereich(6, 11), zb: bereich(7, 11), zc: bereich(7, 11),
}
export const GRADE_BOHRUNG: Record<string, Grad[]> = {
  A: bereich(9, 13), B: bereich(8, 13), C: bereich(8, 13), CD: bereich(6, 10), D: bereich(6, 13), E: bereich(5, 10),
  EF: bereich(3, 10), F: bereich(3, 10), FG: bereich(3, 10), G: bereich(3, 10), H: ['01', '0', ...bereich(1, 18)],
  JS: ['01', '0', ...bereich(1, 18)], J: bereich(6, 8), K: bereich(3, 10), M: bereich(3, 10), N: bereich(3, 11),
  P: bereich(3, 10), R: bereich(3, 10), S: bereich(3, 10), T: bereich(5, 8), U: bereich(5, 10), V: bereich(5, 8),
  X: bereich(5, 10), Y: bereich(6, 10), Z: bereich(6, 11), ZA: bereich(6, 11), ZB: bereich(7, 11), ZC: bereich(7, 11),
}

export function gradeFuer(art: Art, kennung: string): Grad[] {
  return (art === 'bohrung' ? GRADE_BOHRUNG : GRADE_WELLE)[kennung] ?? []
}

/** Bild 10 und 11: Toleranzklassen für allgemeine Zwecke; `erste` = innerhalb der Umrahmung (erste Wahl). */
export const ALLGEMEIN_BOHRUNG = {
  erste: ['G7', 'H7', 'JS7', 'K7', 'N7', 'P7', 'R7', 'S7', 'F8', 'H8', 'E9', 'H9', 'D10', 'A11', 'B11', 'C11', 'H11'],
  weitere: ['G6', 'H6', 'JS6', 'K6', 'M6', 'N6', 'P6', 'R6', 'S6', 'T6', 'F7', 'M7', 'T7', 'U7', 'X7', 'E8', 'JS8', 'K8', 'M8', 'N8', 'P8', 'R8', 'D9', 'F9', 'C10', 'E10', 'H10', 'D11'],
}
export const ALLGEMEIN_WELLE = {
  erste: ['g6', 'h6', 'js6', 'k6', 'n6', 'p6', 'r6', 's6', 'f7', 'h7', 'e8', 'd9', 'h9', 'a11', 'b11', 'c11', 'h11'],
  weitere: ['g5', 'h5', 'js5', 'k5', 'm5', 'n5', 'p5', 'r5', 's5', 't5', 'f6', 'm6', 't6', 'u6', 'x6', 'e7', 'js7', 'k7', 'm7', 'n7', 'p7', 'r7', 's7', 't7', 'u7', 'd8', 'f8', 'h8', 'b9', 'c9', 'e9', 'd10', 'h10'],
}

export type Rang = 'erste' | 'weitere' | 'sonst'
export function rangKlasse(text: string): Rang {
  const liste = text[0] === text[0].toUpperCase() ? ALLGEMEIN_BOHRUNG : ALLGEMEIN_WELLE
  if (liste.erste.includes(text)) return 'erste'
  if (liste.weitere.includes(text)) return 'weitere'
  return 'sonst'
}

export interface BewaehrtePassung {
  bohrung: string
  welle: string
  /** fett gedruckt in Bild 12/13: erste Wahl */
  bevorzugt: boolean
}

const reihe = (basis: string, partner: string, fett: string[], system: 'bohrung' | 'welle'): BewaehrtePassung[] =>
  partner.split(' ').map((p) => ({
    bohrung: system === 'bohrung' ? basis : p,
    welle: system === 'bohrung' ? p : basis,
    bevorzugt: fett.includes(p),
  }))

/** Bild 12: Passungssystem Einheitsbohrung. */
export const PASSUNGEN_EINHEITSBOHRUNG: BewaehrtePassung[] = [
  ...reihe('H6', 'g5 h5 js5 k5 m5 n5 p5', [], 'bohrung'),
  ...reihe('H7', 'f6 g6 h6 js6 k6 m6 n6 p6 r6 s6 t6 u6 x6', ['g6', 'h6', 'js6', 'k6', 'n6', 'p6', 'r6', 's6'], 'bohrung'),
  ...reihe('H8', 'd8 e7 e8 f7 f8 h7 h8 js7 k7 m7 s7 u7', ['e8', 'f7', 'h7'], 'bohrung'),
  ...reihe('H9', 'd8 e8 f8 h8', ['e8'], 'bohrung'),
  ...reihe('H10', 'b9 c9 d9 e9 h9', [], 'bohrung'),
  ...reihe('H11', 'b11 c11 d10 h10', ['b11', 'c11'], 'bohrung'),
]

/** Bild 13: Passungssystem Einheitswelle. */
export const PASSUNGEN_EINHEITSWELLE: BewaehrtePassung[] = [
  ...reihe('h5', 'G6 H6 JS6 K6 M6 N6 P6', [], 'welle'),
  ...reihe('h6', 'F7 G7 H7 JS7 K7 M7 N7 P7 R7 S7 T7 U7 X7', ['G7', 'H7', 'JS7', 'K7', 'N7', 'P7', 'R7', 'S7'], 'welle'),
  ...reihe('h7', 'E8 F8 H8', ['F8', 'H8'], 'welle'),
  ...reihe('h8', 'D9 E9 F9 H9', ['F9'], 'welle'),
  ...reihe('h9', 'B11 C10 D9 D10 E8 E9 F8 F9 H8 H9 H10', ['B11', 'D10', 'E9', 'F8', 'H8', 'H9'], 'welle'),
]

/**
 * Typische Anwendungen gebräuchlicher Passungen. Richtwerte aus der Konstruktionspraxis,
 * nicht Teil von ISO 286.
 */
export const ANWENDUNG: Record<string, string> = {
  'H7/g6': 'Gleitsitz mit kleinem Spiel: genau geführte, bewegliche Teile, Gleitlager mit hoher Genauigkeit, Schieberäder',
  'G7/h6': 'Gleitsitz mit kleinem Spiel: genau geführte, bewegliche Teile, Gleitlager mit hoher Genauigkeit, Schieberäder',
  'H7/h6': 'Schiebesitz: von Hand verschiebbar (geschmiert), Zentrierungen, Wechselräder, Stellringe',
  'H8/h7': 'Schiebesitz für einfachere Teile: Stellringe, Hebel, Riemenscheiben auf Passfeder',
  'H8/h8': 'Schiebesitz für einfachere Teile: Stellringe, Hebel',
  'H8/h9': 'Gleitsitz mit größerer Toleranz: einfache Führungen, Distanzhülsen',
  'H9/h9': 'Gleitsitz mit größerer Toleranz: einfache Führungen, Distanzhülsen',
  'H7/js6': 'Übergangssitz, mit leichten Schlägen fügbar: Riemenscheiben, Kupplungen, Zahnräder auf Passfeder',
  'JS7/h6': 'Übergangssitz, mit leichten Schlägen fügbar: Riemenscheiben, Kupplungen, Zahnräder auf Passfeder',
  'H7/k6': 'Übergangssitz, mit Hammer fügbar: Zahnräder, Kupplungen, Wälzlager-Innenring bei Umfangslast',
  'K7/h6': 'Übergangssitz, mit Hammer fügbar: Zahnräder, Kupplungen, Lager-Außenringe bei Umfangslast',
  'H7/m6': 'Übergangssitz, überwiegend Übermaß: Zahnräder und Kupplungen, die selten gelöst werden',
  'H7/n6': 'Festsitz, mit Presse fügbar: Kupplungsnaben, Lagerbuchsen, Zahnkränze',
  'N7/h6': 'Festsitz, mit Presse fügbar: Kupplungsnaben, Lagerbuchsen, Zahnkränze',
  'H7/p6': 'Leichter Presssitz: Lagerbuchsen in Gehäusen und Naben, Drehmoment über Reibschluss gering',
  'P7/h6': 'Leichter Presssitz: Lagerbuchsen in Gehäusen und Naben',
  'H7/r6': 'Presssitz: Buchsen, Kupplungen auf Wellenenden, Übertragung kleiner Momente ohne Passfeder',
  'R7/h6': 'Presssitz: Buchsen, Kupplungen auf Wellenenden',
  'H7/s6': 'Presssitz, Fügen mit Presse oder durch Erwärmen: Radkränze, Bronzekränze auf Schneckenrädern',
  'S7/h6': 'Presssitz, Fügen mit Presse oder durch Erwärmen: Radkränze, Lagerbuchsen',
  'H7/u6': 'Schrumpfsitz: hohe Momente und Axialkräfte ohne zusätzliche Sicherung',
  'H7/f6': 'Laufsitz mit merklichem Spiel: Gleitlager, Spindeln von Werkzeugmaschinen',
  'H8/f7': 'Laufsitz: Gleitlager allgemein, Kurbelwellen- und Pleuellager, Kupplungsmuffen',
  'F8/h7': 'Laufsitz: Gleitlager allgemein, Kupplungsmuffen',
  'H8/e8': 'Weiter Laufsitz: mehrfach gelagerte Wellen, Gleitlager bei hohen Drehzahlen',
  'H9/e8': 'Weiter Laufsitz: mehrfach gelagerte Wellen, Lager mit größerem Spiel',
  'E9/h9': 'Weiter Laufsitz: mehrfach gelagerte Wellen, Lager mit größerem Spiel',
  'F8/h9': 'Laufsitz mit größerer Toleranz: Transmissionswellen, Hebellager',
  'D10/h9': 'Großes Spiel: Leerlaufscheiben, Lager für Landmaschinen, Stopfbuchsenteile',
  'H11/c11': 'Grobsitz mit großem Spiel: Scharniere, Bolzen in Gabeln, Landmaschinen',
  'H11/b11': 'Grobsitz mit sehr großem Spiel: Teile mit Verschmutzung oder Wärmedehnung',
  'B11/h9': 'Grobsitz mit sehr großem Spiel: Teile mit Verschmutzung oder Wärmedehnung',
  'H11/h11': 'Grober Gleitsitz: einfache Distanzhülsen, Bolzen',
  'H11/d10': 'Großes Spiel: einfache Lagerungen, Leerlaufscheiben',
}
