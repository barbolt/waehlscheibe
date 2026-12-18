// Download-Knopf oben links: fragt, ob die Android-APK geladen werden soll.
// Einbinden: <script src="apk-knopf.js" data-datei="waehlscheibe.apk" data-name="Wählscheibe" data-repo="barbolt/waehlscheibe" data-stil="dunkel"></script>
// In der APK selbst (window.IN_APK) wird nichts angezeigt.
(() => {
  const el = document.currentScript;
  if (window.IN_APK || !el) return;
  const datei = el.dataset.datei, name = el.dataset.name, repo = el.dataset.repo;
  const dunkel = el.dataset.stil === 'dunkel';
  const url = `https://github.com/${repo}/releases/latest/download/${datei}`;

  const css = document.createElement('style');
  css.textContent = `
#apk-knopf{position:fixed;top:calc(env(safe-area-inset-top) + 12px);left:12px;z-index:6;width:44px;height:44px;border:0;border-radius:50%;
  padding:11px;cursor:pointer;display:grid;place-items:center;
  background:${dunkel ? 'rgba(0,0,0,.18)' : 'transparent'};color:${dunkel ? '#f3eee3' : '#6d6860'};opacity:${dunkel ? '.7' : '1'}}
#apk-knopf:active{background:rgba(0,0,0,.12)}
#apk-knopf svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#apk-fenster{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.45)}
#apk-fenster[hidden]{display:none}
#apk-fenster .apk-blatt{width:min(100%,360px);background:#f7f4ef;color:#2a2622;border-radius:20px;padding:22px 20px 16px;
  box-shadow:0 12px 40px rgba(0,0,0,.4);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center}
#apk-fenster h2{margin:0 0 6px;font-size:19px}
#apk-fenster p{margin:0 0 4px}
#apk-fenster .apk-klein{font-size:13px;opacity:.65;margin-top:8px}
#apk-fenster .apk-knoepfe{display:flex;gap:10px;margin-top:16px}
#apk-fenster .apk-knoepfe>*{flex:1;padding:13px;border:0;border-radius:12px;font:600 16px system-ui,sans-serif;cursor:pointer;text-decoration:none;text-align:center}
#apk-fenster .apk-nein{background:#e3ddd2;color:#2a2622}
#apk-fenster .apk-ja{background:#2f6b3c;color:#fff}`;
  document.head.appendChild(css);

  const knopf = document.createElement('button');
  knopf.id = 'apk-knopf';
  knopf.type = 'button';
  knopf.setAttribute('aria-label', 'Android-App herunterladen');
  knopf.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg>';

  const fenster = document.createElement('div');
  fenster.id = 'apk-fenster';
  fenster.hidden = true;
  fenster.innerHTML = `<div class="apk-blatt" role="dialog" aria-modal="true">
    <h2>App für Android</h2>
    <p></p>
    <p class="apk-klein">Beim ersten Mal fragt Android, ob Apps aus dieser Quelle installiert werden dürfen.</p>
    <div class="apk-knoepfe"><button type="button" class="apk-nein">Schließen</button><a class="apk-ja">Herunterladen</a></div>
  </div>`;
  fenster.querySelector('p').textContent = `Möchtest du ${name} als Android-App (${datei}) herunterladen?`;
  const ja = fenster.querySelector('.apk-ja');
  ja.href = url;

  const zu = () => { fenster.hidden = true; };
  knopf.addEventListener('click', () => { fenster.hidden = false; });
  fenster.querySelector('.apk-nein').addEventListener('click', zu);
  ja.addEventListener('click', () => setTimeout(zu, 300));
  fenster.addEventListener('click', (e) => { if (e.target === fenster) zu(); });

  document.body.append(knopf, fenster);
})();
