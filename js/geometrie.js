// Maße der Wählscheibe im SVG-Koordinatensystem (viewBox 0 0 400 545)
export const CX = 200;
export const CY = 332;
export const LOCH_BAHN = 134;   // Radius, auf dem die Fingerlöcher liegen
export const LOCH_R = 23;       // Radius eines Fingerlochs
export const SCHEIBE_R = 164;   // Fingerscheibe (dreht sich)
export const RING_AUSSEN = 170; // Zahlenring (fest)
export const RING_INNEN = 104;
export const KARTE_R = 92;      // Mittelschild

// Winkel im Uhrzeigersinn ab 12 Uhr, in Grad
export const ANSCHLAG_WINKEL = 135; // Fingeranschlag
export const END_WINKEL = 122;      // dort steht ein Lochmittelpunkt am Anschlag
export const ZIFFERN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
export const GRAD_PRO_IMPULS = 30;

// Drehweg bis zum Anschlag für Loch i (0 = Ziffer 1 … 9 = Ziffer 0)
export const drehweg = (i) => 30 + GRAD_PRO_IMPULS * (i + 1);
export const ruheWinkel = (i) => END_WINKEL - drehweg(i);
export const impulse = (i) => i + 1;

export function polar(grad, r) {
  const a = (grad * Math.PI) / 180;
  return { x: CX + r * Math.sin(a), y: CY - r * Math.cos(a) };
}

export function winkelVon(x, y) {
  return (Math.atan2(x - CX, -(y - CY)) * 180) / Math.PI;
}

export function normWinkel(d) {
  while (d > 180) d -= 360;
  while (d <= -180) d += 360;
  return d;
}

// Rücklauf: kurze Beschleunigung, dann gleichmäßig (wie mit Fliehkraftregler)
export const RUECKLAUF_GRAD_PRO_S = 300;
const ANLAUF_S = 0.07;

export function ruecklaufPlan(start, anzahlImpulse, gradProImpuls = GRAD_PRO_IMPULS) {
  // 10 Impulse pro Sekunde wie beim echten Nummernschalter
  const v = gradProImpuls === GRAD_PRO_IMPULS ? RUECKLAUF_GRAD_PRO_S : gradProImpuls * 10;
  const anlaufWeg = (v * ANLAUF_S) / 2;
  const dauer = start <= anlaufWeg
    ? Math.sqrt((2 * start * ANLAUF_S) / v)
    : ANLAUF_S + (start - anlaufWeg) / v;
  const winkelBei = (t) => {
    if (t <= 0) return start;
    if (t >= dauer) return 0;
    const weg = t < ANLAUF_S ? (v * t * t) / (2 * ANLAUF_S) : anlaufWeg + v * (t - ANLAUF_S);
    return Math.max(0, start - weg);
  };
  const zeitBeiWeg = (weg) => (weg <= anlaufWeg
    ? Math.sqrt((2 * weg * ANLAUF_S) / v)
    : ANLAUF_S + (weg - anlaufWeg) / v);
  // Impulse beim Überfahren von g·j + g/2 (j = n … 1), das letzte Stück ist stumm
  const impulsZeiten = [];
  for (let j = anzahlImpulse; j >= 1; j--) {
    const marke = gradProImpuls * (j + 0.5);
    if (marke < start) impulsZeiten.push(zeitBeiWeg(start - marke));
  }
  return { dauer, winkelBei, impulsZeiten };
}
