// Flétnička – hlavní aplikace
'use strict';

/* ---------------- Stav ---------------- */
const STORE_KEY = 'fletnicka-v1';
const defaultState = () => ({
  name: '', lessons: {}, songs: {}, bonus: 0, bonusDev: {}, practice: {}, streak: { last: null, count: 0 }, settingsAt: 0,
  settings: { octaveTolerant: true, showNames: true, colorNotes: true, dailyGoal: 10, unlockAll: false },
});
function loadState() {
  const d = defaultState();
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    return { ...d, ...s, settings: { ...d.settings, ...(s.settings || {}) }, streak: { ...d.streak, ...(s.streak || {}) } };
  } catch (e) { return d; }
}
let S = loadState();
// Cloud (Firebase) – skutečné funkce doplní js/cloud.js, pokud je vyplněn js/firebase-config.js
const Cloud = window.Cloud = { enabled: !!window.FIREBASE_CONFIG, user: null, lastSync: null, push() {}, flush() {} };
const saveLocal = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));
const save = () => { saveLocal(); Cloud.push(); };
const touchSettings = () => { S.settingsAt = Date.now(); };
// ID zařízení – bonusové hvězdičky se počítají zvlášť pro každé zařízení, aby se při slučování nesčítaly dvakrát
const DEVICE_KEY = 'fletnicka-device';
const DEV = localStorage.getItem(DEVICE_KEY) || (() => { const id = Math.random().toString(36).slice(2, 10); localStorage.setItem(DEVICE_KEY, id); return id; })();

// Sloučení dvou stavů (tohle zařízení + cloud). Nic se neztratí: bere se maximum.
function mergeState(a, b) {
  const d = defaultState();
  const max = (x = {}, y = {}) => { const r = { ...x }; for (const k in y) r[k] = Math.max(r[k] || 0, y[k] || 0); return r; };
  const newer = (a.settingsAt || 0) >= (b.settingsAt || 0) ? a : b;
  const sa = a.streak || d.streak, sb = b.streak || d.streak;
  const streak = (sa.last || '') > (sb.last || '') ? sa : (sb.last || '') > (sa.last || '') ? sb : { last: sa.last, count: Math.max(sa.count || 0, sb.count || 0) };
  return {
    ...d,
    name: newer.name || a.name || b.name || '',
    settings: { ...d.settings, ...(newer.settings || {}) },
    settingsAt: Math.max(a.settingsAt || 0, b.settingsAt || 0),
    lessons: max(a.lessons, b.lessons), songs: max(a.songs, b.songs),
    bonus: Math.max(a.bonus || 0, b.bonus || 0), bonusDev: max(a.bonusDev, b.bonusDev),
    practice: max(a.practice, b.practice),
    streak: { ...streak },
  };
}
window.cloudMerge = remote => { S = mergeState(S, remote); saveLocal(); return S; };
window.cloudState = () => S;

const sum = a => a.reduce((x, y) => x + y, 0);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function dayKey(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function totalStars() { return sum(Object.values(S.lessons)) + sum(Object.values(S.songs)) + S.bonus + sum(Object.values(S.bonusDev || {})); }
function beltFor(stars) { let b = BELTS[0]; for (const x of BELTS) if (stars >= x.min) b = x; return b; }
function nextBelt(stars) { return BELTS.find(b => b.min > stars); }
function stickerCount(stars = totalStars()) { return Math.min(STICKERS.length, Math.floor(stars / STARS_PER_STICKER)); }
function learnedNotes() {
  const ks = LESSONS.filter(l => l.type === 'note' && S.lessons[l.id]).map(l => l.note);
  const set = new Set(['h1', 'a1', 'g1', ...ks]);
  return NOTE_ORDER.filter(k => set.has(k));
}
function lessonUnlocked(i) { return S.settings.unlockAll || i === 0 || !!S.lessons[LESSONS[i - 1].id]; }
function nextLessonIndex() { const i = LESSONS.findIndex(l => !S.lessons[l.id]); return i < 0 ? LESSONS.length - 1 : i; }
function todaySeconds() { return S.practice[dayKey()] || 0; }

function markActivity() {
  const today = dayKey();
  if (S.streak.last === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  S.streak.count = S.streak.last === dayKey(y) ? S.streak.count + 1 : 1;
  S.streak.last = today;
}
function currentStreak() {
  const y = new Date(); y.setDate(y.getDate() - 1);
  return (S.streak.last === dayKey() || S.streak.last === dayKey(y)) ? S.streak.count : 0;
}

// Přidělí hvězdičky; kind = 'lessons' | 'songs' | 'bonus'
function award(kind, id, stars) {
  const before = totalStars();
  if (kind === 'bonus') { S.bonusDev = S.bonusDev || {}; S.bonusDev[DEV] = (S.bonusDev[DEV] || 0) + stars; }
  else S[kind][id] = Math.max(S[kind][id] || 0, stars);
  markActivity(); save();
  const after = totalStars();
  const res = { gained: after - before, sticker: null, belt: null };
  if (stickerCount(after) > stickerCount(before)) res.sticker = STICKERS[stickerCount(after) - 1];
  if (beltFor(after) !== beltFor(before)) res.belt = beltFor(after);
  return res;
}

/* ---------------- Notová osnova (SVG) ---------------- */
function staffSVG(items, o = {}) {
  const gap = o.gap || 12, top = o.top || 40, y0 = top + 4 * gap;
  const yOf = st => y0 - (st - 2) * gap / 2;
  const useColor = o.color !== false;
  const clefW = 46;
  let x = clefW + 26;
  const placed = [];
  let ni = 0;
  for (const it of items) {
    if (it.bar) { placed.push({ bar: true, x: x - 12 }); x += 6; continue; }
    if (it.key && NOTES[it.key].acc && placed.length && placed[placed.length - 1].bar) x += 10; // místo pro křížek/béčko za taktovou čarou
    if (it.rest) { placed.push({ ...it, x }); x += 26 + Math.min(it.dur, 4) * 8; continue; }
    placed.push({ ...it, x, ni: ni++ });
    x += o.single ? 0 : 30 + Math.min(it.dur, 4) * 11;
  }
  const width = o.single ? clefW + 70 : x + 10;
  const height = y0 + 54 + (o.names ? 26 : 0);
  let s = `<svg class="staff" viewBox="0 0 ${width} ${height}" width="${width * (o.scale || 1)}" height="${height * (o.scale || 1)}" xmlns="http://www.w3.org/2000/svg">`;
  for (let i = 0; i < 5; i++) s += `<line x1="2" x2="${width - 2}" y1="${top + i * gap}" y2="${top + i * gap}" class="sl"/>`;
  s += `<text x="4" y="${y0 + gap * 0.95}" class="clef" font-size="${gap * 6.2}">𝄞</text>`;
  for (const p of placed) {
    if (p.bar) { s += `<line x1="${p.x}" x2="${p.x}" y1="${top}" y2="${y0}" class="bar"/>`; continue; }
    if (p.rest) {
      const X = p.x, m = top + 2 * gap;
      if (p.dur >= 3) s += `<rect x="${X - 8}" y="${top + gap}" width="16" height="${gap / 2}" class="rest-f"/>`;
      else if (p.dur >= 2) s += `<rect x="${X - 8}" y="${m - gap / 2}" width="16" height="${gap / 2}" class="rest-f"/>`;
      else if (p.dur >= 1) s += `<path d="M${X - 4} ${m - 17} L${X + 4} ${m - 7} Q${X - 4} ${m - 1} ${X + 5} ${m + 9} Q${X - 7} ${m + 5} ${X} ${m + 17}" class="rest"/>`;
      else s += `<circle cx="${X - 4}" cy="${m - 6}" r="3" class="rest-f"/><path d="M${X - 4} ${m - 5} Q${X + 2} ${m - 3} ${X + 5} ${m - 8} L${X - 1} ${m + 11}" class="rest"/>`;
      continue;
    }
    const n = NOTES[p.key], y = yOf(n.step), col = useColor ? n.color : '#1f2937';
    const filled = p.dur < 2, up = n.step < 6, rx = gap * 0.62, X = p.x;
    let g = `<g class="nt" id="${o.idPrefix || 'n'}${p.ni}" data-x="${X}">`;
    g += `<rect class="bg" x="${X - 17}" y="${top - 30}" width="34" height="${4 * gap + 64 + (o.names ? 26 : 0)}" rx="10"/>`;
    if (n.step <= 0) g += `<line x1="${X - 12}" x2="${X + 12}" y1="${yOf(0)}" y2="${yOf(0)}" class="sl"/>`;
    for (let L = 12; L <= n.step; L += 2) g += `<line x1="${X - 12}" x2="${X + 12}" y1="${yOf(L)}" y2="${yOf(L)}" class="sl"/>`;
    if (n.acc) g += `<text x="${X - 22}" y="${y + 5}" class="acc" fill="${col}">${n.acc}</text>`;
    g += `<ellipse cx="${X}" cy="${y}" rx="${rx}" ry="${gap * 0.45}" transform="rotate(-20 ${X} ${y})" fill="${filled ? col : '#fff'}" stroke="${col}" stroke-width="2.2"/>`;
    if (p.dur < 4) {
      const sx = up ? X + rx - 1 : X - rx + 1, sy2 = up ? y - gap * 3.3 : y + gap * 3.3;
      g += `<line x1="${sx}" x2="${sx}" y1="${y}" y2="${sy2}" stroke="${col}" stroke-width="2"/>`;
      const flags = p.dur <= 0.25 ? 2 : p.dur < 1 ? 1 : 0;
      for (let f = 0; f < flags; f++) {
        const fy = sy2 + (up ? f * 7 : -f * 7);
        g += up ? `<path d="M${sx} ${fy} q 11 8 8 20" fill="none" stroke="${col}" stroke-width="2.2"/>`
                : `<path d="M${sx} ${fy} q 11 -8 8 -20" fill="none" stroke="${col}" stroke-width="2.2"/>`;
      }
    }
    if ([0.75, 1.5, 3].includes(p.dur)) g += `<circle cx="${X + rx + 6}" cy="${y - (n.step % 2 === 0 ? gap / 2 - 2 : 0)}" r="2.4" fill="${col}"/>`;
    if (o.names) g += `<text x="${X}" y="${height - 8}" text-anchor="middle" class="nl" fill="${col}">${n.letter}</text>`;
    s += g + '</g>';
  }
  return s + '</svg>';
}

/* ---------------- Hmatový obrázek flétny (SVG) ---------------- */
function fingeringSVG(key, o = {}) {
  const f = NOTES[key].f, col = NOTES[key].color;
  const holesY = [64, 92, 124, 156, 200, 232, 264, 294];
  const hole = (x, y, r, v, label) => {
    let h = `<circle cx="${x}" cy="${y}" r="${r}" class="hole"/>`;
    if (v === 1) h = `<circle cx="${x}" cy="${y}" r="${r}" class="hole closed"/>`;
    if (v === 0.5) h += `<path d="M${x} ${y - r} A ${r} ${r} 0 0 0 ${x} ${y + r} Z" class="closed"/>`;
    return h + (label ? `<text x="${x + r + 16}" y="${y + 4}" class="hl">${label}</text>` : '');
  };
  let s = `<svg class="fing" viewBox="0 0 150 330" width="${150 * (o.scale || 1)}" height="${330 * (o.scale || 1)}" xmlns="http://www.w3.org/2000/svg">`;
  // tělo flétny
  s += `<rect x="58" y="6" width="34" height="46" rx="14" class="wood dark"/>`;
  s += `<rect x="56" y="30" width="38" height="294" rx="12" class="wood"/>`;
  s += `<rect x="67" y="38" width="16" height="7" rx="2" fill="#7c2d12"/>`;
  s += `<rect x="54" y="176" width="42" height="6" rx="3" class="wood dark"/>`;
  // palec – zezadu, kreslíme vlevo
  s += `<line x1="38" y1="${holesY[0]}" x2="56" y2="${holesY[0]}" stroke="#b45309" stroke-dasharray="3 3"/>`;
  s += hole(28, holesY[0], 11, f[0]);
  s += `<text x="28" y="${holesY[0] + 26}" text-anchor="middle" class="hl">palec</text>`;
  for (let i = 1; i <= 7; i++) s += hole(75, holesY[i], i >= 6 ? 9 : 11, f[i], String(i));
  // ruce
  s += `<text x="132" y="${(holesY[1] + holesY[3]) / 2 + 5}" class="hand">L</text>`;
  s += `<text x="132" y="${(holesY[4] + holesY[7]) / 2 + 5}" class="hand">P</text>`;
  s += `<path d="M124 ${holesY[1] - 10} v ${holesY[3] - holesY[1] + 20}" class="brace"/>`;
  s += `<path d="M124 ${holesY[4] - 10} v ${holesY[7] - holesY[4] + 20}" class="brace"/>`;
  s += `<rect x="0" y="0" width="6" height="330" fill="${col}" rx="3" opacity="0"/>`;
  return s + '</svg>';
}

/* ---------------- UI pomocníci ---------------- */
const app = document.getElementById('app');
function topbar(title, back = 'home') {
  return `<header class="topbar">
    <button class="btn round" data-go="${back}" aria-label="Zpět">←</button>
    <h1>${title}</h1>
    <div class="chips"><span class="chip">⭐ ${totalStars()}</span><span class="chip">🔥 ${currentStreak()}</span></div>
  </header>`;
}
function starsHTML(n, max = 3) { let s = ''; for (let i = 1; i <= max; i++) s += `<span class="${i <= n ? 'on' : 'off'}">★</span>`; return `<span class="stars">${s}</span>`; }

function confetti(host) {
  const colors = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('i'); c.className = 'confetti';
    c.style.left = Math.random() * 100 + '%'; c.style.background = pick(colors);
    c.style.animationDelay = Math.random() * 0.6 + 's'; c.style.animationDuration = 1.8 + Math.random() * 1.6 + 's';
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    host.appendChild(c);
  }
}

function showResult({ title, stars, text = '', res = null, buttons }) {
  const ov = document.createElement('div'); ov.className = 'overlay';
  let extra = '';
  if (res && res.gained > 0) extra += `<p class="gain">+${res.gained} ⭐ do sbírky</p>`;
  if (res && res.sticker) extra += `<div class="newsticker"><div class="big-emoji wiggle">${res.sticker[0]}</div>Nová nálepka: <b>${res.sticker[1]}</b>!</div>`;
  if (res && res.belt) extra += `<div class="newsticker"><span class="belt" style="background:${res.belt.color};border-color:${res.belt.border}"></span> Získala jsi <b>${res.belt.name}</b>! 🥋</div>`;
  ov.innerHTML = `<div class="modal pop">
    <div class="mascot-big">${stars >= 2 ? '🐦' : '🐣'}</div>
    <h2>${title}</h2>
    ${stars != null ? `<div class="stars-big">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${0.2 + i * 0.25}s">★</span>`).join('')}</div>` : ''}
    <p>${text}</p>${extra}
    <div class="row center">${buttons.map((b, i) => `<button class="btn ${i === 0 ? 'primary' : ''}" data-i="${i}">${b.label}</button>`).join('')}</div>
  </div>`;
  if (stars >= 1) { confetti(ov); Sound.success(); }
  document.body.appendChild(ov);
  ov.addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    ov.remove(); const fn = buttons[+b.dataset.i].fn; if (fn) fn();
  });
}

/* ---------------- Router ---------------- */
let current = null;
const PRACTICE = new Set(['lesson', 'song', 'game-note', 'quiz', 'tuner', 'metronome', 'chart']);
function go(name, params = {}) {
  if (current && current.unmount) current.unmount();
  Mic.stop();
  document.querySelectorAll('.overlay').forEach(o => o.remove());
  if (Cloud.enabled && !Cloud.user) name = 'login';
  else if (!S.name && name !== 'welcome') name = 'welcome';
  const scr = SCREENS[name](params) || {};
  scr.name = name; current = scr;
  app.innerHTML = scr.html;
  app.className = 'screen-' + name;
  if (scr.mount) scr.mount(app);
  window.scrollTo(0, 0);
}
app.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { Sound.ensure(); go(g.dataset.go, g.dataset.p ? JSON.parse(g.dataset.p) : {}); return; }
  const a = e.target.closest('[data-act]');
  if (a && current && current.on) current.on(a.dataset.act, a, e);
});
const P = obj => esc(JSON.stringify(obj));

// měření času cvičení
setInterval(() => {
  if (current && PRACTICE.has(current.name) && document.visibilityState === 'visible') {
    const k = dayKey(); S.practice[k] = (S.practice[k] || 0) + 1;
    if (S.practice[k] % 10 === 0) save();
  }
}, 1000);
window.addEventListener('beforeunload', save);

/* ---------------- Detekce: porovnání tónu ---------------- */
const HOLD_MS = 350;      // jak dlouho držet tón v „Zahraj tón“
const TUNE_TOL = 0.6;     // tolerance ladění v půltónech (flétny i děti bývají rozladěné)
// p = odečet z mikrofonu, target = MIDI zapsaného tónu. Vrací 'yes' | 'octave' | 'no' | 'none'.
const LOW_TIP = 'Skoro! Slyším ho o oktávu níž – půlpalec 👍 a trochu víc vzduchu 🌬️';
function matchNote(p, target) {
  if (!p || p.freq < 0) return 'none';
  const d = (p.writtenF != null ? p.writtenF : p.written) - target;
  if (Math.abs(d) <= TUNE_TOL) return 'yes';
  const d12 = d - 12 * Math.round(d / 12);
  // vysoké tóny s půlpalcem: tón o oktávu níž se neuzná, jinak by se je nenaučila
  if (Math.abs(d12) <= TUNE_TOL && d < 0 && target >= 78) return 'low';
  if (Math.abs(d12) <= TUNE_TOL) return S.settings.octaveTolerant ? 'yes' : 'octave';
  return 'no';
}
// malý ukazatel hlasitosti mikrofonu
const micLevelHTML = '<div class="miclevel" title="Mikrofon"><span>🎤</span><div><i></i></div></div>';
function showLevel(root, p) { const i = root.querySelector('.miclevel i'); if (i) { i.style.width = Math.round((p.level || 0) * 100) + '%'; i.classList.toggle('tone', p.freq > 0); } }

/* ---------------- Komponenta: Zahraj tón ---------------- */
function NoteGame(el, { targets, onDone, showHint = true }) {
  let lastMatch = 0, i = 0, mistakes = 0, hold = 0, lastT = 0, done = false, wrongHold = 0, counted = new Set(), cooldown = 0, hint = showHint;
  el.innerHTML = `<div class="game">
    <div class="dots" id="dots"></div>
    <div class="game-main">
      <div class="card target-card"><div id="tstaff"></div><div class="note-big" id="tname"></div></div>
      <div class="card fing-card" id="tfing"></div>
    </div>
    <div class="row center">
      <button class="btn" data-g="listen">🔊 Poslechnout</button>
      <button class="btn ghost" data-g="hint" id="hintbtn">👀 Ukázat hmat</button>
    </div>
    <div class="heard" id="heard">🎤 Zapínám mikrofon…</div>
    <div class="meter"><div class="meter-fill" id="mf"></div></div>
    ${micLevelHTML}
    <div class="row center"><button class="btn ghost small" data-g="manual">✅ Zahrála jsem to</button></div>
  </div>`;
  const $ = id => el.querySelector('#' + id);
  const setMeter = p => { $('mf').style.width = Math.min(100, p * 100) + '%'; };
  function show() {
    const k = targets[i], n = NOTES[k];
    $('dots').innerHTML = targets.map((_, j) => `<span class="dot ${j < i ? 'done' : j === i ? 'cur' : ''}"></span>`).join('');
    $('tstaff').innerHTML = staffSVG([{ key: k, dur: 1 }], { single: true, scale: 1.5, color: S.settings.colorNotes });
    $('tname').textContent = n.name; $('tname').style.color = n.color;
    $('tfing').innerHTML = fingeringSVG(k);
    $('tfing').classList.toggle('blur', !hint);
    $('hintbtn').classList.toggle('hidden', hint);
    hold = 0; wrongHold = 0; counted = new Set(); setMeter(0);
  }
  function success() {
    if (done) return;
    Sound.success(); cooldown = performance.now() + 1100;
    const card = el.querySelector('.target-card'); card.classList.add('flash');
    $('heard').innerHTML = `<b class="ok">${pick(PRAISE)}</b>`; setMeter(1);
    setTimeout(() => {
      if (done) return;
      card.classList.remove('flash'); i++;
      if (i >= targets.length) { done = true; Mic.onPitch = null; onDone(mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1, mistakes); }
      else show();
    }, 900);
  }
  el.onclick = e => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    const a = b.dataset.g;
    if (a === 'listen') Sound.note(targets[i], 1.2);
    if (a === 'hint') { hint = true; $('tfing').classList.remove('blur'); b.classList.add('hidden'); }
    if (a === 'manual' && performance.now() > cooldown) success();
  };
  show();
  Mic.start().then(ok => {
    if (done) return;
    if (!ok) { $('heard').innerHTML = '🙉 Mikrofon není dostupný – po zahrání klikni na „Zahrála jsem to“.'; return; }
    $('heard').textContent = '🎤 Poslouchám… zahraj tón!';
    Mic.onPitch = p => {
      if (done) return;
      const dt = lastT ? Math.min(100, p.t - lastT) : 16; lastT = p.t;
      if (p.t < cooldown) return;
      const tgt = NOTES[targets[i]];
      showLevel(el, p);
      const m = matchNote(p, tgt.midi);
      if (m === 'none') { if (p.t - lastMatch > 250) hold = Math.max(0, hold - dt); wrongHold = 0; setMeter(hold / HOLD_MS); return; }
      if (m === 'yes') {
        hold += dt; wrongHold = 0; lastMatch = p.t;
        $('heard').innerHTML = `Slyším <b style="color:${tgt.color}">${tgt.name}</b> ✨ drž ho…`;
        if (hold >= HOLD_MS) success();
      } else {
        hold = Math.max(0, hold - dt * 0.5); wrongHold += dt;
        $('heard').innerHTML = m === 'low' ? LOW_TIP : m === 'octave' ? 'Foukej jemněji 🌬️ – tón přeskočil o oktávu výš.'
          : `Slyším <b>${writtenName(p.written)}</b> – zkus <b style="color:${tgt.color}">${tgt.name}</b>`;
        if (wrongHold > 600 && !counted.has(p.written)) {
          counted.add(p.written); mistakes++;
          if (!hint) { hint = true; $('tfing').classList.remove('blur'); $('hintbtn').classList.add('hidden'); }
        }
      }
      setMeter(hold / HOLD_MS);
    };
  });
  return () => { done = true; Mic.onPitch = null; };
}

/* ---------------- Komponenta: Kvíz ---------------- */
function Quiz(el, { type, notes, rounds = 10, onDone }) {
  let r = 0, score = 0, locked = false, cur = null, prev = null;
  const qText = { staff: 'Jaká je to nota?', fingering: 'Který tón má tenhle hmat?', ear: 'Který tón slyšíš?' }[type];
  function next() {
    if (r >= rounds) { onDone(score >= rounds - 1 ? 3 : score >= rounds * 0.7 ? 2 : 1, score); return; }
    do { cur = pick(notes); } while (cur === prev && notes.length > 1);
    prev = cur; locked = false;
    const others = shuffle(notes.filter(k => k !== cur)).slice(0, 3);
    const opts = shuffle([cur, ...others]);
    const q = type === 'staff' ? staffSVG([{ key: cur, dur: 1 }], { single: true, scale: 1.7, color: false })
      : type === 'fingering' ? fingeringSVG(cur, { scale: 0.9 })
      : `<button class="btn huge" data-q="play">🔊 Přehrát znovu</button>`;
    el.innerHTML = `<div class="quiz">
      <div class="dots">${Array.from({ length: rounds }, (_, j) => `<span class="dot ${j < r ? 'done' : j === r ? 'cur' : ''}"></span>`).join('')}</div>
      <div class="card q-card">${q}</div>
      <p class="q-text">${qText}</p>
      <div class="answers">${opts.map(k => `<button class="ans" data-q="ans" data-k="${k}" style="--c:${NOTES[k].color}">${NOTES[k].name}</button>`).join('')}</div>
      <p class="score">Správně: ${score} / ${r}</p>
    </div>`;
    if (type === 'ear') setTimeout(() => Sound.note(cur, 1), 300);
  }
  el.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    if (b.dataset.q === 'play') { Sound.note(cur, 1); return; }
    if (locked) return; locked = true;
    const k = b.dataset.k;
    if (k === cur) { score++; b.classList.add('right'); Sound.note(cur, 0.5); }
    else {
      b.classList.add('wrong'); Sound.oops();
      el.querySelector(`[data-k="${cur}"]`).classList.add('right');
    }
    r++;
    setTimeout(next, k === cur ? 800 : 1600);
  };
  next();
  return () => { locked = true; };
}

/* ---------------- Komponenta: Přehrávač písničky ---------------- */
function SongPlayer(el, song, { onDone }) {
  const items = parseSong(song.notes);
  const notes = songNotes(items);
  let bpm = song.bpm, mode = null, idx = -1, timers = [], bus = null, mistakes = 0, manual = false;
  let lastMatch = 0, hold = 0, lastT = 0, needRelease = false, peak = 0, wrongHold = 0, wrongCounted = false, tempoState = null;
  const second = song.second ? songNotes(parseSong(song.second)) : null;
  let hard = !!song.sight;
  const staff = () => staffSVG(items, { names: S.settings.showNames && !hard, color: S.settings.colorNotes && !hard, idPrefix: 'sn', scale: 1.35 });
  el.innerHTML = `
    <div class="card song-head">
      <div class="row center wrap">
        ${song.sight ? '' : '<button class="btn" data-s="demo">🔊 Poslechnout</button>'}
        <button class="btn primary" data-s="wait">🐢 Hrát – počká na tebe</button>
        <button class="btn" data-s="tempo">🎵 Hrát v tempu</button>
        <button class="btn danger hidden" data-s="stop">⏹ Stop</button>
      </div>
      <label class="tempo">Tempo <input type="range" min="40" max="160" step="2" value="${bpm}" id="bpm"> <b id="bpmv">${bpm}</b></label>
      ${second ? '<label class="tempo"><input type="checkbox" id="duo"> 🎧 V tempu hraj druhý hlas (jen se sluchátky!)</label>' : ''}
      <label class="tempo ${song.sight ? 'hidden' : ''}"><input type="checkbox" id="hard" ${hard ? 'checked' : ''}> 🙈 Těžší: bez barev, názvů a hmatů</label>
    </div>
    <div class="play-area">
      <div class="card staff-scroll" id="scroll">${staff()}</div>
      <div class="card fing-side ${hard ? 'hidden' : ''}"><div id="cur-name" class="note-mid">👀</div><div id="cur-fing"></div></div>
    </div>
    <div class="heard" id="heard">${song.sight ? 'Prohlédni si noty, v duchu si je zahraj – a pak do toho! 👓' : 'Nejdřív si písničku poslechni 👂, pak ji zahraj!'}</div>
    ${micLevelHTML}
    <div class="countdown hidden" id="count"></div>`;
  const $ = id => el.querySelector('#' + id);
  const heard = h => { $('heard').innerHTML = h; };
  function setButtons() {
    el.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('hidden', (b.dataset.s === 'stop') !== !!mode));
  }
  function clearMarks() { el.querySelectorAll('.nt').forEach(n => n.classList.remove('cur', 'done', 'hit', 'miss')); }
  function setCur(i) {
    const old = el.querySelector('.nt.cur'); if (old) old.classList.remove('cur');
    idx = i;
    for (let j = 0; j < notes.length; j++) el.querySelector('#sn' + j).classList.toggle('done', j < i);
    if (i < 0 || i >= notes.length) { $('cur-name').textContent = '👀'; $('cur-fing').innerHTML = ''; return; }
    const node = el.querySelector('#sn' + i); node.classList.add('cur');
    const svgScale = 1.35;
    const n = NOTES[notes[i].key];
    $('cur-name').textContent = n.name; $('cur-name').style.color = n.color;
    $('cur-fing').innerHTML = fingeringSVG(notes[i].key, { scale: 0.75 });
    const sc = $('scroll'); const x = +node.dataset.x;
    sc.scrollTo({ left: Math.max(0, x * svgScale - sc.clientWidth / 3), behavior: 'smooth' });
  }
  function stopAll() {
    mode = null; manual = false;
    timers.forEach(clearTimeout); timers = [];
    if (bus) { bus.disconnect(); bus = null; }
    Sound.mutedUntil = 0; Mic.onPitch = null;
    $('count').classList.add('hidden');
    setButtons();
  }
  function playSecond(t0, spb, total) {
    for (const n of second || []) if (n.start < total) Sound.note(n.key, Math.min(n.dur, total - n.start) * spb * 0.92, t0 + n.start * spb, 0.1, bus);
  }
  function demo() {
    stopAll(); clearMarks(); mode = 'demo'; setButtons();
    const ctx = Sound.ensure(); bus = Sound.bus();
    const spb = 60 / bpm, t0 = ctx.currentTime + 0.3; let t = t0;
    playSecond(t0, spb, notes[notes.length - 1].start + notes[notes.length - 1].dur);
    notes.forEach((n, i) => {
      t = t0 + n.start * spb;
      Sound.note(n.key, n.dur * spb * 0.92, t, 0.25, bus);
      timers.push(setTimeout(() => setCur(i), (t - ctx.currentTime) * 1000));
      t += n.dur * spb;
    });
    heard('🔊 Poslouchej a sleduj noty…');
    timers.push(setTimeout(() => { setCur(-1); stopAll(); heard('Teď ty! Zkus „Hrát – počká na tebe“ 🐢'); }, (t - ctx.currentTime) * 1000 + 200));
  }
  async function startWait() {
    stopAll(); clearMarks(); mode = 'wait'; setButtons();
    mistakes = 0; hold = 0; needRelease = false; peak = 0; wrongCounted = false;
    setCur(0);
    const ok = await Mic.start();
    if (mode !== 'wait') return;
    if (!ok) { manual = true; heard('🙉 Mikrofon není dostupný. Po každém tónu klikni na notu (nebo zmáčkni mezerník).'); return; }
    heard('🎤 Hraj první tón! Počkám na tebe.');
    Mic.onPitch = waitPitch;
  }
  function waitPitch(p) {
    if (mode !== 'wait') return;
    const dt = lastT ? Math.min(100, p.t - lastT) : 16; lastT = p.t;
    const tgt = NOTES[notes[idx].key];
    showLevel(el, p);
    const m = matchNote(p, tgt.midi);
    if (needRelease) { // stejný tón znovu – čekáme na „dů“ (krátké zeslabení)
      if (m !== 'yes' || p.rms < peak * 0.7) { needRelease = false; peak = 0; hold = 0; }
      else return;
    }
    if (m === 'none') { if (p.t - lastMatch > 150) hold = 0; wrongHold = 0; return; }
    if (m === 'yes') {
      hold += dt; peak = Math.max(peak, p.rms); wrongHold = 0; lastMatch = p.t;
      if (hold >= 110) advance();
    } else {
      hold = 0; wrongHold += dt;
      heard(m === 'low' ? LOW_TIP : m === 'octave' ? 'Foukej jemněji 🌬️' : `Slyším <b>${writtenName(p.written)}</b> – teď má být <b style="color:${tgt.color}">${tgt.name}</b>`);
      if (wrongHold > 500 && !wrongCounted) { wrongCounted = true; mistakes++; el.querySelector('#sn' + idx).classList.add('miss'); }
    }
  }
  function advance() {
    el.querySelector('#sn' + idx).classList.add('hit');
    const prevMidi = NOTES[notes[idx].key].midi;
    idx++; hold = 0; wrongCounted = false;
    if (idx >= notes.length) { finish(mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1, mistakes === 0 ? 'Bez jediné chybičky!' : `Chybiček: ${mistakes}`); return; }
    needRelease = NOTES[notes[idx].key].midi === prevMidi;
    if (!needRelease) peak = 0;
    heard(idx % 4 === 0 ? `<b class="ok">${pick(PRAISE)}</b>` : $('heard').innerHTML);
    setCur(idx);
  }
  async function startTempo() {
    stopAll(); clearMarks(); mode = 'tempo'; setButtons();
    const ok = await Mic.start();
    if (mode !== 'tempo') return;
    if (!ok) { stopAll(); heard('🙉 Bez mikrofonu v tempu hrát nejde. Zkus „Poslechnout“.'); return; }
    const ctx = Sound.ensure(); bus = Sound.bus();
    const spb = 60 / bpm, beats = song.beats, lead = 0.5;
    const t0 = ctx.currentTime + lead + beats * spb;
    $('count').classList.remove('hidden');
    for (let b = 0; b < beats; b++) {
      Sound.click(ctx.currentTime + lead + b * spb, b === 0, bus);
      timers.push(setTimeout(() => { $('count').textContent = beats - b; }, (lead + b * spb) * 1000));
    }
    timers.push(setTimeout(() => $('count').classList.add('hidden'), (lead + beats * spb) * 1000));
    const starts = notes.map(n => n.start), last = notes[notes.length - 1], total = last.start + last.dur;
    for (let b = 0; b < Math.ceil(total); b++) Sound.click(t0 + b * spb, b % beats === 0, bus);
    if (second && $('duo').checked) playSecond(t0, spb, total);
    tempoState = { t0, spb, starts, total, okMs: notes.map(() => 0), cur: -1, hits: 0 };
    heard('🎵 Po odpočtu začni hrát!');
    Mic.onPitch = p => {
      if (mode !== 'tempo') return;
      const T = tempoState; const dt = lastT ? Math.min(100, p.t - lastT) : 16; lastT = p.t;
      const beat = (ctx.currentTime - T.t0) / T.spb;
      if (beat < 0) return;
      if (beat >= T.total) { judge(T.cur); finishTempo(); return; }
      let i = T.cur < 0 ? 0 : T.cur;
      while (i + 1 < notes.length && T.starts[i + 1] <= beat) i++;
      if (i !== T.cur) { if (T.cur >= 0) judge(T.cur); T.cur = i; setCur(i); }
      showLevel(el, p);
      if (matchNote(p, NOTES[notes[i].key].midi) === 'yes') T.okMs[i] += dt;
    };
  }
  function judge(i) {
    if (i < 0) return; const T = tempoState;
    const ok = T.okMs[i] >= 0.3 * notes[i].dur * T.spb * 1000;
    if (ok) T.hits++;
    el.querySelector('#sn' + i).classList.add(ok ? 'hit' : 'miss');
  }
  function finishTempo() {
    const ratio = tempoState.hits / notes.length;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.4 ? 1 : 0;
    finish(stars, `Trefila jsi ${tempoState.hits} z ${notes.length} tónů.`);
  }
  function finish(stars, text) {
    stopAll(); setCur(-1);
    onDone(stars, text);
  }
  el.querySelector('#hard').onchange = e => {
    stopAll(); hard = e.target.checked;
    $('scroll').innerHTML = staff(); setCur(-1);
    el.querySelector('.fing-side').classList.toggle('hidden', hard);
    heard(hard ? '🙈 Teď jen podle not. To dáš!' : 'Nápověda je zpátky. 👀');
  };
  el.querySelector('#bpm').oninput = e => { bpm = +e.target.value; $('bpmv').textContent = bpm; };
  el.onclick = e => {
    const b = e.target.closest('[data-s]');
    if (b) { Sound.ensure(); ({ demo, wait: startWait, tempo: startTempo, stop: () => { stopAll(); clearMarks(); setCur(-1); heard('Zastaveno.'); } })[b.dataset.s](); return; }
    if (manual && mode === 'wait' && e.target.closest('#scroll')) advance();
  };
  const key = e => { if (e.code === 'Space' && manual && mode === 'wait') { e.preventDefault(); advance(); } };
  window.addEventListener('keydown', key);
  setButtons();
  return () => { stopAll(); window.removeEventListener('keydown', key); };
}

/* ---------------- Komponenta: Dlouhý tón (rovnost tónu) ---------------- */
function LongTone(el, { notes, secs, onDone }) {
  let i = 0, held = 0, lastT = 0, lastOk = 0, pts = [], done = false, pause = 0, scores = [];
  el.innerHTML = `<div class="game">
    <div class="dots" id="dots"></div>
    <div class="game-main"><div class="card target-card"><div id="tstaff"></div><div class="note-big" id="tname"></div></div>
    <div class="card fing-card" id="tfing"></div></div>
    <div class="card"><svg class="trace" viewBox="0 0 600 130" preserveAspectRatio="none"><rect class="zone" x="0" y="45" width="600" height="40"/><line class="mid" x1="0" x2="600" y1="65" y2="65"/><polyline id="tr" points=""/></svg></div>
    <div class="heard" id="heard">🎤 Zapínám mikrofon…</div>
    <div class="meter"><div class="meter-fill" id="mf"></div></div>${micLevelHTML}
    <div class="row center"><button class="btn ghost small" data-g="skip">Přeskočit tón ⏭</button></div></div>`;
  const $ = id => el.querySelector('#' + id);
  const show = () => {
    const k = notes[i], n = NOTES[k];
    $('dots').innerHTML = notes.map((_, j) => `<span class="dot ${j < i ? 'done' : j === i ? 'cur' : ''}"></span>`).join('');
    $('tstaff').innerHTML = staffSVG([{ key: k, dur: 4 }], { single: true, scale: 1.5, color: S.settings.colorNotes });
    $('tname').textContent = n.name; $('tname').style.color = n.color; $('tfing').innerHTML = fingeringSVG(k);
    reset();
  };
  const reset = () => { held = 0; pts = []; $('tr').setAttribute('points', ''); $('mf').style.width = '0%'; };
  const advance = score => {
    scores.push(score); i++;
    if (i >= notes.length) { done = true; Mic.onPitch = null; onDone(Math.max(1, Math.round(sum(scores) / scores.length)), `Nejrovnější tóny: ${scores.filter(x => x === 3).length} z ${notes.length}`); }
    else show();
  };
  el.onclick = e => { if (e.target.closest('[data-g="skip"]') && !done && performance.now() > pause) advance(1); };
  show();
  Mic.start().then(ok => {
    if (done) return;
    if (!ok) { $('heard').innerHTML = '🙉 Bez mikrofonu rovnost tónu nezměřím. Drž tón a počítej v duchu, pak dej „Přeskočit“.'; return; }
    $('heard').textContent = `🎤 Nadechni se a drž tón ${secs} vteřiny nebo déle.`;
    Mic.onPitch = p => {
      const dt = lastT ? Math.min(100, p.t - lastT) : 16; lastT = p.t;
      if (done || p.t < pause) return;
      showLevel(el, p);
      const m = matchNote(p, NOTES[notes[i]].midi);
      if (m !== 'yes') {
        if (held && p.t - lastOk > 250) { $('heard').innerHTML = held > 1000 ? `Vydržela jsi ${(held / 1000).toFixed(1)} s. Nádech a znovu! 🎈` : '🎤 Zkus to znovu, klidně.'; reset(); }
        else if (m !== 'none' && !held) $('heard').innerHTML = m === 'low' ? LOW_TIP : m === 'octave' ? 'Foukej jemněji 🌬️' : `Slyším <b>${writtenName(p.written)}</b>`;
        return;
      }
      held += dt; lastOk = p.t;
      const d = p.writtenF - NOTES[notes[i]].midi;
      if (held > 300) pts.push((d - 12 * Math.round(d / 12)) * 100);      // nasazení tónu se nepočítá
      const step = Math.max(1, Math.ceil(pts.length / 200)), avg = pts.length ? sum(pts) / pts.length : 0;
      $('tr').setAttribute('points', pts.filter((_, j) => j % step === 0).map((c, j, a) => `${(j / Math.max(1, a.length - 1) * 600 * Math.min(1, held / (secs * 1000))).toFixed(1)},${Math.max(4, Math.min(126, 65 - (c - avg) * 1.6)).toFixed(1)}`).join(' '));
      $('mf').style.width = Math.min(100, held / secs / 10) + '%';
      $('heard').textContent = `〰️ ${(held / 1000).toFixed(1)} s – drž rovně…`;
      if (held >= secs * 1000) {
        const sc = toneScore(pts); pause = p.t + 1800; Sound.success();
        $('heard').innerHTML = `<b class="ok">${['', 'Vydržela jsi to! Příště zkus rovnější dech.', 'Hezky rovný tón!', 'Úplně rovná čára! ✨'][sc]}</b>`;
        setTimeout(() => { if (!done) advance(sc); }, 1700);
      }
    };
  });
  return () => { done = true; Mic.onPitch = null; };
}
// rovnost tónu: směrodatná odchylka v centech
function toneScore(pts) {
  const a = sum(pts) / pts.length, sd = Math.sqrt(sum(pts.map(x => (x - a) ** 2)) / pts.length);
  return sd <= 9 ? 3 : sd <= 18 ? 2 : 1;
}

/* ---------------- Komponenta: Artikulace (staccato / legato) ---------------- */
// Měří hlasitost: tón „zní“ nad 35 % špičky, „ticho“ je pod 20 %.
function articTracker() {
  let peak = 0, on = false, t0 = 0;
  return p => {
    peak = Math.max(peak * 0.9985, p.rms);
    if (!on && p.rms > peak * 0.35 && p.freq > 0) { on = true; t0 = p.t; return { start: true }; }
    if (on && p.rms < peak * 0.2) { on = false; return { end: true, ms: p.t - t0 }; }
    return null;
  };
}
function Artic(el, { style, notes, onDone }) {
  const stac = style === 'staccato', NEED = 8;
  const seq = stac ? Array(NEED).fill(notes[0]) : notes;
  let done = false, i = 0, good = 0, breaks = 0, hold = 0, lastT = 0, playing = false, right = false, track = articTracker();
  el.innerHTML = `<div class="game">
    <div class="card staff-scroll">${staffSVG(seq.map(key => ({ key, dur: stac ? 0.5 : 1 })), { names: S.settings.showNames, color: S.settings.colorNotes, idPrefix: 'ar', scale: 1.35 })}</div>
    <p class="tip">💡 ${stac ? 'Hraj krátce a odděleně: „dyt – dyt – dyt“. Mezi tóny musí být ticho.' : 'Nasaď jazykem jen první tón a pak měň jen prsty. Vzduch nesmí přestat!'}</p>
    <div class="heard" id="heard">🎤 Zapínám mikrofon…</div>${micLevelHTML}
    <div class="row center"><button class="btn ghost small" data-g="skip">✅ Zahrála jsem to</button></div></div>`;
  const say = h => { el.querySelector('#heard').innerHTML = h; };
  const mark = (j, c) => { const n = el.querySelector('#ar' + j); if (n) n.classList.add(c); };
  const clear = () => el.querySelectorAll('.nt').forEach(n => n.classList.remove('hit', 'miss', 'cur'));
  const end = (st, tx) => { if (done) return; done = true; Mic.onPitch = null; Sound.success(); setTimeout(() => onDone(st, tx), 700); };
  el.onclick = e => { if (e.target.closest('[data-g="skip"]')) end(1, 'Hotovo!'); };
  mark(0, 'cur');
  Mic.start().then(ok => {
    if (done) return;
    if (!ok) { say('🙉 Mikrofon není dostupný – zahraj cvičení a klikni na „Zahrála jsem to“.'); return; }
    say(stac ? `🎤 Zahraj ${NEED} krátkých tónů.` : '🎤 Zahraj celou řadu jedním dechem.');
    Mic.onPitch = p => {
      if (done) return;
      const dt = lastT ? Math.min(100, p.t - lastT) : 16; lastT = p.t;
      showLevel(el, p);
      const ev = track(p), m = matchNote(p, NOTES[seq[i]].midi);
      if (stac) {
        if (ev && ev.start) right = false;
        if (m === 'yes') right = true;
        if (ev && ev.end && ev.ms > 40) {
          if (!right) { say(`Teď má být <b>${NOTES[seq[i]].name}</b>.`); return; }
          const okLen = ev.ms <= 350; if (okLen) good++;
          mark(i, okLen ? 'hit' : 'miss'); i++;
          say(okLen ? '🐇 Hop! Krátké a jasné.' : '🐌 Tenhle byl dlouhý. Zkus „dyt“!');
          if (i >= NEED) end(good >= 7 ? 3 : good >= 5 ? 2 : 1, `Krátkých tónů: ${good} z ${NEED}`);
          else mark(i, 'cur');
        }
        return;
      }
      if (ev && ev.end && playing) { breaks++; say('✂️ Vzduch se přerušil – hraj dál, zkus to vázaně.'); }
      if (m === 'yes') { hold += dt; if (hold >= 90) { playing = true; hold = 0; mark(i, 'hit'); i++; if (i >= seq.length) { clear(); end(breaks === 0 ? 3 : breaks <= 2 ? 2 : 1, breaks ? `Přerušení: ${breaks}` : 'Celé jedním dechem!'); } else mark(i, 'cur'); } }
      else hold = 0;
    };
  });
  return () => { done = true; Mic.onPitch = null; };
}

/* ---------------- Čtení z listu: náhodná melodie ---------------- */
const SIGHT = [null,
  { keys: ['g1', 'a1', 'h1', 'c2', 'd2'], home: 'g1', bpm: 66, rh: [[1, 1, 1, 1], [1, 1, 2], [2, 1, 1], [2, 2]], leap: 0 },
  { keys: ['d1', 'e1', 'fis1', 'g1', 'a1', 'h1', 'c2', 'd2', 'e2'], home: 'g1', bpm: 72, rh: [[1, 1, 1, 1], [0.5, 0.5, 1, 1, 1], [1, 1, 0.5, 0.5, 1], [1.5, 0.5, 2], [1, 1, 1, -1]], leap: 0.25 },
  { keys: ['d1', 'e1', 'fis1', 'g1', 'a1', 'h1', 'cis2', 'd2', 'e2', 'fis2', 'g2', 'a2'], home: 'd2', bpm: 80, rh: [[0.5, 0.5, 0.5, 0.5, 1, 1], [1.5, 0.5, 0.5, 0.5, 1], [0.5, 0.25, 0.25, 0.5, 0.5, 1, -1], [1, 0.5, 0.5, 1.5, 0.5]], leap: 0.4 }];
function sightSong(level) {
  const L = SIGHT[level], bars = [], hi = L.home; let i = L.keys.indexOf(hi), dir = 1;
  for (let b = 0; b < 4; b++) {
    const last = b === 3, r = last ? [1, 1, 2] : pick(L.rh);
    bars.push(r.map((d, j) => {
      if (d < 0) return 'r:' + -d;
      if (last && j === 2) return hi + ':2';
      const k = L.keys[i];
      if (Math.random() < 0.35) dir = -dir;
      const st = Math.random() < L.leap ? 2 : 1;
      if (i + dir * st < 0 || i + dir * st >= L.keys.length) dir = -dir;
      i += dir * st;
      return k + ':' + d;
    }).join(' '));
  }
  return { id: 'sight', title: 'Čtení z listu', emoji: '👓', bpm: L.bpm, beats: 4, level, sight: true, notes: bars.join(' | ') };
}

/* ---------------- Obrazovky ---------------- */
const SCREENS = {
  login() {
    const errText = c => ({
      'auth/invalid-credential': 'Špatný e-mail nebo heslo.', 'auth/wrong-password': 'Špatné heslo.',
      'auth/user-not-found': 'Takový účet neexistuje.', 'auth/invalid-email': 'E-mail není správně napsaný.',
      'auth/too-many-requests': 'Moc pokusů. Zkus to za chvilku znovu.', 'auth/network-request-failed': 'Chybí internet. 📶',
      'auth/missing-password': 'Napiš heslo.', 'load': 'Nepodařilo se připojit. Zkontroluj internet a obnov stránku.',
    }[c] || 'Přihlášení se nepovedlo (' + c + ').');
    let busy = false;
    const err = t => { app.querySelector('#err').textContent = t; };
    return {
      html: `<div class="welcome login">
        <div class="mascot-big bounce">🐦</div>
        <h1>Flétnička 🔒</h1>
        <p>Přihlas se – e-mail a heslo ti řeknou rodiče. 😉</p>
        <input id="em" class="input" type="email" placeholder="E-mail" autocomplete="username" value="${esc(localStorage.getItem('fletnicka-email') || '')}">
        <input id="pw" class="input" type="password" placeholder="Heslo" autocomplete="current-password">
        <button class="btn primary huge" data-act="login">Přihlásit 🔑</button>
        <p id="err" class="err">${Cloud.loadError ? errText('load') : ''}</p>
        <button class="btn ghost small" data-act="reset">Zapomenuté heslo</button>
      </div>`,
      mount(r) {
        const f = r.querySelector('#em').value ? '#pw' : '#em'; r.querySelector(f).focus();
        r.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') this.on('login'); }));
      },
      async on(a) {
        const em = app.querySelector('#em').value.trim(), pw = app.querySelector('#pw').value;
        if (!Cloud.signIn) { err(errText('load')); return; }
        if (a === 'login' && !busy) {
          if (!em) { err('Napiš e-mail.'); return; }
          busy = true; err('Přihlašuji…');
          try { localStorage.setItem('fletnicka-email', em); await Cloud.signIn(em, pw); }
          catch (e) { err(errText(e.code)); busy = false; }
        }
        if (a === 'reset') {
          if (!em) { err('Nejdřív napiš e-mail, pošlu na něj odkaz.'); return; }
          try { await Cloud.resetPassword(em); err('Odkaz na nové heslo je na cestě do e-mailu. ✉️'); }
          catch (e) { err(errText(e.code)); }
        }
      },
    };
  },

  welcome() {
    return {
      html: `<div class="welcome">
        <div class="mascot-big bounce">🐦</div>
        <h1>Ahoj! Já jsem sýkorka Fífa.</h1>
        <p>Naučím tě hrát na <b>zobcovou flétnu</b>. Jak se jmenuješ?</p>
        <input id="nm" class="input" maxlength="20" placeholder="Tvoje jméno" autofocus>
        <button class="btn primary huge" data-act="start">Začínáme! 🎶</button>
      </div>`,
      mount(r) { r.querySelector('#nm').addEventListener('keydown', e => { if (e.key === 'Enter') this.on('start'); }); },
      on(a) {
        if (a !== 'start') return;
        const v = app.querySelector('#nm').value.trim();
        if (!v) { app.querySelector('#nm').focus(); return; }
        S.name = v; touchSettings(); save(); Sound.ensure(); go('home');
      },
    };
  },

  home() {
    const stars = totalStars(), belt = beltFor(stars), nb = nextBelt(stars);
    const mins = Math.floor(todaySeconds() / 60), goal = S.settings.dailyGoal;
    const pct = Math.min(1, mins / goal);
    const ni = nextLessonIndex(), nl = LESSONS[ni];
    const allDone = LESSONS.every(l => S.lessons[l.id]);
    const greet = mins >= goal ? `Dnešní cíl splněn! Jsi šikulka, ${esc(S.name)}! 🎉`
      : currentStreak() > 1 ? `Hraješ už ${currentStreak()} dní v řadě! Pokračuj! 🔥`
      : pick([`Ahoj ${esc(S.name)}! Zahrajeme si?`, `Ahoj ${esc(S.name)}! Flétna se těší. 🎶`, `Vítej zpátky, ${esc(S.name)}!`]);
    return {
      html: `<div class="home">
        <div class="hello">
          <div class="mascot bounce">🐦</div>
          <div class="bubble">${greet}</div>
        </div>
        <div class="stats">
          <div class="stat card"><div class="ring" style="--p:${pct}"><span>${mins}<small>/${goal} min</small></span></div><div>Dnešní cvičení</div></div>
          <div class="stat card"><div class="stat-big">⭐ ${stars}</div><div>hvězdiček</div></div>
          <div class="stat card"><div class="stat-big">🔥 ${currentStreak()}</div><div>dní v řadě</div></div>
          <div class="stat card" data-go="stickers"><span class="belt" style="background:${belt.color};border-color:${belt.border}"></span><div><b>${belt.name}</b></div><small>${nb ? `další za ${nb.min - stars} ⭐` : 'Mistryně flétny!'}</small></div>
        </div>
        <button class="btn primary huge continue" data-go="lesson" data-p='${P({ i: ni })}'>
          ${allDone ? '🏆 Všechny lekce hotové! Zopakuj si poslední' : `▶ Pokračovat: ${nl.emoji} ${esc(nl.title)}`}
        </button>
        <div class="tiles">
          <button class="tile t1" data-go="path"><span>🗺️</span>Cesta</button>
          <button class="tile t2" data-go="songs"><span>🎵</span>Písničky</button>
          <button class="tile t3" data-go="chart"><span>🖐️</span>Hmatník</button>
          <button class="tile t4" data-go="games"><span>🎮</span>Hry</button>
          <button class="tile t5" data-go="tuner"><span>🎯</span>Ladička</button>
          <button class="tile t6" data-go="metronome"><span>🥁</span>Metronom</button>
          <button class="tile t7" data-go="stickers"><span>🦄</span>Nálepky</button>
          <button class="tile t8" data-go="settings"><span>👨‍👩‍👧</span>Pro rodiče</button>
        </div>
      </div>`,
    };
  },

  path() {
    const nli = nextLessonIndex();
    const html = LESSONS.map((l, i) => {
      const st = S.lessons[l.id] || 0, un = lessonUnlocked(i), cur = i === nli && !st;
      const off = Math.round(Math.sin(i * 0.9) * 90);
      const kind = { info: 'Povídání', note: 'Nový tón', song: 'Písnička', quiz: 'Kvíz', long: 'Trénink tónu', artic: 'Technika', sight: 'Čtení z listu' }[l.type];
      return `<div class="pnode" style="transform:translateX(${off}px)">
        <button class="pbtn ${st ? 'done' : ''} ${cur ? 'cur' : ''} ${un ? '' : 'locked'}" ${un ? `data-go="lesson" data-p='${P({ i })}'` : 'disabled'}>
          ${un ? l.emoji : '🔒'}
        </button>
        <div class="plabel"><small>${i + 1}. ${kind}</small><b>${esc(l.title)}</b>${st ? starsHTML(st) : ''}</div>
      </div>`;
    }).join('');
    return { html: topbar('Cesta') + `<div class="path">${html}<div class="pend">🏆</div></div>`,
      mount(r) { const c = r.querySelector('.pbtn.cur'); if (c) setTimeout(() => c.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100); } };
  },

  lesson({ i }) {
    const l = LESSONS[i];
    let cleanup = null;
    const finish = (stars, text, kindAward = ['lessons', l.id]) => {
      const res = award('lessons', l.id, stars);
      if (l.type === 'song') { const r2 = award('songs', l.song, stars); res.gained += r2.gained; res.sticker = res.sticker || r2.sticker; res.belt = res.belt || r2.belt; }
      const hasNext = i + 1 < LESSONS.length;
      showResult({ title: stars >= 3 ? 'Výborně!' : stars >= 1 ? 'Hotovo!' : 'Skoro!', stars, text, res,
        buttons: [
          ...(hasNext && stars > 0 ? [{ label: 'Další lekce ▶', fn: () => go('lesson', { i: i + 1 }) }] : []),
          { label: 'Znovu 🔁', fn: () => go('lesson', { i }) },
          { label: 'Cesta 🗺️', fn: () => go('path') },
        ] });
    };
    const body = `<div id="lbody"></div>`;
    return {
      html: topbar(`${l.emoji} ${esc(l.title)}`, 'path') + body,
      mount(r) {
        const host = r.querySelector('#lbody');
        if (l.type === 'info') {
          let p = 0;
          const draw = () => {
            const pg = l.pages[p];
            host.innerHTML = `<div class="card info pop" key="${p}">
              <div class="big-emoji">${pg.e}</div><h2>${pg.t}</h2><p>${pg.p}</p>
              <div class="dots">${l.pages.map((_, j) => `<span class="dot ${j < p ? 'done' : j === p ? 'cur' : ''}"></span>`).join('')}</div>
              <div class="row center">${p > 0 ? '<button class="btn" data-act="prev">◀ Zpět</button>' : ''}
              <button class="btn primary" data-act="next">${p < l.pages.length - 1 ? 'Dál ▶' : 'Rozumím! ✅'}</button></div></div>`;
          };
          this.on = a => { if (a === 'prev') { p--; draw(); } if (a === 'next') { if (p < l.pages.length - 1) { p++; draw(); } else finish(3, 'Teď už víš, jak na to.'); } };
          draw();
        } else if (l.type === 'note') {
          const n = NOTES[l.note];
          host.innerHTML = `<div class="card intro pop">
            <h2>Nový tón: <span style="color:${n.color}">${n.name}</span></h2>
            <div class="intro-grid">
              <div>${staffSVG([{ key: l.note, dur: 1 }], { single: true, scale: 1.8, color: S.settings.colorNotes })}<p class="caption">Takhle vypadá v notách</p></div>
              <div>${fingeringSVG(l.note, { scale: 1.1 })}<p class="caption">Černé dírky zakryj</p></div>
            </div>
            <p class="tip">💡 ${n.tip}</p>
            <div class="row center"><button class="btn" data-act="listen">🔊 Poslechnout</button><button class="btn primary" data-act="play">Jdu to zkusit! 🎤</button></div>
          </div>`;
          this.on = a => {
            if (a === 'listen') Sound.note(l.note, 1.3);
            if (a === 'play') {
              const known = learnedNotes().filter(k => k !== l.note);
              const others = shuffle(known).slice(0, 2);
              const targets = [l.note, l.note, l.note, ...shuffle([l.note, ...others])];
              cleanup = NoteGame(host, { targets, onDone: (s, m) => finish(s, m === 0 ? 'Všechno napoprvé!' : `Chybiček: ${m}`) });
            }
          };
        } else if (l.type === 'song') {
          const song = SONGS.find(s => s.id === l.song);
          host.innerHTML = `<div class="card song-intro"><h2>${song.emoji} ${esc(song.title)}</h2><p>Tóny v písničce: ${[...new Set(songNotes(parseSong(song.notes)).map(x => x.key))].sort((a, b) => NOTES[a].midi - NOTES[b].midi).map(k => `<span class="pill" style="--c:${NOTES[k].color}">${NOTES[k].name}</span>`).join(' ')}</p></div><div id="sp"></div>`;
          cleanup = SongPlayer(host.querySelector('#sp'), song, { onDone: (s, t) => finish(s, t) });
        } else if (l.type === 'long') {
          cleanup = LongTone(host, { notes: l.notes, secs: l.secs, onDone: finish });
        } else if (l.type === 'artic') {
          cleanup = Artic(host, { style: l.style, notes: l.notes, onDone: finish });
        } else if (l.type === 'sight') {
          cleanup = SongPlayer(host, sightSong(l.level), { onDone: (s, t) => finish(s, t) });
        } else if (l.type === 'quiz') {
          cleanup = Quiz(host, { type: l.quiz, notes: l.notes, onDone: (s, sc) => finish(s, `Správně ${sc} z 10.`) });
        }
      },
      unmount() { if (cleanup) cleanup(); },
    };
  },

  songs() {
    return {
      html: topbar('Písničky') + [['carol', '🎄 Vánoční koledy'], ['folk', '🌾 Lidové písničky'], ['classic', '🎻 Klasika'], ['duet', '👯 Dueta'], [undefined, '🎶 Další písničky'], ['scale', '🪜 Stupnice a cvičení']].map(([cat, h]) => `<h2 class="sec">${h}</h2><div class="list">${SONGS.filter(s => s.cat === cat).map(s => {
        const ks = [...new Set(songNotes(parseSong(s.notes)).map(x => x.key))].sort((a, b) => NOTES[a].midi - NOTES[b].midi);
        return `<button class="card song-row" data-go="song" data-p='${P({ id: s.id })}'>
          <span class="song-emoji">${s.emoji}</span>
          <span class="song-info"><b>${esc(s.title)}</b><span>${ks.map(k => `<span class="pill" style="--c:${NOTES[k].color}">${NOTES[k].name}</span>`).join(' ')}</span></span>
          <span class="lvl">${'🎵'.repeat(s.level)}</span>
          ${starsHTML(S.songs[s.id] || 0)}
        </button>`;
      }).join('')}</div>`).join(''),
    };
  },

  song({ id }) {
    const song = SONGS.find(s => s.id === id);
    let cleanup;
    return {
      html: topbar(`${song.emoji} ${esc(song.title)}`, 'songs') + '<div id="sp"></div>',
      mount(r) {
        cleanup = SongPlayer(r.querySelector('#sp'), song, { onDone: (stars, text) => {
          const res = stars > 0 ? award('songs', id, stars) : null;
          showResult({ title: stars >= 3 ? 'Paráda!' : stars >= 1 ? 'Hezky!' : 'Zkus to ještě jednou', stars, text, res,
            buttons: [{ label: 'Znovu 🔁', fn: () => go('song', { id }) }, { label: 'Písničky 🎵', fn: () => go('songs') }] });
        } });
      },
      unmount() { if (cleanup) cleanup(); },
    };
  },

  chart({ k = 'h1' } = {}) {
    let sel = k, checking = false;
    const draw = r => {
      const n = NOTES[sel];
      r.querySelector('#ch').innerHTML = `
        <div class="chart-grid">
          <div class="card chart-fing">${fingeringSVG(sel, { scale: 1.25 })}</div>
          <div class="card chart-info">
            <div class="note-huge" style="color:${n.color}">${n.name}</div>
            ${staffSVG([{ key: sel, dur: 1 }], { single: true, scale: 1.6, color: S.settings.colorNotes })}
            <p class="tip">💡 ${n.tip}</p>
            <div class="row center"><button class="btn primary" data-act="listen">🔊 Poslechnout</button>
            <button class="btn" data-act="check">${checking ? '⏹ Přestat poslouchat' : '🎤 Zkontroluj mě'}</button></div>
            <div class="heard" id="heard">${checking ? '🎤 Poslouchám…' : ''}</div>
          </div>
        </div>`;
      r.querySelectorAll('.nbtn').forEach(b => b.classList.toggle('sel', b.dataset.k === sel));
    };
    return {
      html: topbar('Hmatník') + `<div class="note-row">${NOTE_ORDER.map(k => `<button class="nbtn" data-act="sel" data-k="${k}" style="--c:${NOTES[k].color}">${NOTES[k].name}</button>`).join('')}</div><div id="ch"></div>`,
      mount(r) { draw(r); },
      on(a, el) {
        if (a === 'sel') { sel = el.dataset.k; draw(app); Sound.note(sel, 0.8); }
        if (a === 'listen') Sound.note(sel, 1.3);
        if (a === 'check') {
          checking = !checking; draw(app);
          if (!checking) { Mic.stop(); return; }
          Mic.start().then(ok => {
            const h = () => app.querySelector('#heard');
            if (!ok) { h().textContent = '🙉 Mikrofon není dostupný.'; checking = false; return; }
            Mic.onPitch = p => {
              if (!h()) return;
              const m = matchNote(p, NOTES[sel].midi);
              if (m === 'none') { h().innerHTML = '🎤 Poslouchám…'; return; }
              h().innerHTML = m === 'yes' ? `✅ <b class="ok">Správně! To je ${NOTES[sel].name}</b>` : m === 'low' ? LOW_TIP : m === 'octave' ? '🌬️ Foukej jemněji' : `Slyším <b>${writtenName(p.written)}</b> ❌`;
            };
          });
        }
      },
    };
  },

  games() {
    const ln = learnedNotes();
    return {
      html: topbar('Hry') + `<p class="center muted">Hrajeme s tóny, které už znáš: ${ln.map(k => `<span class="pill" style="--c:${NOTES[k].color}">${NOTES[k].name}</span>`).join(' ')}</p>
      <div class="tiles games">
        <button class="tile t1" data-go="game-note"><span>🎤</span>Zahraj tón<small>Uvidíš notu – zahraj ji na flétnu</small></button>
        <button class="tile t2" data-go="quiz" data-p='${P({ type: 'staff' })}'><span>🎼</span>Poznej notu<small>Jak se jmenuje nota?</small></button>
        <button class="tile t3" data-go="quiz" data-p='${P({ type: 'fingering' })}'><span>🖐️</span>Poznej hmat<small>Který tón má tenhle hmat?</small></button>
        <button class="tile t4" data-go="quiz" data-p='${P({ type: 'ear' })}'><span>👂</span>Co slyšíš?<small>Poznej tón podle sluchu</small></button>
        <button class="tile t5" data-go="game-long"><span>🌬️</span>Dlouhý tón<small>Udrž rovnou čáru</small></button>
        ${[1, 2, 3].map(n => `<button class="tile t${5 + n}" data-go="sight" data-p='${P({ level: n })}'><span>👓</span>Čtení z listu ${n}<small>${['', 'Lehké: g¹ až d²', 'Střední: s osminkami', 'Těžké: až do a²'][n]}</small></button>`).join('')}
      </div>`,
    };
  },

  sight({ level }) {
    let cleanup;
    return {
      html: topbar('👓 Čtení z listu', 'games') + '<div id="g"></div>',
      mount(r) {
        cleanup = SongPlayer(r.querySelector('#g'), sightSong(level), { onDone: (s, t) => {
          const res = s > 0 ? award('bonus', null, s) : null;
          showResult({ title: s >= 3 ? 'Paráda!' : 'Hotovo!', stars: s, text: t, res,
            buttons: [{ label: 'Nová melodie 🎲', fn: () => go('sight', { level }) }, { label: 'Hry 🎮', fn: () => go('games') }] });
        } });
      },
      unmount() { if (cleanup) cleanup(); },
    };
  },

  'game-long'() {
    let cleanup;
    return {
      html: topbar('🌬️ Dlouhý tón', 'games') + '<div id="g"></div>',
      mount(r) {
        cleanup = LongTone(r.querySelector('#g'), { notes: shuffle(learnedNotes()).slice(0, 3), secs: 5, onDone: (s, t) => {
          const res = award('bonus', null, s);
          showResult({ title: pick(PRAISE), stars: s, text: t, res,
            buttons: [{ label: 'Znovu 🔁', fn: () => go('game-long') }, { label: 'Hry 🎮', fn: () => go('games') }] });
        } });
      },
      unmount() { if (cleanup) cleanup(); },
    };
  },

  'game-note'() {
    let cleanup;
    const ln = learnedNotes();
    const targets = []; let last = null;
    for (let i = 0; i < 8; i++) { let k; do { k = pick(ln); } while (k === last); targets.push(k); last = k; }
    return {
      html: topbar('🎤 Zahraj tón', 'games') + '<div id="g"></div>',
      mount(r) {
        cleanup = NoteGame(r.querySelector('#g'), { targets, showHint: false, onDone: (s, m) => {
          const res = award('bonus', null, s);
          showResult({ title: pick(PRAISE), stars: s, text: m === 0 ? 'Všechno napoprvé!' : `Chybiček: ${m}`, res,
            buttons: [{ label: 'Znovu 🔁', fn: () => go('game-note') }, { label: 'Hry 🎮', fn: () => go('games') }] });
        } });
      },
      unmount() { if (cleanup) cleanup(); },
    };
  },

  quiz({ type }) {
    let cleanup;
    const title = { staff: '🎼 Poznej notu', fingering: '🖐️ Poznej hmat', ear: '👂 Co slyšíš?' }[type];
    let notes = learnedNotes();
    if (type === 'ear' && notes.length > 5) notes = shuffle(notes).slice(0, 5);
    return {
      html: topbar(title, 'games') + '<div id="q"></div>',
      mount(r) {
        cleanup = Quiz(r.querySelector('#q'), { type, notes, onDone: (s, sc) => {
          const res = award('bonus', null, s);
          showResult({ title: sc >= 9 ? 'Výborně!' : 'Hotovo!', stars: s, text: `Správně ${sc} z 10.`, res,
            buttons: [{ label: 'Znovu 🔁', fn: () => go('quiz', { type }) }, { label: 'Hry 🎮', fn: () => go('games') }] });
        } });
      },
      unmount() { if (cleanup) cleanup(); },
    };
  },

  tuner() {
    return {
      html: topbar('Ladička') + `<div class="card tuner">
        <div class="tuner-note" id="tn">–</div>
        <div class="gauge"><div class="gauge-zone"></div><div class="needle" id="nd"></div></div>
        <div class="gauge-labels"><span>níž ◀</span><span>✔</span><span>▶ výš</span></div>
        <p id="tfreq" class="muted">🎤 Zapínám mikrofon…</p>
        ${micLevelHTML}
        <p class="muted small" id="tdiag"></p>
        <p class="tip">💡 Když je tón moc vysoko, foukej jemněji. Když je moc nízko, foukej trochu víc.</p>
      </div>
      <div class="card center">
        <p class="muted small"><b>Pro rodiče:</b> když aplikace nějaký tón špatně pozná, nahrajte krátkou ukázku (6 s) a pošlete ji – podle ní se dá rozpoznávání vyladit.</p>
        <div class="row center wrap"><button class="btn" data-act="rec">🎙️ Nahrát ukázku (6 s)</button><span id="recout"></span></div>
      </div>`,
      on(a) {
        if (a !== 'rec' || !Mic.stream || typeof MediaRecorder === 'undefined') {
          if (a === 'rec') app.querySelector('#recout').textContent = 'Nahrávání tady nejde (mikrofon vypnutý nebo starý prohlížeč).';
          return;
        }
        const btn = app.querySelector('[data-act="rec"]'), out = app.querySelector('#recout');
        if (btn.disabled) return;
        btn.disabled = true;
        const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
        const mr = new MediaRecorder(Mic.stream, mime ? { mimeType: mime } : undefined);
        const chunks = [];
        mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        mr.onstop = () => {
          btn.disabled = false; btn.textContent = '🎙️ Nahrát znovu';
          const type = mr.mimeType || mime || 'audio/mp4';
          const ext = type.includes('webm') ? 'webm' : 'm4a';
          const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
          const file = new File(chunks, `fletnicka-${stamp}.${ext}`, { type });
          const url = URL.createObjectURL(file);
          out.innerHTML = `<button class="btn primary" id="recshare">📤 Poslat / uložit</button> <a href="${url}" download="${file.name}" class="small">stáhnout</a>`;
          out.querySelector('#recshare').onclick = async () => {
            if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: file.name }); } catch (e) {} }
            else out.querySelector('a').click();
          };
        };
        mr.start();
        let left = 6;
        out.textContent = '🔴 Nahrávám… zahraj d¹, pak d² (každý asi 2 s)';
        btn.textContent = `⏺ ${left} s`;
        const t = setInterval(() => { left--; btn.textContent = `⏺ ${left} s`; if (left <= 0) { clearInterval(t); mr.stop(); } }, 1000);
      },
      mount(r) {
        Mic.start().then(ok => {
          if (!ok) { r.querySelector("#tfreq").textContent = '🙉 Mikrofon není dostupný. Povol ho v prohlížeči.'; return; }
          r.querySelector("#tfreq").textContent = 'Zahraj dlouhý tón…';
          Mic.onPitch = p => {
            const tn = r.querySelector('#tn'), nd = r.querySelector('#nd'), tf = r.querySelector("#tfreq");
            if (!tn) return;
            showLevel(r, p);
            const nn = Crepe.last && performance.now() - Crepe.last.t < 300 ? ` ${writtenName(Math.round(69 + 12 * Math.log2(Crepe.last.freq / 440)) - 12)} ${Math.round(Crepe.last.conf * 100)} %` : '';
            r.querySelector('#tdiag').textContent = `hlasitost ${p.rms.toFixed(4)} · šum místnosti ${Mic.noise.toFixed(4)} · ${Sound.ctx.sampleRate} Hz · ${Sound.ctx.state} · síť: ${{ off: 'vyp.', loading: 'načítám – ' + Crepe.stage + (Crepe.error ? ' (' + Crepe.error + ')' : ''), ready: 'ok ' + Crepe.backend, failed: 'chyba' }[Crepe.state]}${nn}${Crepe.state === 'failed' ? ' – ' + Crepe.error : ''}`;
            if (p.freq < 0) { tn.style.opacity = 0.35; return; }
            const key = MIDI_TO_KEY[p.written];
            tn.style.opacity = 1; tn.textContent = writtenName(p.written);
            tn.style.color = key ? NOTES[key].color : '#334155';
            nd.style.transform = `rotate(${Math.max(-50, Math.min(50, p.cents)) * 1.1}deg)`;
            nd.classList.toggle('good', Math.abs(p.cents) <= 12);
            tf.textContent = `${Math.round(p.freq)} Hz · ${p.cents > 0 ? '+' : ''}${p.cents} centů`;
          };
        });
      },
    };
  },

  metronome() {
    let bpm = 80, beats = 4, running = false, timer = 0, nextT = 0, beat = 0, vis = [];
    const draw = () => {
      app.querySelector('#bv').textContent = bpm;
      app.querySelector('#bd').innerHTML = Array.from({ length: beats }, (_, i) => `<span class="beat" id="b${i}"></span>`).join('');
      app.querySelector('#mbtn').textContent = running ? '⏹ Stop' : '▶ Start';
      app.querySelectorAll('[data-act="beats"]').forEach(b => b.classList.toggle('sel', +b.dataset.v === beats));
    };
    const stop = () => { running = false; clearInterval(timer); vis.forEach(clearTimeout); vis = []; };
    const start = () => {
      const ctx = Sound.ensure(); running = true; beat = 0; nextT = ctx.currentTime + 0.1;
      timer = setInterval(() => {
        while (nextT < ctx.currentTime + 0.12) {
          const b = beat % beats; Sound.click(nextT, b === 0);
          vis.push(setTimeout(() => {
            app.querySelectorAll('.beat').forEach(x => x.classList.remove('on'));
            const el = app.querySelector('#b' + b); if (el) el.classList.add('on');
          }, Math.max(0, (nextT - ctx.currentTime) * 1000)));
          if (vis.length > 50) vis = vis.slice(-10);
          nextT += 60 / bpm; beat++;
        }
      }, 25);
    };
    const tempoName = b => b < 60 ? 'Largo – velmi pomalu 🐢' : b < 76 ? 'Adagio – pomalu' : b < 108 ? 'Andante / Moderato – krokem 🚶‍♀️' : b < 132 ? 'Allegro – vesele 🐇' : 'Presto – rychle! 🚀';
    return {
      html: topbar('Metronom') + `<div class="card metro">
        <div class="metro-bpm"><b id="bv">${bpm}</b> <small>úderů za minutu</small></div>
        <p class="muted" id="tname">${tempoName(bpm)}</p>
        <input type="range" min="40" max="160" value="${bpm}" id="br" class="wide">
        <div class="row center"><button class="btn" data-act="minus">−5</button><button class="btn" data-act="plus">+5</button></div>
        <div class="row center">Dob v taktu: <button class="btn small" data-act="beats" data-v="2">2</button><button class="btn small" data-act="beats" data-v="3">3</button><button class="btn small" data-act="beats" data-v="4">4</button></div>
        <div class="beats" id="bd"></div>
        <button class="btn primary huge" data-act="toggle" id="mbtn">▶ Start</button>
      </div>`,
      mount(r) {
        draw();
        r.querySelector('#br').oninput = e => { bpm = +e.target.value; draw(); r.querySelector('#tname').textContent = tempoName(bpm); };
      },
      on(a, el) {
        if (a === 'toggle') { running ? stop() : start(); draw(); }
        if (a === 'minus' || a === 'plus') { bpm = Math.max(40, Math.min(160, bpm + (a === 'plus' ? 5 : -5))); app.querySelector('#br').value = bpm; app.querySelector('#tname').textContent = tempoName(bpm); draw(); }
        if (a === 'beats') { beats = +el.dataset.v; draw(); }
      },
      unmount: stop,
    };
  },

  stickers() {
    const stars = totalStars(), have = stickerCount(stars), belt = beltFor(stars), nb = nextBelt(stars);
    const toNext = STARS_PER_STICKER - (stars % STARS_PER_STICKER);
    return {
      html: topbar('Nálepky a pásky') + `
        <div class="card belts">
          <h2>🥋 Tvůj pásek: ${belt.name}</h2>
          <div class="belt-row">${BELTS.map(b => `<div class="belt-item ${stars >= b.min ? '' : 'locked'}"><span class="belt" style="background:${b.color};border-color:${b.border}"></span><small>${b.min} ⭐</small></div>`).join('')}</div>
          <p class="muted">${nb ? `Do dalšího pásku (${nb.name}) ti chybí ${nb.min - stars} ⭐.` : 'Máš nejvyšší pásek! Jsi mistryně flétny! 🏆'}</p>
        </div>
        <p class="center muted">${have < STICKERS.length ? `Další nálepka za ${toNext} ⭐ (každých ${STARS_PER_STICKER} hvězdiček jedna nálepka).` : 'Máš všechny nálepky! 🎉'}</p>
        <div class="stickers">${STICKERS.map((s, i) => i < have
          ? `<div class="sticker" title="${s[1]}"><span>${s[0]}</span><small>${s[1]}</small></div>`
          : `<div class="sticker locked"><span>?</span><small>${(i + 1) * STARS_PER_STICKER} ⭐</small></div>`).join('')}</div>`,
    };
  },

  settings() {
    const days = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
    const dn = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];
    const mins = days.map(d => Math.round((S.practice[dayKey(d)] || 0) / 60));
    const max = Math.max(S.settings.dailyGoal, ...mins);
    const totalMin = Math.round(sum(Object.values(S.practice)) / 60);
    const lessonsDone = LESSONS.filter(l => S.lessons[l.id]).length;
    const chk = (k, label, hint) => `<label class="setting"><input type="checkbox" data-act="toggle" data-k="${k}" ${S.settings[k] ? 'checked' : ''}><span><b>${label}</b><small>${hint}</small></span></label>`;
    return {
      html: topbar('Pro rodiče') + `
        <div class="card">
          <h2>📊 Cvičení za posledních 7 dní</h2>
          <div class="bars">${mins.map((m, i) => `<div class="barcol"><div class="barval">${m}</div><div class="barbar ${m >= S.settings.dailyGoal ? 'goal' : ''}" style="height:${(m / max) * 120 + 2}px"></div><small>${dn[days[i].getDay()]}</small></div>`).join('')}</div>
          <p class="muted">Celkem ${totalMin} min · lekcí hotovo ${lessonsDone}/${LESSONS.length} · ⭐ ${totalStars()} · série 🔥 ${currentStreak()} dní v řadě</p>
          <p class="muted small">Čas se počítá, když je otevřená lekce, písnička, hra, hmatník, ladička nebo metronom.</p>
        </div>
        ${Cloud.enabled ? `<div class="card">
          <h2>☁️ Účet a záloha</h2>
          <p>Přihlášeno: <b>${esc(Cloud.user ? Cloud.user.email : '–')}</b></p>
          <p class="muted small">Postup se automaticky ukládá do cloudu a sdílí mezi zařízeními se stejným účtem.
            Poslední synchronizace: ${Cloud.lastSync ? Cloud.lastSync.toLocaleString('cs-CZ') : 'zatím ne'}${Cloud.syncError ? ' · ⚠️ ' + esc(Cloud.syncError) : ''}</p>
          <div class="row"><button class="btn" data-act="sync">🔄 Synchronizovat teď</button><button class="btn" data-act="logout">🚪 Odhlásit z tohoto zařízení</button></div>
        </div>` : ''}
        <div class="card">
          <h2>⚙️ Nastavení</h2>
          <label class="setting"><span><b>Jméno</b></span><input class="input small" id="nm" value="${esc(S.name)}" maxlength="20"></label>
          <label class="setting"><span><b>Denní cíl</b><small>minut cvičení denně</small></span>
            <select id="goal" class="input small">${[5, 10, 15, 20, 30].map(v => `<option ${v === S.settings.dailyGoal ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          ${chk('octaveTolerant', 'Tolerovat oktávu', 'Uzná tón, i když přefoukne o oktávu výš. Vypněte pro přísnější hodnocení.')}
          ${chk('showNames', 'Názvy not pod notami', 'V písničkách ukazuje písmenko pod každou notou.')}
          ${chk('colorNotes', 'Barevné noty', 'Každý tón má svou barvu – usnadňuje čtení.')}
          ${chk('unlockAll', 'Odemknout všechny lekce', 'Pro zkušenější hráčky nebo opakování.')}
          <div class="row"><button class="btn danger" data-act="reset">🗑️ Smazat veškerý postup</button></div>
        </div>
        <div class="card muted small">
          <p><b>O aplikaci:</b> Sopránová zobcová flétna, barokní prstoklad. Flétna zní o oktávu výš, než je zapsáno – aplikace to při poslechu zohledňuje. Postup se ukládá jen v tomto prohlížeči.</p>
          <p>Tip: hrajte v tichu, cca 30–60 cm od mikrofonu notebooku. Prohlížeč musí mít povolen mikrofon.</p>
          <p>Verze aplikace: <b>${esc(window.APP_VERSION || 'vývojová')}</b></p>
        </div>`,
      mount(r) {
        r.querySelector('#nm').onchange = e => { const v = e.target.value.trim(); if (v) { S.name = v; touchSettings(); save(); } };
        r.querySelector('#goal').onchange = e => { S.settings.dailyGoal = +e.target.value; touchSettings(); save(); };
      },
      on(a, el) {
        if (a === 'toggle') { S.settings[el.dataset.k] = el.checked; touchSettings(); save(); }
        if (a === 'reset' && confirm('Opravdu smazat všechny hvězdičky, lekce a nálepky? Nejde to vrátit.' + (Cloud.enabled ? ' Smaže se i záloha v cloudu.' : ''))) {
          const name = S.name; localStorage.removeItem(STORE_KEY); S = loadState();
          if (Cloud.enabled) { S.name = name; touchSettings(); saveLocal(); Cloud.overwrite().finally(() => go('home')); } else go('welcome');
        }
        if (a === 'sync') { el.textContent = '⏳ Synchronizuji…'; Cloud.flush().finally(() => go('settings')); }
        if (a === 'logout' && confirm('Odhlásit? Na tomto zařízení bude potřeba se znovu přihlásit.')) {
          Cloud.flush().finally(async () => { await Cloud.signOut(); localStorage.removeItem(STORE_KEY); S = loadState(); go('login'); });
        }
      },
    };
  },
};

// Start: bez Firebase rovnou aplikace, s Firebase nejdřív počkat na přihlášení
window.onCloudAuth = user => {
  Cloud.user = user;
  const onLogin = current && current.name === 'login';
  if (!user) { if (!onLogin) go('login'); }
  else if (!current || onLogin) go(S.name ? 'home' : 'welcome');
};
if (Cloud.enabled) app.innerHTML = '<div class="welcome"><div class="mascot-big bounce">🐦</div><p>Načítám…</p></div>';
else go(S.name ? 'home' : 'welcome');
