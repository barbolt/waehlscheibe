// Einstellungen: Telefonmodell, Ton, Vibration – gespeichert in localStorage
export const MODELLE = [
  { id: 'w48s', name: 'W48 Bakelit', farbe: '#111111' },
  { id: 'fetap61', name: 'FeTAp 61', farbe: '#3a3f3a' },
  { id: 'gpo746', name: 'GPO 746', farbe: '#4b463e' },
  { id: 'detewe', name: 'DeTeWe', farbe: '#1c2414' },
];

const SCHLUESSEL = 'waehlscheibe.einstellungen.v2';
const STANDARD = { modell: 'w48s', ton: true, vibration: true };

export function lade() {
  try {
    const w = { ...STANDARD, ...JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}') };
    if (!MODELLE.some((m) => m.id === w.modell)) w.modell = STANDARD.modell;
    return w;
  } catch (e) {
    return { ...STANDARD };
  }
}

export function speichere(werte) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(werte)); } catch (e) { /* privater Modus */ }
}

export function baueDialog(dialog, werte, beiAenderung) {
  const liste = dialog.querySelector('.designs');
  liste.innerHTML = MODELLE.map((m) => `
    <button type="button" class="design" data-id="${m.id}" aria-pressed="false">
      <span class="vorschau" style="background-image:url(modelle/${m.id}/foto.jpg)"></span>
      <span>${m.name}</span>
    </button>`).join('');
  const markiere = () => liste.querySelectorAll('.design').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.id === werte.modell)));
  markiere();
  liste.addEventListener('click', (e) => {
    const b = e.target.closest('.design');
    if (!b) return;
    werte.modell = b.dataset.id;
    markiere();
    beiAenderung(werte);
  });
  for (const name of ['ton', 'vibration']) {
    const cb = dialog.querySelector(`input[name="${name}"]`);
    cb.checked = werte[name];
    cb.addEventListener('change', () => { werte[name] = cb.checked; beiAenderung(werte); });
  }
}
