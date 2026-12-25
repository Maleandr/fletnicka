// Zvuk: syntéza flétny, metronom, detekce výšky tónu (YIN).

const Sound = {
  ctx: null,
  mutedUntil: 0, // performance.now() – mikrofon ignoruje vlastní zvuk aplikace
  ensure() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  freqOfWritten(key) { return 440 * Math.pow(2, (NOTES[key].midi + 12 - 69) / 12); }, // sopránová flétna zní o oktávu výš
  // samostatná sběrnice, kterou jde naráz umlčet (zastavení přehrávání)
  bus() { const ctx = this.ensure(); const g = ctx.createGain(); g.connect(ctx.destination); return g; },
  mute(ms) { this.mutedUntil = Math.max(this.mutedUntil, performance.now() + ms); },

  // Flétnový tón: sinus + trochu trojúhelníku + šum dechu + vibrato
  note(key, durSec = 0.8, when = 0, vol = 0.25, dest = null) {
    const ctx = this.ensure();
    const t0 = Math.max(ctx.currentTime, when || ctx.currentTime);
    const f = this.freqOfWritten(key);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t0);
    out.gain.linearRampToValueAtTime(vol, t0 + 0.04);
    out.gain.setValueAtTime(vol, t0 + Math.max(0.05, durSec - 0.08));
    out.gain.linearRampToValueAtTime(0, t0 + durSec);
    out.connect(dest || ctx.destination);

    const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f;
    const g2 = ctx.createGain(); g2.gain.value = 0.18;
    const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = f * 2;
    const g3 = ctx.createGain(); g3.gain.value = 0.08;
    // vibrato
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5;
    const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(f * 0.004, t0 + 0.4);
    lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    o1.connect(out); o2.connect(g2); g2.connect(out); o3.connect(g3); g3.connect(out);
    // šum dechu na začátku
    const nb = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
    const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const ns = ctx.createBufferSource(); ns.buffer = nb;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 1.5;
    const ng = ctx.createGain(); ng.gain.value = 0.12;
    ns.connect(bp); bp.connect(ng); ng.connect(out);

    const stop = t0 + durSec + 0.05;
    for (const o of [o1, o2, o3, lfo]) { o.start(t0); o.stop(stop); }
    ns.start(t0);
    const msUntilEnd = (stop - ctx.currentTime) * 1000;
    this.mute(msUntilEnd + 350);
  },

  click(when = 0, accent = false, dest = null) {
    const ctx = this.ensure();
    const t0 = Math.max(ctx.currentTime, when || ctx.currentTime);
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.value = accent ? 220 : 160; // pod rozsahem detektoru
    const g = ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.5 : 0.32, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06);
    o.connect(g); g.connect(dest || ctx.destination);
    o.start(t0); o.stop(t0 + 0.08);
  },

  // malá fanfára (hraje se, když mikrofon zrovna neposlouchá)
  success() {
    const ctx = this.ensure(); const t = ctx.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + i * 0.08); g.gain.linearRampToValueAtTime(0.15, t + i * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.3);
      o.connect(g); g.connect(ctx.destination); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.35);
    });
    this.mute(900);
  },
  oops() {
    const ctx = this.ensure(); const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(220, t + 0.25);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.32);
    this.mute(500);
  },
};

// YIN – odhad základní frekvence
function yinPitch(buf, sr, minF = 300, maxF = 2600, threshold = 0.2) {
  const W = Math.floor(buf.length / 2);
  const maxTau = Math.min(W - 1, Math.floor(sr / minF));
  const minTau = Math.max(2, Math.floor(sr / maxF));
  const d = new Float32Array(maxTau + 2);
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
    d[tau] = s;
  }
  const c = new Float32Array(maxTau + 2); c[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= maxTau + 1; tau++) { run += d[tau]; c[tau] = run ? d[tau] * tau / run : 1; }
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (c[t] < threshold) { while (t + 1 <= maxTau && c[t + 1] < c[t]) t++; tau = t; break; }
  }
  if (tau < 0) { // žádné hluboké minimum – vezmi globální, pokud je aspoň trochu zřetelné (šum, ozvěna místnosti)
    let best = minTau;
    for (let t = minTau; t <= maxTau; t++) if (c[t] < c[best]) best = t;
    if (c[best] > 0.4) return null;
    // vezmi první minimum, které je skoro stejně hluboké – jinak hrozí chyba o oktávu níž
    const lim = c[best] * 1.25 + 0.05;
    tau = best;
    for (let t = minTau; t < best; t++) {
      if (c[t] < lim) { while (t + 1 <= maxTau && c[t + 1] < c[t]) t++; tau = t; break; }
    }
  }
  const x0 = c[tau - 1], x1 = c[tau], x2 = c[tau + 1];
  const den = x0 + x2 - 2 * x1;
  const better = den ? tau + (x0 - x2) / (2 * den) : tau;
  return { freq: sr / better, clarity: 1 - x1, tau: better, c };
}

// Výkon signálu na jedné frekvenci (Goertzel, s Hannovým oknem)
function bandPower(buf, sr, f) {
  const k = 2 * Math.cos(2 * Math.PI * f / sr), N = buf.length;
  let s1 = 0, s2 = 0;
  for (let i = 0; i < N; i++) {
    const s0 = buf[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1))) + k * s1 - s2;
    s2 = s1; s1 = s0;
  }
  return s1 * s1 + s2 * s2 - k * s1 * s2;
}

// Pojistka proti záměně o oktávu (např. d¹ ↔ d²): ověří, jestli ve zvuku opravdu je spodní / horní tón.
function fixOctave(buf, sr, p) {
  const f = p.freq, pf = bandPower(buf, sr, f);
  // detektor chytil 2. harmonickou – skutečný tón je o oktávu níž (a ten ve zvuku je)
  const t2 = Math.round(p.tau * 2);
  if (f / 2 >= 500 && t2 < p.c.length && p.c[t2] < 0.3 && bandPower(buf, sr, f / 2) > 0.08 * pf) return f / 2;
  return f;
}

// Neuronová síť CREPE (Kim et al. 2018, MIT) – rozhoduje, ve které oktávě tón je.
// Načítá se až se zapnutím mikrofonu (TensorFlow.js + model ≈ 3,4 MB, pak je v cache).
const Crepe = {
  state: 'off',          // off | loading | ready | failed
  model: null, busy: false, lastRun: 0,
  last: null,            // { freq, conf, t }
  error: '', backend: '',
  load() {
    if (this.state !== 'off' || typeof document === 'undefined' || !document.createElement) return;
    this.state = 'loading';
    this.init().catch(e => { this.error = (this.error ? this.error + ' | ' : '') + (e && e.message || e); this.state = 'failed'; console.warn('CREPE se nenačetl', this.error); });
  },
  stage: '',
  async init() {
    const v = window.APP_VERSION || '';
    // každý krok má časový limit, ať načítání nikdy nevisí donekonečna
    const step = (name, ms, p) => { this.stage = name; return Promise.race([p, new Promise((_, fail) => setTimeout(() => fail(new Error(name + ': trvá moc dlouho (' + ms / 1000 + ' s)')), ms))]); };
    // pozor: prvek s id="tf" na stránce se taky jmenuje window.tf – proto kontrola setBackend
    const hasTf = () => window.tf && typeof window.tf.setBackend === 'function';
    if (!hasTf()) await step('stahuji knihovnu', 45000, new Promise((ok, fail) => {
      const el = document.createElement('script');
      el.src = 'js/vendor/tf.min.js?v=' + v; el.onload = ok; el.onerror = () => fail(new Error('tf.min.js se nestáhl'));
      document.head.appendChild(el);
    }));
    if (!hasTf()) throw new Error('TensorFlow.js se nespustil (starý prohlížeč?)');
    const tf = this.tf = window.tf;
    // nejdřív grafika (WebGL), když selže, visí nebo počítá špatně, tak procesor
    for (const b of ['webgl', 'cpu']) {
      try {
        this.busy = false; this.testing = false;
        if (!(await step('zapínám ' + b, 15000, tf.setBackend(b)))) throw new Error('nejde zapnout');
        await step('spouštím ' + b, 15000, tf.ready());
        this.model = await step('stahuji model (' + b + ')', 45000, tf.loadLayersModel('js/vendor/crepe/model.json?v=' + v));
        // samotest: d² (1174,66 Hz) musí síť poznat
        this.testing = true;
        const sr = 48000, t = new Float32Array(4096);
        for (let i = 0; i < t.length; i++) t[i] = 0.1 * Math.sin(2 * Math.PI * 1174.66 * i / sr) + 0.03 * Math.sin(4 * Math.PI * 1174.66 * i / sr);
        const r = await step('samotest (' + b + ')', 20000, Promise.resolve(this.run(t, sr, 0)));
        this.testing = false; this.last = null; this.lastRun = 0;
        if (!r || Math.abs(1200 * Math.log2(r.freq / 1174.66)) > 50) throw new Error('samotest selhal' + (r ? ` (${Math.round(r.freq)} Hz)` : ''));
        this.backend = b; this.state = 'ready'; this.stage = '';
        return;
      } catch (e) {
        this.testing = false;
        this.error = (this.error ? this.error + ' | ' : '') + b + ': ' + (e && e.message || e);
        console.warn('CREPE', b, e);
      }
    }
    throw new Error('žádný backend nefunguje');
  },
  // vstup: posledních ~64 ms zvuku; převzorkuje na 16 kHz (1024 vzorků) a vrátí {freq, conf}
  run(buf, sr, t) {
    if ((this.state !== 'ready' && !this.testing) || this.busy) return null;
    this.busy = true; this.lastRun = t;
    const r = sr / 16000, need = Math.ceil(1024 * r) + 2, start = Math.max(0, buf.length - need);
    const x = new Float32Array(1024), half = Math.max(0, Math.floor(r / 2));
    let mean = 0;
    for (let i = 0; i < 1024; i++) {
      const c = Math.round(start + i * r); let a = 0, k = 0;     // průměr okolí = jednoduchý dolní propust
      for (let j = c - half; j <= c + half; j++) if (j >= 0 && j < buf.length) { a += buf[j]; k++; }
      x[i] = k ? a / k : 0; mean += x[i];
    }
    mean /= 1024; let sd = 0;
    for (let i = 0; i < 1024; i++) { x[i] -= mean; sd += x[i] * x[i]; }
    sd = Math.sqrt(sd / 1024) || 1e-8;
    for (let i = 0; i < 1024; i++) x[i] /= sd;
    const tf = this.tf;
    const out = tf.tidy(() => this.model.predict(tf.tensor2d(x, [1, 1024])));
    return out.data().then(act => {
      out.dispose();
      let best = 0;
      for (let i = 1; i < 360; i++) if (act[i] > act[best]) best = i;
      let ws = 0, cs = 0;
      for (let i = Math.max(0, best - 4); i <= Math.min(359, best + 4); i++) { ws += act[i]; cs += act[i] * (1997.3794084376191 + 20 * i); }
      const res = { freq: 10 * Math.pow(2, cs / ws / 1200), conf: act[best], t };
      this.last = res; this.busy = false;
      return res;
    }).catch(e => { this.busy = false; console.warn(e); return null; });
  },
  // je odhad čerstvý a jistý?
  fresh(now) { return this.last && now - this.last.t < 300 && this.last.conf > 0.5 ? this.last : null; },
};

// Mikrofon: volá Mic.onPitch({freq, midi, written, writtenF, cents, rms, level, t}) – freq = -1 když neslyší tón.
// level = hlasitost 0..1 vůči šumu místnosti (pro ukazatel „slyším tě“).
const Mic = {
  stream: null, analyser: null, sink: null, buf: null, raf: 0, onPitch: null, active: false, error: null,
  history: [],     // posledních pár odhadů výšky {m, t}
  noise: 0.003,    // odhad šumu místnosti (RMS), přizpůsobuje se
  async start() {
    if (this.active) return true;
    try {
      const ctx = Sound.ensure();
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      // iPad/Safari: po zapnutí mikrofonu se audio přepne a kontext bývá pozastavený
      if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
      const src = ctx.createMediaStreamSource(this.stream);
      this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 4096; this.analyser.smoothingTimeConstant = 0;
      // Safari zpracovává jen uzly napojené až do výstupu – proto analyzátor → tichý zesilovač → reproduktor
      this.sink = ctx.createGain(); this.sink.gain.value = 0;
      src.connect(this.analyser); this.analyser.connect(this.sink); this.sink.connect(ctx.destination);
      this.buf = new Float32Array(this.analyser.fftSize);
      this.active = true; this.error = null; this.history = [];
      Crepe.load();
      const loop = () => { this.tick(); this.raf = requestAnimationFrame(loop); };
      loop();
      return true;
    } catch (e) {
      this.error = e; console.warn('Mikrofon nedostupný', e);
      return false;
    }
  },
  stop() {
    cancelAnimationFrame(this.raf);
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    if (this.sink) { try { this.sink.disconnect(); } catch (e) {} }
    this.stream = null; this.sink = null; this.analyser = null; this.active = false; this.onPitch = null; this.history = [];
  },
  tick() {
    if (!this.analyser || !this.onPitch) return;
    const ctx = Sound.ctx;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    this.analyser.getFloatTimeDomainData(this.buf);
    // RMS posledních 1024 vzorků (rychlé zachycení „dů“ mezi stejnými tóny)
    const yb = this.buf.length > 2048 ? this.buf.subarray(this.buf.length - 2048) : this.buf;   // pro YIN stačí 2048
    let s = 0; const n = this.buf.length;
    for (let i = n - 1024; i < n; i++) s += this.buf[i] * this.buf[i];
    const rms = Math.sqrt(s / 1024);
    const now = performance.now();
    const gate = Math.max(0.0015, this.noise * 2.5);
    const level = Math.min(1, Math.max(0, Math.log10(rms / gate + 1e-9) / 1.3 + 0.25));
    let res = { freq: -1, rms, level, t: now };
    let p = null;
    if (now >= Sound.mutedUntil && rms > gate) {
      p = yinPitch(yb, ctx.sampleRate);
      if (p && p.clarity > 0.6) {
        p.freq = fixOctave(yb, ctx.sampleRate, p);
        // neuronová síť běží vedle (asynchronně, max. ~25× za s) a opravuje oktávu
        if (now - Crepe.lastRun > 40) Crepe.run(this.buf, ctx.sampleRate, now);
        const nn = Crepe.fresh(now);
        if (nn && p.freq < 1900) { // síť zná tóny jen do ~1975 Hz (h²) – c³ a d³ nechá na YIN
          const d = 12 * Math.log2(nn.freq / p.freq);
          if (Math.abs(d - 12) < 1) p.freq *= 2;
          else if (Math.abs(d + 12) < 1) p.freq /= 2;
        }
        this.history.push({ m: 69 + 12 * Math.log2(p.freq / 440), t: now });
      } else p = null;
    }
    // šum místnosti: rychle dolů, pomalu nahoru; jen když zrovna nezní tón
    if (!p) this.noise = rms < this.noise ? this.noise * 0.9 + rms * 0.1 : this.noise * 0.995 + Math.min(rms, this.noise * 4) * 0.005;
    // krátké výpadky (do 120 ms) nevadí – medián z odhadů za posledních 150 ms
    this.history = this.history.filter(h => now - h.t < 150).slice(-7);
    if (this.history.length && now - this.history[this.history.length - 1].t < 120) {
      const sorted = this.history.map(h => h.m).sort((a, b) => a - b);
      const med = sorted[Math.floor(sorted.length / 2)];
      const midi = Math.round(med);
      res = { freq: 440 * Math.pow(2, (med - 69) / 12), midi, written: midi - 12, writtenF: med - 12, cents: Math.round((med - midi) * 100), rms, level, t: now };
    }
    this.onPitch(res);
  },
};
// Návrat do aplikace (iPad) – probudit zvuk
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Sound.ctx && Sound.ctx.state !== 'running') Sound.ctx.resume().catch(() => {}); });
document.addEventListener('touchend', () => { if (Sound.ctx && Sound.ctx.state !== 'running') Sound.ctx.resume().catch(() => {}); }, { passive: true });

function writtenName(written) {
  if (MIDI_TO_KEY[written]) return NOTES[MIDI_TO_KEY[written]].name;
  const pc = ((written % 12) + 12) % 12, oct = Math.floor(written / 12) - 4;
  const sup = ['⁰','¹','²','³','⁴'][oct] || '';
  return PC_NAMES[pc] + sup;
}
