// Gewählte Nummer, Wartezeit und Übergabe an die Telefon-App (tel:)
const WARTEZEIT_MS = 2500;   // ohne weiteres Wählen → Anruf
const WAEHLT_MS = 1500;      // „wählt…“ sichtbar, bis die Telefon-App öffnet
const LANG_DRUECKEN_MS = 600;
const MAX_ZIFFERN = 20;

export class Anruf {
  constructor({ anzeige, klang, vibration, ueberlagerung }) {
    this.nummer = '';
    this.klang = klang;
    this.vibration = vibration;
    this.anzeige = anzeige;
    this.textEl = anzeige.querySelector('.nummer');
    this.balken = anzeige.querySelector('.warte-balken i');
    this.loeschKnopf = anzeige.querySelector('.loeschen');
    this.ueber = ueberlagerung;
    this.ueberNummer = ueberlagerung.querySelector('.waehlt-nummer');
    this.ueberBalken = ueberlagerung.querySelector('.waehlt-balken i');
    ueberlagerung.querySelector('.abbrechen').addEventListener('click', () => this.abbrechen());
    ueberlagerung.querySelector('.neu').addEventListener('click', () => { this.abbrechen(); this.nummer = ''; this.nachAenderung(); });
    this.richteLoeschenEin();
    this.zeige();
  }

  richteLoeschenEin() {
    let lang = null;
    this.loeschKnopf.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.klang.freischalten();
      lang = setTimeout(() => {
        lang = null;
        this.nummer = '';
        this.vibration.kurz(30);
        this.nachAenderung();
      }, LANG_DRUECKEN_MS);
    });
    const kurz = () => {
      if (lang === null) return;
      clearTimeout(lang);
      lang = null;
      this.nummer = this.nummer.slice(0, -1);
      this.vibration.kurz(10);
      this.nachAenderung();
    };
    this.loeschKnopf.addEventListener('pointerup', kurz);
    this.loeschKnopf.addEventListener('pointerleave', () => { if (lang) { clearTimeout(lang); lang = null; } });
  }

  ziffer(z) {
    if (this.nummer.length >= MAX_ZIFFERN) return;
    this.nummer += String(z);
    this.nachAenderung();
  }

  nachAenderung() {
    this.zeige();
    if (this.nummer) this.starteWarten();
    else this.stoppeWarten();
  }

  // Beim Aufziehen pausiert die Wartezeit
  waehlenBeginnt() { this.stoppeWarten(); }
  waehlenAbgebrochen() { if (this.nummer) this.starteWarten(); }

  zeige() {
    const n = this.nummer;
    this.textEl.textContent = n ? gruppiere(n) : '';
    this.anzeige.classList.toggle('leer', !n);
  }

  starteWarten() {
    this.stoppeWarten();
    const start = performance.now();
    const lauf = (jetzt) => {
      const f = Math.min(1, (jetzt - start) / WARTEZEIT_MS);
      this.balken.style.width = `${(f * 100).toFixed(1)}%`;
      if (f < 1) this.rafId = requestAnimationFrame(lauf);
      else this.waehlt();
    };
    this.rafId = requestAnimationFrame(lauf);
  }

  stoppeWarten() {
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.anrufTimer);
    this.balken.style.width = '0%';
  }

  waehlt() {
    this.balken.style.width = '0%';
    this.ueberNummer.textContent = gruppiere(this.nummer);
    this.ueber.hidden = false;
    this.ueberBalken.style.transition = 'none';
    this.ueberBalken.style.width = '0%';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      this.ueberBalken.style.transition = `width ${WAEHLT_MS}ms linear`;
      this.ueberBalken.style.width = '100%';
    }));
    this.klang.klingeln();
    this.vibration.kurz([40, 80, 40]);
    this.aufWaehlscheibeSperren?.(true);
    this.anrufTimer = setTimeout(() => this.rufeAn(), WAEHLT_MS);
  }

  rufeAn() {
    const n = this.nummer;
    // Nummer bleibt stehen: „Schließen“ = weiterwählen, nur „Neu“ löscht sie
    // Rückfall, falls die Umgebung das automatische Öffnen sperrt: Link zum Antippen
    const link = this.ueber.querySelector('.anrufen');
    link.href = `tel:${n}`;
    link.hidden = false;
    this.ueber.querySelector('.waehlt-text').textContent = 'Telefon-App öffnet …';
    try { window.location.href = `tel:${n}`; } catch (e) { /* Link bleibt */ }
  }

  abbrechen() {
    clearTimeout(this.anrufTimer);
    this.ueber.querySelector('.anrufen').hidden = true;
    this.ueber.querySelector('.waehlt-text').textContent = 'wählt …';
    this.klang.klingelnStopp();
    this.ueber.hidden = true;
    this.aufWaehlscheibeSperren?.(false);
  }
}

// 0301234567 → „030 123 4567“ (nur zur Anzeige)
function gruppiere(n) {
  if (n.length <= 4) return n;
  const vorwahlLaenge = n.startsWith('0') ? Math.min(n.length - 2, n.startsWith('01') ? 4 : 3) : 0;
  const vorne = n.slice(0, vorwahlLaenge);
  const rest = n.slice(vorwahlLaenge);
  const teile = rest.length > 4 ? [rest.slice(0, rest.length - 4), rest.slice(-4)] : [rest];
  return [vorne, ...teile].filter(Boolean).join(' ');
}
