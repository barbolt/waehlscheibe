// Wählscheibe aus Fotoebenen: Foto fest, Fingerscheibe dreht sich in der (schrägen) Ebene des Fotos
import { normWinkel, ruecklaufPlan } from './geometrie.js';

const ZIFFERN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const RATSCHEN_SCHRITT = 7;
const ANSCHLAG_TOLERANZ = 3;
const GREIF_FAKTOR = 1.35;

export async function ladeModell(id) {
  const daten = await (await fetch(`modelle/${id}/modell.json`)).json();
  return { id, ...daten };
}

export class FotoScheibe {
  constructor(huelle, { klang, vibration, beiStart, beiZiffer, beiAbbruch }) {
    this.huelle = huelle;
    this.klang = klang;
    this.vibration = vibration;
    this.beiStart = beiStart;
    this.beiZiffer = beiZiffer;
    this.beiAbbruch = beiAbbruch;
    this.zustand = 'ruhe';
    this.winkel = 0;
    this.gesperrt = false;
    huelle.addEventListener('pointerdown', (e) => this.runter(e));
    huelle.addEventListener('pointermove', (e) => this.bewegt(e));
    huelle.addEventListener('pointerup', (e) => this.los(e));
    huelle.addEventListener('pointercancel', (e) => this.los(e));
  }

  // Baut die Ebenen für ein Modell und wartet, bis alle Bilder geladen sind
  async zeige(modell) {
    this.m = modell;
    const [a, b, c, d] = modell.matrix;
    this.basis = `matrix(${a}, ${b}, ${c}, ${d}, 0, 0)`;
    const det = a * d - b * c;
    this.inv = [d / det, -b / det, -c / det, a / det];
    const pfad = `modelle/${modell.id}/`;
    const R = modell.R;
    const kreis = (name) => {
      const img = new Image();
      img.src = pfad + name;
      img.className = `kreis ${name.replace('.webp', '')}`;
      img.draggable = false;
      img.style.left = `${((modell.mitte[0] - R) / modell.breite) * 100}%`;
      img.style.top = `${((modell.mitte[1] - R) / modell.hoehe) * 100}%`;
      img.style.width = `${((2 * R) / modell.breite) * 100}%`;
      img.style.height = `${((2 * R) / modell.hoehe) * 100}%`;
      img.style.transform = this.basis;
      return img;
    };
    const foto = new Image();
    foto.src = pfad + 'foto.jpg';
    foto.className = 'foto';
    foto.draggable = false;
    const scheibe = kreis('scheibe.webp');
    const ziffern = kreis('ziffern.webp');
    // Klarsichtscheibe: Ziffern oben sichtbar; deckende Scheibe: Ziffern darunter, nur durch die Löcher
    const mitte = modell.ziffernUnten ? [ziffern, scheibe] : [scheibe, ziffern];
    const ebenen = [foto, kreis('ring.webp'), ...mitte, kreis('anschlag.webp')];
    await Promise.all(ebenen.map((i) => i.decode().catch(() => {})));
    this.huelle.style.aspectRatio = `${modell.breite} / ${modell.hoehe}`;
    this.huelle.replaceChildren(...ebenen);
    this.scheibe = scheibe;
    this.winkel = 0;
    this.zeichne(0);
  }

  // Bildschirmpunkt → Koordinaten im Kreisrahmen der Scheibe (Mitte = 0,0)
  zuKreis(e) {
    const r = this.huelle.getBoundingClientRect();
    const k = r.width / this.m.breite;
    const px = (e.clientX - r.left) / k - this.m.mitte[0];
    const py = (e.clientY - r.top) / k - this.m.mitte[1];
    const [a, b, c, d] = this.inv; // CSS-Reihenfolge: x' = a·x + c·y, y' = b·x + d·y
    return { x: a * px + c * py, y: b * px + d * py };
  }

  lochMitte(i, extra = 0) {
    const w = ((this.m.winkel[i] + extra) * Math.PI) / 180;
    return { x: this.m.bahn * Math.sin(w), y: -this.m.bahn * Math.cos(w) };
  }

  drehweg(i) {
    return ((this.m.endWinkel - this.m.winkel[i]) % 360 + 360) % 360;
  }

  runter(e) {
    if (!this.m || this.zustand !== 'ruhe' || this.gesperrt || !e.isPrimary) return;
    const p = this.zuKreis(e);
    let best = -1;
    let bestAbstand = this.m.lochR * GREIF_FAKTOR;
    ZIFFERN.forEach((_, i) => {
      const l = this.lochMitte(i);
      const d = Math.hypot(p.x - l.x, p.y - l.y);
      if (d < bestAbstand) { best = i; bestAbstand = d; }
    });
    if (best < 0) return;
    e.preventDefault();
    try { this.huelle.setPointerCapture(e.pointerId); } catch (err) { /* synthetisch */ }
    this.zustand = 'ziehen';
    this.loch = best;
    this.ziel = this.drehweg(best);
    this.roh = 0;
    this.letzterWinkel = Math.atan2(p.x, -p.y) * 180 / Math.PI;
    this.letzteRatsche = 0;
    this.amAnschlag = false;
    this.beiStart();
  }

  bewegt(e) {
    if (this.zustand !== 'ziehen') return;
    const p = this.zuKreis(e);
    const a = Math.atan2(p.x, -p.y) * 180 / Math.PI;
    this.roh += normWinkel(a - this.letzterWinkel);
    this.letzterWinkel = a;
    const neu = Math.min(this.ziel, Math.max(0, this.roh));
    if (neu - this.letzteRatsche >= RATSCHEN_SCHRITT) {
      this.letzteRatsche = neu;
      this.klang.ratsche();
    } else if (neu < this.letzteRatsche - RATSCHEN_SCHRITT) {
      this.letzteRatsche = neu;
    }
    if (neu >= this.ziel - ANSCHLAG_TOLERANZ && !this.amAnschlag) {
      this.amAnschlag = true;
      this.klang.anschlag();
      this.vibration.kurz(22);
    } else if (neu < this.ziel - 8) {
      this.amAnschlag = false;
    }
    this.winkel = neu;
    this.zeichne(neu);
  }

  los(e) {
    if (this.zustand !== 'ziehen') return;
    try { this.huelle.releasePointerCapture(e.pointerId); } catch (err) { /* schon frei */ }
    const voll = this.winkel >= this.ziel - ANSCHLAG_TOLERANZ;
    const i = this.loch;
    if (this.winkel < 0.5) {
      this.zustand = 'ruhe';
      this.zeichne(0);
      this.beiAbbruch();
      return;
    }
    this.zustand = 'ruecklauf';
    const plan = ruecklaufPlan(this.winkel, voll ? i + 1 : 0, this.m.abstand);
    this.klang.ruecklauf(plan, voll);
    if (voll) this.vibration.ticks(plan.impulsZeiten);
    const t0 = performance.now();
    const schritt = (jetzt) => {
      const t = (jetzt - t0) / 1000;
      this.winkel = plan.winkelBei(t);
      this.zeichne(this.winkel);
      if (t < plan.dauer) {
        requestAnimationFrame(schritt);
        return;
      }
      this.zustand = 'ruhe';
      if (voll) this.beiZiffer(ZIFFERN[i]);
      else this.beiAbbruch();
    };
    requestAnimationFrame(schritt);
  }

  zeichne(winkel) {
    if (this.scheibe) this.scheibe.style.transform = `${this.basis} rotate(${winkel.toFixed(2)}deg)`;
  }
}
