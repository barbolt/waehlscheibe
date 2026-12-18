// Klänge: echte CC0-Aufnahmen (siehe QUELLEN.md) + Web-Audio-Synthese als Schicht darüber
const DATEIEN = {
  anschlag: 'sounds/anschlag.wav',
  ruhe: 'sounds/ruhe.wav',
  impulsA: 'sounds/impuls_a.wav',
  impulsB: 'sounds/impuls_b.wav',
  ratscheA: 'sounds/ratsche_a.wav',
  ratscheB: 'sounds/ratsche_b.wav',
  klingel: 'sounds/klingel.mp3',
};

export class Klang {
  constructor() {
    this.an = true;
    this.ctx = null;
    this.puffer = {};
    this.rohdaten = {};
    this.laufende = [];
    for (const [name, url] of Object.entries(DATEIEN)) {
      this.rohdaten[name] = fetch(url).then((r) => r.arrayBuffer()).catch(() => null);
    }
    // Kontext gleich anlegen (startet pausiert) und Klänge vorab dekodieren,
    // damit schon die allererste Ziffer Ton hat
    this.baue();
  }

  baue() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
    this.haupt = this.ctx.createGain();
    this.haupt.gain.value = 0.9;
    const komp = this.ctx.createDynamicsCompressor();
    komp.threshold.value = -10;
    komp.ratio.value = 4;
    this.haupt.connect(komp).connect(this.ctx.destination);
    this.rauschen = this.erzeugeRauschen(0.5);
    this.dekodiere();
  }

  // Muss in einer Berührung aufgerufen werden (Autoplay-Sperre)
  freischalten() {
    this.baue();
    if (!this.ctx) return;
    if (!this.freigeschaltet) {
      this.freigeschaltet = true;
      // iOS: stummer Puffer schaltet Audio frei
      const leer = this.ctx.createBufferSource();
      leer.buffer = this.ctx.createBuffer(1, 1, 22050);
      leer.connect(this.ctx.destination);
      leer.start(0);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }

  async dekodiere() {
    for (const [name, p] of Object.entries(this.rohdaten)) {
      const daten = await p;
      if (!daten) continue;
      try {
        this.puffer[name] = await new Promise((ok, fehler) =>
          this.ctx.decodeAudioData(daten.slice(0), ok, fehler));
      } catch (e) { /* Synthese bleibt als Ersatz */ }
    }
  }

  erzeugeRauschen(sek) {
    const n = Math.floor(this.ctx.sampleRate * sek);
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  get bereit() { return this.an && this.ctx && this.ctx.state !== 'closed'; }
  get jetzt() { return this.ctx ? this.ctx.currentTime : 0; }

  probe(name, t, lautst, tonhoehe = 1) {
    const b = this.puffer[name];
    if (!b) return;
    const q = this.ctx.createBufferSource();
    q.buffer = b;
    q.playbackRate.value = tonhoehe;
    const g = this.ctx.createGain();
    g.gain.value = lautst;
    q.connect(g).connect(this.haupt);
    q.start(t);
    return q;
  }

  // Kurzer mechanischer Klick: gefiltertes Rauschen + dumpfer Körper
  klick(t, { freq = 2800, q = 3, lautst = 0.5, abkl = 0.018, koerper = 0.25, koerperHz = 170 } = {}) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.rauschen;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq * (0.92 + Math.random() * 0.16);
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(lautst, t + 0.0008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + abkl);
    src.connect(bp).connect(g).connect(this.haupt);
    src.start(t, Math.random() * 0.4, abkl + 0.01);
    if (koerper > 0) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(koerperHz * 1.6, t);
      o.frequency.exponentialRampToValueAtTime(koerperHz, t + 0.02);
      const og = ctx.createGain();
      og.gain.setValueAtTime(koerper, t);
      og.gain.exponentialRampToValueAtTime(0.0005, t + 0.045);
      o.connect(og).connect(this.haupt);
      o.start(t);
      o.stop(t + 0.05);
    }
  }

  ratsche() {
    if (!this.bereit) return;
    const t = this.jetzt;
    this.probe(Math.random() < 0.5 ? 'ratscheA' : 'ratscheB', t, 0.35, 0.95 + Math.random() * 0.12);
    this.klick(t, { freq: 4200, q: 4, lautst: 0.22, abkl: 0.012, koerper: 0.05, koerperHz: 400 });
  }

  anschlag() {
    if (!this.bereit) return;
    const t = this.jetzt;
    this.probe('anschlag', t, 0.75);
    this.klick(t, { freq: 1600, q: 1.5, lautst: 0.6, abkl: 0.04, koerper: 0.55, koerperHz: 120 });
  }

  // Ganzen Rücklauf vorausplanen, damit Klicks exakt zur Animation passen
  ruecklauf(plan, mitImpulsen) {
    if (!this.bereit) return;
    this.stoppeRuecklauf();
    const t0 = this.jetzt + 0.01;
    const quellen = [];
    // Surren des Fliehkraftreglers
    const src = this.ctx.createBufferSource();
    src.buffer = this.rauschen;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 650;
    bp.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.05, t0 + 0.05);
    g.gain.setValueAtTime(0.05, t0 + plan.dauer - 0.03);
    g.gain.linearRampToValueAtTime(0, t0 + plan.dauer);
    const lfo = this.ctx.createOscillator();
    lfo.type = 'triangle';
    lfo.frequency.value = 52;
    const tiefe = this.ctx.createGain();
    tiefe.gain.value = 0.035;
    lfo.connect(tiefe).connect(g.gain);
    src.connect(bp).connect(g).connect(this.haupt);
    src.start(t0);
    lfo.start(t0);
    src.stop(t0 + plan.dauer + 0.02);
    lfo.stop(t0 + plan.dauer + 0.02);
    quellen.push(src, lfo);

    if (mitImpulsen) {
      plan.impulsZeiten.forEach((z, k) => {
        const t = t0 + z;
        const q = this.probe(k % 2 ? 'impulsA' : 'impulsB', t, 0.55, 0.97 + Math.random() * 0.06);
        if (q) quellen.push(q);
        this.klick(t, { freq: 2400, q: 2.2, lautst: 0.42, abkl: 0.022, koerper: 0.3, koerperHz: 190 });
        this.klick(t + 0.028, { freq: 3400, q: 3, lautst: 0.16, abkl: 0.012, koerper: 0 });
      });
    }
    const qr = this.probe('ruhe', t0 + plan.dauer - 0.005, 0.5);
    if (qr) quellen.push(qr);
    this.klick(t0 + plan.dauer, { freq: 1200, q: 1.2, lautst: 0.35, abkl: 0.03, koerper: 0.4, koerperHz: 110 });
    this.laufende = quellen;
  }

  stoppeRuecklauf() {
    for (const q of this.laufende) { try { q.stop(); } catch (e) { /* schon fertig */ } }
    this.laufende = [];
  }

  klingeln() {
    if (!this.bereit) return;
    this.klingelQuelle = this.probe('klingel', this.jetzt, 0.6);
  }

  klingelnStopp() {
    if (this.klingelQuelle) { try { this.klingelQuelle.stop(); } catch (e) { /* */ } }
    this.klingelQuelle = null;
  }
}
