#!/usr/bin/env node
// Spustí detektor tónů aplikace na nahrávce (z Ladičky → „Nahrát ukázku“) a vypíše, co slyší.
// Použití: node scripts/analyze-recording.js nahravka.m4a   (potřebuje ffmpeg)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const file = process.argv[2];
if (!file) { console.error('Použití: node scripts/analyze-recording.js <soubor>'); process.exit(1); }
const SR = 48000;
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);

// načti data.js + audio.js aplikace (stejný detektor jako v prohlížeči)
let NOW = 0;
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js/data.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/audio.js'), 'utf8') + ';return {Mic, Sound, writtenName};';
const stub = { window: {}, document: { addEventListener() {} }, performance: { now: () => NOW }, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, navigator: {} };
const { Mic, Sound, writtenName } = new Function(...Object.keys(stub), src)(...Object.values(stub));
Sound.ctx = { sampleRate: SR, state: 'running', resume: () => Promise.resolve() };

const buf = new Float32Array(2048), step = Math.round(SR / 60);
let pos = 0, last = null, segStart = 0, counts = {};
Mic.buf = buf;
Mic.analyser = { getFloatTimeDomainData(b) { for (let i = 0; i < b.length; i++) b[i] = pcm[pos - b.length + i] || 0; } };
const segs = [];
Mic.onPitch = p => {
  const name = p.freq > 0 ? writtenName(p.written) : '·';
  if (name !== last) { if (last !== null) segs.push({ name: last, t0: segStart, t1: NOW, info: counts }); last = name; segStart = NOW; counts = {}; }
  if (p.freq > 0) counts.hz = Math.round(p.freq), counts.cents = p.cents, counts.rms = p.rms.toFixed(4);
};
for (pos = 2048; pos < pcm.length; pos += step) { NOW = pos / SR * 1000; Mic.tick(); }
segs.push({ name: last, t0: segStart, t1: NOW, info: counts });
for (const s of segs) if (s.t1 - s.t0 >= 50) console.log(`${(s.t0 / 1000).toFixed(2).padStart(6)} s  ${String(Math.round(s.t1 - s.t0)).padStart(5)} ms  ${s.name.padEnd(6)} ${s.info.hz ? s.info.hz + ' Hz ' + s.info.cents + ' c  rms ' + s.info.rms : ''}`);
