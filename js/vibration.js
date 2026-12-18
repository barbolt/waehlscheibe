// Vibration (Android). iPhone kennt navigator.vibrate nicht → still ignorieren.
const kann = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

export class Vibration {
  constructor() { this.an = true; }

  kurz(ms) {
    if (this.an && kann) navigator.vibrate(ms);
  }

  // Mini-Ticks zu den geplanten Impulszeiten (Sekunden ab jetzt)
  ticks(zeiten, ms = 9) {
    if (!this.an || !kann || !zeiten.length) return;
    const muster = [0];
    let jetzt = 0;
    for (const z of zeiten) {
      const startMs = Math.round(z * 1000);
      muster.push(Math.max(0, startMs - jetzt), ms);
      jetzt = startMs + ms;
    }
    navigator.vibrate(muster);
  }

  stopp() {
    if (kann) navigator.vibrate(0);
  }
}
