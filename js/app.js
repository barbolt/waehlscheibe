import { Klang } from './klang.js';
import { Vibration } from './vibration.js';
import { FotoScheibe, ladeModell } from './fotoscheibe.js';
import { Anruf } from './anruf.js';
import { MODELLE, lade, speichere, baueDialog } from './einstellungen.js';

const klang = new Klang();
const vibration = new Vibration();
const werte = lade();

const hinweis = document.querySelector('.hinweis');
const hintergrund = document.querySelector('.hintergrund');
const anruf = new Anruf({
  anzeige: document.querySelector('.anzeige'),
  klang,
  vibration,
  ueberlagerung: document.querySelector('.waehlt'),
});
const scheibe = new FotoScheibe(document.querySelector('.telefon'), {
  klang,
  vibration,
  beiStart: () => anruf.waehlenBeginnt(),
  beiZiffer: (z) => { anruf.ziffer(z); hinweis.classList.add('weg'); },
  beiAbbruch: () => anruf.waehlenAbgebrochen(),
});
anruf.aufWaehlscheibeSperren = (an) => { scheibe.gesperrt = an; };

let geladen = null;
async function uebernehme(w) {
  klang.an = w.ton;
  vibration.an = w.vibration;
  if (geladen === w.modell) return;
  geladen = w.modell;
  const info = MODELLE.find((m) => m.id === w.modell);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', info.farbe);
  hintergrund.style.backgroundImage = `url(modelle/${w.modell}/foto.jpg)`;
  await scheibe.zeige(await ladeModell(w.modell));
}
uebernehme(werte);

// Audio erst nach der ersten Berührung freischalten
window.addEventListener('pointerdown', () => klang.freischalten(), { capture: true });

// Einstellungen
const dialog = document.querySelector('.einstellungen');
baueDialog(dialog, werte, (w) => { speichere(w); uebernehme(w); });
document.querySelector('.zahnrad').addEventListener('click', () => { dialog.hidden = false; });
dialog.querySelector('.schliessen').addEventListener('click', () => { dialog.hidden = true; });
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.hidden = true; });

try {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
} catch (e) { /* z. B. in eingebetteter Vorschau */ }
