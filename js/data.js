// Data: tóny, hmaty (sopránová zobcová flétna, barokní prstoklad), písničky, lekce.
// Hmat: [palec, 1, 2, 3, 4, 5, 6, 7]  1 = zakryto, 0 = otevřeno, 0.5 = půlpalec

const NOTES = {
  c1:  { name: 'c¹',   letter: 'C',   midi: 60, step: 0,  color: '#ef4444', f: [1, 1,1,1, 1,1,1,1], tip: 'Zakryj úplně všechny dírky a foukej co nejjemněji – jako když foukáš na pírko.' },
  d1:  { name: 'd¹',   letter: 'D',   midi: 62, step: 1,  color: '#f97316', f: [1, 1,1,1, 1,1,1,0], tip: 'Všechno zakryté kromě poslední dírky. Foukej hodně jemně.' },
  e1:  { name: 'e¹',   letter: 'E',   midi: 64, step: 2,  color: '#eab308', f: [1, 1,1,1, 1,1,0,0], tip: 'Pravá ruka zakrývá jen dvě dírky. Foukej jemně.' },
  f1:  { name: 'f¹',   letter: 'F',   midi: 65, step: 3,  color: '#22c55e', f: [1, 1,1,1, 1,0,1,1], tip: 'Vidličkový hmat: 5. dírku nech otevřenou, ale 6. a 7. zakryj.' },
  fis1:{ name: 'fis¹', letter: 'Fis', midi: 66, step: 3,  color: '#16a34a', f: [1, 1,1,1, 0,1,1,0], acc: '♯', tip: 'Fis: 4. dírka otevřená, 5. a 6. zakrytá, 7. otevřená.' },
  g1:  { name: 'g¹',   letter: 'G',   midi: 67, step: 4,  color: '#14b8a6', f: [1, 1,1,1, 0,0,0,0], tip: 'Levá ruka zakrývá všechno, pravá ruka odpočívá.' },
  a1:  { name: 'a¹',   letter: 'A',   midi: 69, step: 5,  color: '#3b82f6', f: [1, 1,1,0, 0,0,0,0], tip: 'Palec a dva prsty levé ruky.' },
  b1:  { name: 'b¹',   letter: 'B',   midi: 70, step: 6,  color: '#6366f1', f: [1, 1,0,1, 1,0,0,0], acc: '♭', tip: 'Vidličkový hmat: palec, 1., 3. a 4. dírka.' },
  h1:  { name: 'h¹',   letter: 'H',   midi: 71, step: 6,  color: '#8b5cf6', f: [1, 1,0,0, 0,0,0,0], tip: 'Palec a ukazováček levé ruky. To je první tón, který se naučíš!' },
  c2:  { name: 'c²',   letter: 'C',   midi: 72, step: 7,  color: '#ef4444', f: [1, 0,1,0, 0,0,0,0], tip: 'Pozor: palec a prostředníček, ukazováček je nahoře!' },
  cis2:{ name: 'cis²', letter: 'Cis', midi: 73, step: 7,  color: '#dc2626', f: [0, 1,1,0, 0,0,0,0], acc: '♯', tip: 'Palec pusť a zakryj jen 1. a 2. dírku.' },
  d2:  { name: 'd²',   letter: 'D',   midi: 74, step: 8,  color: '#f97316', f: [0, 0,1,0, 0,0,0,0], tip: 'Palec pusť! Zakrytá je jen 2. dírka.' },
  e2:  { name: 'e²',   letter: 'E',   midi: 76, step: 9,  color: '#eab308', f: [0.5, 1,1,1, 1,1,0,0], tip: 'Půlpalec: palcem zakryj dírku jen napůl (pootoč ho, nehet do dírky). Foukej trochu silněji.' },
  f2:  { name: 'f²',   letter: 'F',   midi: 77, step: 10, color: '#22c55e', f: [0.5, 1,1,1, 1,0,1,0], tip: 'Půlpalec a vidličkový hmat.' },
  g2:  { name: 'g²',   letter: 'G',   midi: 79, step: 11, color: '#14b8a6', f: [0.5, 1,1,1, 0,0,0,0], tip: 'Jako g¹, ale s půlpalcem a silnějším dechem.' },
  a2:  { name: 'a²',   letter: 'A',   midi: 81, step: 12, color: '#3b82f6', f: [0.5, 1,1,0, 0,0,0,0], tip: 'Jako a¹, ale s půlpalcem a silnějším dechem.' },
};
const NOTE_ORDER = ['c1','d1','e1','f1','fis1','g1','a1','b1','h1','c2','cis2','d2','e2','f2','g2','a2'];
const MIDI_TO_KEY = {}; for (const k of NOTE_ORDER) MIDI_TO_KEY[NOTES[k].midi] = k;
const PC_NAMES = ['c','cis','d','dis','e','f','fis','g','gis','a','b','h'];

// Písničky: tóny ve tvaru "klíč:doby", "|" = taktová čára. Všechno lidové / volné dílo.
const SONGS = [
  { id: 'buchticky', title: 'Horké buchtičky', emoji: '🥐', bpm: 80, beats: 4, level: 1,
    notes: 'h1 a1 g1:2 | h1 a1 g1:2 | g1:0.5 g1:0.5 g1:0.5 g1:0.5 a1:0.5 a1:0.5 a1:0.5 a1:0.5 | h1 a1 g1:2' },
  { id: 'ptacek', title: 'Ptačí rozcvička', emoji: '🐤', bpm: 80, beats: 4, level: 1,
    notes: 'h1 h1 a1:2 | a1 a1 g1:2 | g1 a1 h1 a1 | h1 a1 g1:2 | h1 a1 h1 a1 | g1 a1 h1:2 | a1 h1 a1 g1 | g1:4' },
  { id: 'beranek', title: 'Beránek', emoji: '🐑', bpm: 90, beats: 4, level: 2,
    notes: 'h1 a1 g1 a1 | h1 h1 h1:2 | a1 a1 a1:2 | h1 d2 d2:2 | h1 a1 g1 a1 | h1 h1 h1 h1 | a1 a1 h1 a1 | g1:4' },
  { id: 'oda', title: 'Óda na radost', emoji: '🎉', bpm: 90, beats: 4, level: 2,
    notes: 'h1 h1 c2 d2 | d2 c2 h1 a1 | g1 g1 a1 h1 | h1:1.5 a1:0.5 a1:2 | h1 h1 c2 d2 | d2 c2 h1 a1 | g1 g1 a1 h1 | a1:1.5 g1:0.5 g1:2' },
  { id: 'rolnicky', title: 'Rolničky', emoji: '🔔', bpm: 100, beats: 4, level: 2,
    notes: 'h1 h1 h1:2 | h1 h1 h1:2 | h1 d2 g1:1.5 a1:0.5 | h1:4 | c2 c2 c2:1.5 c2:0.5 | c2 h1 h1 h1:0.5 h1:0.5 | h1 a1 a1 h1 | a1:2 d2:2 | h1 h1 h1:2 | h1 h1 h1:2 | h1 d2 g1:1.5 a1:0.5 | h1:4 | c2 c2 c2 c2 | c2 h1 h1 h1:0.5 h1:0.5 | d2 d2 c2 a1 | g1:4' },
  { id: 'hvezdicka', title: 'Hvězdičko, třpyť se', emoji: '⭐', bpm: 90, beats: 4, level: 3,
    notes: 'c1 c1 g1 g1 | a1 a1 g1:2 | f1 f1 e1 e1 | d1 d1 c1:2 | g1 g1 f1 f1 | e1 e1 d1:2 | g1 g1 f1 f1 | e1 e1 d1:2 | c1 c1 g1 g1 | a1 a1 g1:2 | f1 f1 e1 e1 | d1 d1 c1:2' },
  { id: 'narozeniny', title: 'Všechno nejlepší', emoji: '🎂', bpm: 100, beats: 3, level: 3,
    notes: 'd1:0.75 d1:0.25 | e1 d1 g1 | fis1:2 d1:0.75 d1:0.25 | e1 d1 a1 | g1:2 d1:0.75 d1:0.25 | d2 h1 g1 | fis1 e1 c2:0.75 c2:0.25 | h1 g1 a1 | g1:3' },
  { id: 'kubo', title: 'Bratře Kubo', emoji: '😴', bpm: 100, beats: 4, level: 4,
    notes: 'g1 a1 h1 g1 | g1 a1 h1 g1 | h1 c2 d2:2 | h1 c2 d2:2 | d2:0.5 e2:0.5 d2:0.5 c2:0.5 h1 g1 | d2:0.5 e2:0.5 d2:0.5 c2:0.5 h1 g1 | g1 d1 g1:2 | g1 d1 g1:2' },

  // Lidové písničky (zdroj not: cs.wikipedia; transponováno do rozsahu flétny)
  { id: 'skakal', cat: 'folk', title: 'Skákal pes', emoji: '🐕', bpm: 100, beats: 4, level: 3,
    notes: 'g1 g1 e1:2 | g1 g1 e1:2 | g1 g1 a1 g1 | g1:2 f1:2 | f1 f1 d1:2 | f1 f1 d1:2 | f1 f1 g1 f1 | f1:2 e1:2' },
  { id: 'putim', cat: 'folk', title: 'Když jsem já šel tou Putimskou branou', emoji: '🏰', bpm: 90, beats: 3, level: 3,
    notes: 'e1:0.5 f1:0.5 g1 g1 | e1:0.5 g1:0.5 c2:0.5 h1:0.5 a1:0.5 g1:0.5 | d1:0.5 e1:0.5 f1 f1 | d2:0.5 c2:0.5 h1:0.5 a1:0.5 g1:0.5 f1:0.5 | e1:0.5 g1:0.5 c2 c2 | h1:0.5 h1:0.5 a1:2 | g1:0.5 a1:0.5 h1:0.5 a1:0.5 g1:0.5 f1:0.5 | e1:3 | e1:0.5 g1:0.5 c2 c2 | h1:0.5 h1:0.5 a1:2 | g1:0.5 a1:0.5 h1:0.5 a1:0.5 g1:0.5 f1:0.5 | e1:3' },
  // Lidové písničky ze zpěvníku Já, písnička I (melodie převedené do rozsahu flétny)
  { id: 'pec', cat: 'folk', title: 'Pec nám spadla', emoji: '🧱', bpm: 90, beats: 2, level: 3,
    notes: 'g1:0.5 e1:0.5 e1:0.5 e1:0.5 | g1:0.5 e1:0.5 e1:0.5 e1:0.5 | g1:0.5 g1:0.5 a1:0.5 g1:0.5 | g1:0.5 f1:0.5 f1:1 | f1:0.5 d1:0.5 d1:0.5 d1:0.5 | f1:0.5 d1:0.5 d1:0.5 d1:0.5 | f1:0.5 f1:0.5 g1:0.5 f1:0.5 | f1:0.5 e1:0.5 e1:1' },
  { id: 'zajicek', cat: 'folk', title: 'Zajíček běží po silnici', emoji: '🐇', bpm: 120, beats: 3, level: 3,
    notes: 'c2 g1 g1 | g1:2 f1 | e1 e1 f1 | g1:3 | c2 g1 g1 | g1:2 f1 | e1 e1 d1 | c1:3 | e1 e1 f1 | e1 e1 d1 | e1 e1 f1 | e1:2 d1 | e1 e1 f1 | e1 e1 d1 | f1 e1 d1 | d1:2 c1 | e1 e1 f1 | e1 e1 d1 | e1 e1 f1 | e1:2 d1 | e1 e1 f1 | e1 e1 d1 | f1 e1 d1 | d1:2 c1' },
  { id: 'holubicka', cat: 'folk', title: 'Vyletěla holubička', emoji: '🕊️', bpm: 80, beats: 2, level: 3,
    notes: 'c1:0.5 d1:0.5 e1:0.5 f1:0.5 | g1:0.5 a1:0.5 h1:0.5 g1:0.5 | c2:1 c2:1 | h1:2 | a1:1 a1:1 | g1:2 | f1:0.5 a1:0.5 f1:0.5 d1:0.5 | e1:0.5 g1:0.5 e1:0.5 c1:0.5 | d1:1 d1:1 | g1:2 | f1:0.5 a1:0.5 f1:0.5 d1:0.5 | e1:0.5 g1:0.5 e1:0.5 c1:0.5 | d1:1 d1:1 | c1:2' },
  { id: 'postovsky', cat: 'folk', title: 'Jede, jede poštovský panáček', emoji: '🐴', bpm: 130, beats: 3, level: 3,
    notes: 'h1:2 d2 | g1:2 h1 | d2 d1 d1 | g1 h1 d2 | h1:2 d2 | g1:2 h1 | d2 d1 d1 | g1:3 | d2 d1 d1 | g1 h1 d2 | d2 d1 d1 | g1 h1 d2 | h1:2 d2 | g1:2 h1 | d2 d1 d1 | g1:3' },
  { id: 'zahradnik', cat: 'folk', title: 'Šel zahradník', emoji: '🌱', bpm: 100, beats: 2, level: 3,
    notes: 'g1:0.5 h1:0.5 h1:0.5 h1:0.5 | g1:0.5 h1:0.5 h1:0.5 h1:0.5 | d2:0.5 d2:0.5 c2:1 | h1:0.5 h1:0.5 a1:1 | fis1:0.5 a1:0.5 a1:0.5 a1:0.5 | fis1:0.5 a1:0.5 a1:0.5 a1:0.5 | c2:0.5 c2:0.5 h1:1 | a1:0.5 a1:0.5 g1:1' },
  { id: 'kolibala', cat: 'folk', title: 'Kolíbala bába čerta', emoji: '😈', bpm: 80, beats: 2, level: 3,
    notes: 'g1:0.5 h1:0.5 h1:0.5 h1:0.5 | g1:0.5 h1:0.5 h1:0.5 h1:0.5 | d2:0.5 d2:0.5 c2:0.5 h1:0.5 | h1:0.5 a1:0.5 a1:1 | fis1:0.5 a1:0.5 a1:0.5 a1:0.5 | fis1:0.5 a1:0.5 a1:0.5 a1:0.5 | c2:0.5 c2:0.5 h1:0.5 a1:0.5 | a1:0.5 g1:0.5 g1:1' },
  { id: 'prsi', cat: 'folk', title: 'Prší, prší', emoji: '☔', bpm: 100, beats: 2, level: 3,
    notes: 'a1:0.5 a1:0.5 h1:0.5 a1:0.5 | a1:0.5 a1:0.5 h1:0.5 a1:0.5 | a1:0.5 a1:0.5 h1:0.5 a1:0.5 | a1:0.5 a1:0.5 h1:0.5 a1:0.5 | g1:0.5 g1:0.5 g1:1 | fis1:0.5 fis1:0.5 fis1:1 | e1:0.5 e1:0.5 a1:0.5 a1:0.5 | d1:0.5 d1:0.5 d1:1 | g1:0.5 g1:0.5 g1:1 | fis1:0.5 fis1:0.5 fis1:1 | e1:0.5 e1:0.5 a1:0.5 a1:0.5 | d1:0.5 d1:0.5 d1:1' },
  { id: 'kaca', cat: 'folk', title: 'Utíkej, Káčo', emoji: '🐈', bpm: 130, beats: 3, level: 4,
    notes: 'c1 e1 g1 | c2:2 a1 | a1 g1 g1 | a1 g1 g1 | e1 e1 e1 | g1:2 d1 | f1 e1 e1 | f1 e1 e1 | c1 e1 g1 | c2:2 e2 | d2:2 d2 | c2:3' },
  // Koledy (zdroje not: cs/de/en.wikipedia)
  { id: 'narodil', cat: 'carol', title: 'Narodil se Kristus Pán', emoji: '⭐', bpm: 100, beats: 4, level: 3,
    notes: 'c1 c1 e1 f1 | g1 g1 g1:2 | f1 g1 a1:2 | g1:4 | g1 g1 f1 f1 | e1 e1 d1:2 | e1 f1 e1 d1 | c1:4 | e1 d1 e1 f1 | g1:2 c1:2 | e1 d1 e1 f1 | g1:2 c1:2 | c1:2 a1:2 | g1 f1 e1 d1 | c1:4' },
  { id: 'nesem', cat: 'carol', title: 'Nesem vám noviny', emoji: '🐑', bpm: 100, beats: 3, level: 4,
    notes: 'd2 d2:0.5 h1:0.5 e2:0.5 c2:0.5 | d2 d2:0.5 h1:0.5 e2:0.5 c2:0.5 | d2 h1:0.5 d2:0.5 a1:0.5 h1:0.5 | g1:3 | d2 d2:0.5 h1:0.5 e2:0.5 c2:0.5 | d2 d2:0.5 h1:0.5 e2:0.5 c2:0.5 | d2 h1:0.5 d2:0.5 a1:0.5 h1:0.5 | g1:3 | g1 h1:0.5 g1:0.5 h1:0.5 d2:0.5 | g1 h1:0.5 g1:0.5 a1:0.5 d1:0.5 | g1 h1:0.5 g1:0.5 h1:0.5 d2:0.5 | g1 h1:0.5 g1:0.5 a1:0.5 d1:0.5 | d2 h1:0.5 d2:0.5 a1:0.5 h1:0.5 | g1:3' },
  { id: 'hajej', cat: 'carol', title: 'Hajej, nynej, Ježíšku', emoji: '👶', bpm: 72, beats: 4, level: 4,
    notes: 'g1 h1 d2 d2 | e2 e2:0.5 cis2:0.5 d2:2 | e2 e2:0.5 cis2:0.5 d2:2 | c2 c2:0.5 a1:0.5 h1 h1:0.5 g1:0.5 | a1 a1:0.5 fis1:0.5 g1:2 | h1 d2 c2 h1 | a1 h1 a1 d1 | h1 d2 c2 h1 | a1 h1 a1 d1 | g1 h1 d2 d2 | e2 e2:0.5 cis2:0.5 d2:2 | c2 c2:0.5 a1:0.5 h1 h1:0.5 g1:0.5 | a1 a1:0.5 fis1:0.5 g1:2' },
  { id: 'tichanoc', cat: 'carol', title: 'Tichá noc', emoji: '🌙', bpm: 80, beats: 3, level: 4,
    notes: 'g1:1.5 a1:0.5 g1 | e1:3 | g1:1.5 a1:0.5 g1 | e1:3 | d2:2 d2 | h1:3 | c2:2 c2 | g1:3 | a1:2 a1 | c2:1.5 h1:0.5 a1 | g1:1.5 a1:0.5 g1 | e1:3 | a1:2 a1 | c2:1.5 h1:0.5 a1 | g1:1.5 a1:0.5 g1 | e1:3 | d2:2 d2 | f2:1.5 d2:0.5 h1 | c2:3 | e2:3 | c2 g1 e1 | g1:1.5 f1:0.5 d1 | c1:3' },
  { id: 'prani', cat: 'carol', title: 'Přejeme vám veselé Vánoce', emoji: '🎁', bpm: 110, beats: 3, level: 3,
    notes: 'd1 | g1 g1:0.5 a1:0.5 g1:0.5 fis1:0.5 | e1 e1 e1 | a1 a1:0.5 h1:0.5 a1:0.5 g1:0.5 | fis1 d1 d1 | h1 h1:0.5 c2:0.5 h1:0.5 a1:0.5 | g1 e1 d1:0.5 d1:0.5 | e1 a1 fis1 | g1:3' },
  { id: 'vaclav', cat: 'carol', title: 'Dobrý král Václav', emoji: '👑', bpm: 100, beats: 4, level: 3,
    notes: 'g1 g1 g1 a1 | g1 g1 d1:2 | e1 d1 e1 fis1 | g1:2 g1:2 | g1 g1 g1 a1 | g1 g1 d1:2 | e1 d1 e1 fis1 | g1:2 g1:2 | d2 c2 h1 a1 | h1 a1 g1:2 | e1 d1 e1 fis1 | g1:2 g1:2 | d1 d1 e1 fis1 | g1 g1 a1:2 | d2 c2 h1 a1 | g1:2 c2:2 | g1:4' },
  // Druhá várka ze zpěvníku Já, písnička I (lidové, koledy, Brahms – volná díla)
  { id: 'pasli', cat: 'carol', title: 'Pásli ovce Valaši', emoji: '🐏', bpm: 90, beats: 2, level: 3,
    notes: 'c2:0.5 g1:0.5 g1:0.5 f1:0.5 | e1:0.5 f1:0.5 g1 | c2:0.5 g1:0.5 g1:0.5 f1:0.5 | e1:0.5 d1:0.5 c1 | c2:0.5 g1:0.5 g1:0.5 f1:0.5 | e1:0.5 f1:0.5 g1 | c2:0.5 g1:0.5 g1:0.5 f1:0.5 | e1:0.5 d1:0.5 c1 | c1:0.5 e1:0.5 e1:0.5 f1:0.5 | e1:0.5 d1:0.5 e1 | c1:0.5 e1:0.5 e1:0.5 f1:0.5 | e1:0.5 d1:0.5 c1 | c1:0.5 e1:0.5 e1:0.5 f1:0.5 | e1:0.5 d1:0.5 e1 | c1:0.5 e1:0.5 e1:0.5 f1:0.5 | e1:0.5 d1:0.5 c1' },
  { id: 'trikralove', cat: 'carol', title: 'My tři králové', emoji: '🫅', bpm: 150, beats: 3, level: 3,
    notes: 'd1 | g1:2 g1 | g1:2 h1 | a1:2 a1 | h1:3 | g1 fis1 e1 | a1:2 a1 | d1 e1 fis1 | g1:2 d1 | g1:2 g1 | g1:2 h1 | a1:2 a1 | h1:3 | g1 fis1 e1 | a1:2 a1 | d1 e1 fis1 | g1:3' },
  { id: 'dejbuh', cat: 'carol', title: 'Dej Bůh štěstí', emoji: '🏠', bpm: 84, beats: 2, level: 3,
    notes: 'a1 h1 | a1 fis1 | a1 fis1 | e1 d1 | a1 h1 | a1 fis1 | a1 fis1 | e1 d1 | fis1:0.5 e1:0.5 fis1:0.5 g1:0.5 | a1 d1 | fis1:0.5 e1:0.5 fis1:0.5 g1:0.5 | a1 d1 | a1 h1 | a1 fis1 | a1 g1:0.5 fis1:0.5 | e1 d1' },
  { id: 'stesti', cat: 'carol', title: 'Štěstí, zdraví, pokoj svatý', emoji: '🍀', bpm: 120, beats: 4, level: 3,
    notes: 'a1 a1 a1 h1 | g1 g1 g1 a1 | fis1 fis1 e1 e1 | d1:4 | a1 a1 a1 h1 | g1 g1 g1 a1 | fis1 fis1 e1 e1 | d1:4 | fis1 fis1 fis1 e1 | fis1 h1 a1:2 | fis1 fis1 fis1 e1 | fis1 h1 a1:2 | a1 a1 a1 h1 | g1 g1 g1 a1 | fis1 fis1 e1 e1 | d1:4' },
  { id: 'dedecku', cat: 'carol', title: 'Dědečku, dědečku, koleda', emoji: '👴', bpm: 150, beats: 3, level: 3,
    notes: 'd2 h1 g1 | d2 h1 g1 | a1:2 d1 | g1:3 | d2 h1 g1 | d2 h1 g1 | a1:2 d1 | g1:3 | g1:0.5 a1:0.5 h1 a1 | d2 h1 a1 | g1:0.5 a1:0.5 h1 a1 | d2 h1 a1 | d2 h1 g1 | d2 h1 g1 | a1:2 d1 | g1:3' },
  { id: 'husy', cat: 'folk', title: 'Když jsem husy pásala', emoji: '🪿', bpm: 84, beats: 2, level: 3,
    notes: 'c1:0.5 e1:0.5 c1:0.5 e1:0.5 | g1 g1:0.5 g1:0.5 | c1:0.5 e1:0.5 c1:0.5 e1:0.5 | d1 d1:0.5 d1:0.5 | c1:0.5 e1:0.5 g1:0.5 e1:0.5 | d1:0.5 d1:0.5 e1 | c1:0.5 e1:0.5 g1:0.5 e1:0.5 | d1:0.5 d1:0.5 c1' },
  { id: 'travicka', cat: 'folk', title: 'Travička zelená', emoji: '🌿', bpm: 120, beats: 4, level: 3,
    notes: 'e1 e1 f1:2 | g1 g1 e1:2 | f1 f1 d1 d1 | e1 e1 c1 c1 | e1 e1 f1:2 | g1 g1 e1:2 | f1 f1 d1 d1 | c1 e1 c1:2 | f1 f1 d1 d1 | g1 g1 e1 e1 | f1 f1 d1 d1 | g1 g1 e1 e1 | e1 e1 f1:2 | g1 g1 e1:2 | f1 f1 d1 d1 | c1 e1 c1:2' },
  { id: 'nanynka', cat: 'folk', title: 'Šla Nanynka do zelí', emoji: '🥬', bpm: 84, beats: 2, level: 3,
    notes: 'e1:0.5 e1:0.5 e1:0.5 e1:0.5 | e1:0.5 f1:0.5 g1 | a1:0.5 g1:0.5 f1 | g1:0.5 f1:0.5 e1 | e1:0.5 e1:0.5 e1:0.5 e1:0.5 | e1:0.5 f1:0.5 g1 | a1:0.5 g1:0.5 f1 | e1:2 | g1:0.5 g1:0.5 a1:0.5 g1:0.5 | d1:0.5 d1:0.5 d1 | g1:0.5 g1:0.5 a1:0.5 g1:0.5 | e1:0.5 e1:0.5 e1 | c2:0.5 c2:0.5 c2 | a1:0.5 a1:0.5 a1 | g1:0.5 e1:0.5 f1:0.5 d1:0.5 | c1:0.5 c1:0.5 c1' },
  { id: 'adamek', cat: 'folk', title: 'Adámku náš', emoji: '👦', bpm: 110, beats: 3, level: 3,
    notes: 'g1 g1 e1:0.5 f1:0.5 | g1:3 | g1 g1 e1:0.5 f1:0.5 | g1:3 | f1 a1 a1 | a1 g1 g1 | g1 f1 f1 | f1 e1 e1 | e1 d1 d1 | g1:3 | e1 d1 d1 | c1:3' },
  { id: 'neni', cat: 'folk', title: 'Ach, není tu, není', emoji: '💔', bpm: 110, beats: 3, level: 3,
    notes: 'a1 g1:1.5 f1:0.5 | f1 e1 e1 | e1 d1 d1 | a1 g1 g1 | a1 g1:1.5 f1:0.5 | f1 e1 e1 | e1 d1 d1 | c1:3 | e1 d1 d1 | f1 e1 e1 | g1 f1 f1 | a1 g1 g1 | a1 g1:1.5 f1:0.5 | f1 e1 e1 | e1 d1 d1 | c1:3' },
  { id: 'plavala', cat: 'folk', title: 'Plavala husička po Dunaji', emoji: '🦢', bpm: 130, beats: 3, level: 3,
    notes: 'fis1 a1 a1 | fis1 a1 a1 | fis1 a1 a1 | fis1:2 a1 | g1:2 fis1 | e1 g1 fis1 | e1 g1 fis1 | e1:3 | e1 e1 fis1 | g1:3 | fis1 fis1 g1 | a1:3 | h1 h1 h1 | a1 h1 a1 | g1 a1 g1 | fis1:3 | e1 e1 fis1 | g1:3 | fis1 fis1 g1 | a1:3 | h1 h1 h1 | a1 h1 a1 | g1 a1 g1 | fis1:3' },
  { id: 'louceni', cat: 'folk', title: 'Loučení, loučení', emoji: '👋', bpm: 76, beats: 2, level: 3,
    notes: 'c1 g1:0.5 f1:0.5 | e1 d1 | c1:2 | g1 c2:0.5 a1:0.5 | g1 f1:0.5 e1:0.5 | d1:2 | e1:0.5 g1:0.5 e1:0.5 g1:0.5 | a1:0.5 g1:0.5 f1:0.5 e1:0.5 | d1:0.5 f1:0.5 d1:0.5 f1:0.5 | g1:0.5 f1:0.5 e1:0.5 d1:0.5 | c2 a1:0.5 f1:0.5 | e1 d1 | c1:2 | e1:0.5 g1:0.5 e1:0.5 g1:0.5 | a1:0.5 g1:0.5 f1:0.5 e1:0.5 | d1:0.5 f1:0.5 d1:0.5 f1:0.5 | g1:0.5 f1:0.5 e1:0.5 d1:0.5 | c2 a1:0.5 f1:0.5 | e1 d1 | c1:2' },
  { id: 'muzikant', cat: 'folk', title: 'Já jsem muzikant', emoji: '🎻', bpm: 84, beats: 2, level: 4,
    notes: 'g1 a1 | h1:0.5 h1:0.5 h1:0.5 c2:0.5 | a1:0.5 a1:0.5 a1:0.5 h1:0.5 | g1:0.5 fis1:0.5 e1:0.5 d1:0.5 | g1 a1 | h1:0.5 h1:0.5 h1:0.5 c2:0.5 | a1:0.5 a1:0.5 a1:0.5 h1:0.5 | g1:2 | d2 h1:0.5 g1:0.5 | a1 d1 | d2:0.5 d2:0.5 h1:0.5 g1:0.5 | a1 d1 | d2 h1:0.5 g1:0.5 | a1 d1 | d2:0.5 d2:0.5 h1:0.5 g1:0.5 | a1 d1 | g1:0.5 g1:0.5 g1:0.5 a1:0.5 | h1:0.5 h1:0.5 h1:0.5 c2:0.5 | a1:0.5 a1:0.5 a1:0.5 h1:0.5 | g1:0.5 h1:0.5 d2 | g1:0.5 g1:0.5 g1:0.5 a1:0.5 | h1:0.5 h1:0.5 h1:0.5 c2:0.5 | a1:0.5 a1:0.5 a1:0.5 h1:0.5 | g1:0.5 g1:0.5 g1' },
  { id: 'vdolky', cat: 'folk', title: 'Pekla vdolky', emoji: '🧇', bpm: 84, beats: 2, level: 4,
    notes: 'h1:0.5 h1:0.5 g1:0.5 h1:0.5 | h1:0.5 a1:0.5 a1:0.5 a1:0.5 | a1:0.5 h1:0.5 c2:0.5 d2:0.5 | e2:0.5 d2:0.5 d2 | h1:0.5 h1:0.5 g1:0.5 h1:0.5 | h1:0.5 a1:0.5 a1:0.5 a1:0.5 | a1:0.5 c2:0.5 fis1:0.5 a1:0.5 | a1:0.5 g1:0.5 g1' },
  { id: 'ukolebavka', title: 'Ukolébavka (J. Brahms)', emoji: '🌜', bpm: 76, beats: 3, level: 4,
    notes: 'fis1:0.5 fis1:0.5 | a1:2 fis1:0.5 fis1:0.5 | a1:2 fis1:0.5 a1:0.5 | d2 cis2:1.5 h1:0.5 | h1 a1 e1:0.5 fis1:0.5 | g1 e1 e1:0.5 fis1:0.5 | g1:2 e1:0.5 g1:0.5 | cis2:0.5 h1:0.5 a1 cis2 | d2:2 d1:0.5 d1:0.5 | d2:2 h1:0.5 g1:0.5 | a1:2 fis1:0.5 d1:0.5 | g1 a1 h1 | a1:2 d1:0.5 d1:0.5 | d2:2 h1:0.5 g1:0.5 | a1:2 fis1:0.5 d1:0.5 | g1 fis1 e1 | d1:3' },
];

function parseSong(str) {
  const items = [];
  for (const tok of str.trim().split(/\s+/)) {
    if (tok === '|') { items.push({ bar: true }); continue; }
    const [key, d] = tok.split(':');
    if (!NOTES[key]) { console.warn('Neznámý tón', key); continue; }
    items.push({ key, dur: d ? parseFloat(d) : 1 });
  }
  return items;
}

// Lekce: cesta
const LESSONS = [
  { id: 'l-intro', type: 'info', title: 'Seznámení s flétnou', emoji: '🪈', pages: [
    { e: '🐦', t: 'Ahoj! Já jsem sýkorka Fífa', p: 'Naučím tě hrát na zobcovou flétnu. Budeme hrát písničky, sbírat hvězdičky ⭐ a lepit si nálepky.' },
    { e: '✋', t: 'Jak držet flétnu', p: 'Levá ruka je nahoře, pravá dole. Palec levé ruky zakrývá dírku vzadu. Pravý palec flétnu podpírá zespodu, mezi 4. a 5. dírkou.' },
    { e: '👄', t: 'Náustek', p: 'Náustek vlož lehce mezi rty – nekousej ho, zuby se ho nedotýkají. Sedni si nebo stůj rovně a flétnu drž trochu šikmo dolů.' },
    { e: '🌬️', t: 'Jemný dech', p: 'Foukej jemně, jako když foukáš na teplý čaj. Když foukneš moc, flétna pískne. Hlubší tóny chtějí ještě jemnější dech.' },
    { e: '👅', t: 'Jazýček „dů“', p: 'Každý tón začni jazykem – jako bys potichu šeptala „dů“. Dů – dů – dů! Tak se oddělí tóny od sebe.' },
    { e: '👆', t: 'Bříška prstů', p: 'Dírky zakrývej bříšky prstů, ne špičkami. Když tón piští nebo chrčí, nějaká dírka asi není úplně zakrytá.' },
    { e: '🎤', t: 'Poslouchám tě!', p: 'Aplikace tě poslouchá mikrofonem. Až se zeptá na mikrofon, klikni na „Povolit“. Hraj kousek od počítače a v tichu.' },
  ]},
  { id: 'l-h1', type: 'note', note: 'h1', title: 'Tón H', emoji: '🟣' },
  { id: 'l-a1', type: 'note', note: 'a1', title: 'Tón A', emoji: '🔵' },
  { id: 'l-g1', type: 'note', note: 'g1', title: 'Tón G', emoji: '🟢' },
  { id: 'l-s-buchticky', type: 'song', song: 'buchticky', title: 'Horké buchtičky', emoji: '🥐' },
  { id: 'l-s-ptacek', type: 'song', song: 'ptacek', title: 'Ptačí rozcvička', emoji: '🐤' },
  { id: 'l-q1', type: 'quiz', quiz: 'staff', notes: ['g1','a1','h1'], title: 'Kvíz: G, A, H', emoji: '❓' },
  { id: 'l-c2', type: 'note', note: 'c2', title: 'Tón C²', emoji: '🔴' },
  { id: 'l-d2', type: 'note', note: 'd2', title: 'Tón D²', emoji: '🟠' },
  { id: 'l-s-beranek', type: 'song', song: 'beranek', title: 'Beránek', emoji: '🐑' },
  { id: 'l-s-oda', type: 'song', song: 'oda', title: 'Óda na radost', emoji: '🎉' },
  { id: 'l-s-rolnicky', type: 'song', song: 'rolnicky', title: 'Rolničky', emoji: '🔔' },
  { id: 'l-e1', type: 'note', note: 'e1', title: 'Tón E', emoji: '🟡' },
  { id: 'l-d1', type: 'note', note: 'd1', title: 'Tón D', emoji: '🟠' },
  { id: 'l-c1', type: 'note', note: 'c1', title: 'Tón C', emoji: '🔴' },
  { id: 'l-s-postovsky', type: 'song', song: 'postovsky', title: 'Jede, jede poštovský panáček', emoji: '🐴' },
  { id: 'l-q2', type: 'quiz', quiz: 'fingering', notes: ['c1','d1','e1','g1','a1','h1','c2','d2'], title: 'Kvíz: hmaty', emoji: '🖐️' },
  { id: 'l-f1', type: 'note', note: 'f1', title: 'Tón F', emoji: '🟩' },
  { id: 'l-s-hvezdicka', type: 'song', song: 'hvezdicka', title: 'Hvězdičko, třpyť se', emoji: '⭐' },
  { id: 'l-s-skakal', type: 'song', song: 'skakal', title: 'Skákal pes', emoji: '🐕' },
  { id: 'l-s-pec', type: 'song', song: 'pec', title: 'Pec nám spadla', emoji: '🧱' },
  { id: 'l-s-holubicka', type: 'song', song: 'holubicka', title: 'Vyletěla holubička', emoji: '🕊️' },
  { id: 'l-s-zajicek', type: 'song', song: 'zajicek', title: 'Zajíček běží po silnici', emoji: '🐇' },
  { id: 'l-s-putim', type: 'song', song: 'putim', title: 'Putimská brána', emoji: '🏰' },
  { id: 'l-s-narodil', type: 'song', song: 'narodil', title: 'Narodil se Kristus Pán', emoji: '🎄' },
  { id: 'l-fis1', type: 'note', note: 'fis1', title: 'Tón Fis', emoji: '♯' },
  { id: 'l-s-prsi', type: 'song', song: 'prsi', title: 'Prší, prší', emoji: '☔' },
  { id: 'l-s-zahradnik', type: 'song', song: 'zahradnik', title: 'Šel zahradník', emoji: '🌱' },
  { id: 'l-s-kolibala', type: 'song', song: 'kolibala', title: 'Kolíbala bába čerta', emoji: '😈' },
  { id: 'l-s-narozeniny', type: 'song', song: 'narozeniny', title: 'Všechno nejlepší', emoji: '🎂' },
  { id: 'l-s-prani', type: 'song', song: 'prani', title: 'Přejeme vám veselé Vánoce', emoji: '🎁' },
  { id: 'l-s-vaclav', type: 'song', song: 'vaclav', title: 'Dobrý král Václav', emoji: '👑' },
  { id: 'l-pulpalec', type: 'info', title: 'Půlpalec', emoji: '👍', pages: [
    { e: '👍', t: 'Kouzlo půlpalce', p: 'Na vysoké tóny potřebuješ půlpalec. Palec levé ruky pootoč tak, aby dírku zakrýval jen napůl – nehet trochu „zapíchni“ do dírky.' },
    { e: '🌬️', t: 'Trochu víc vzduchu', p: 'U vysokých tónů foukej trochu rychleji (ale pořád ne moc silně). Zkus to s tónem e² – jako e¹, jen s půlpalcem.' },
  ]},
  { id: 'l-e2', type: 'note', note: 'e2', title: 'Tón E²', emoji: '🟨' },
  { id: 'l-s-kubo', type: 'song', song: 'kubo', title: 'Bratře Kubo', emoji: '😴' },
  { id: 'l-s-kaca', type: 'song', song: 'kaca', title: 'Utíkej, Káčo', emoji: '🐈' },
  { id: 'l-s-nesem', type: 'song', song: 'nesem', title: 'Nesem vám noviny', emoji: '🐑' },
  { id: 'l-cis2', type: 'note', note: 'cis2', title: 'Tón Cis²', emoji: '♯' },
  { id: 'l-s-hajej', type: 'song', song: 'hajej', title: 'Hajej, nynej, Ježíšku', emoji: '👶' },
  { id: 'l-f2', type: 'note', note: 'f2', title: 'Tón F²', emoji: '🟩' },
  { id: 'l-s-tichanoc', type: 'song', song: 'tichanoc', title: 'Tichá noc', emoji: '🌙' },
  { id: 'l-s-pasli', type: 'song', song: 'pasli', title: 'Pásli ovce Valaši', emoji: '🐏' },
  { id: 'l-s-trikralove', type: 'song', song: 'trikralove', title: 'My tři králové', emoji: '🫅' },
  { id: 'l-s-dejbuh', type: 'song', song: 'dejbuh', title: 'Dej Bůh štěstí', emoji: '🏠' },
  { id: 'l-s-stesti', type: 'song', song: 'stesti', title: 'Štěstí, zdraví, pokoj svatý', emoji: '🍀' },
  { id: 'l-s-dedecku', type: 'song', song: 'dedecku', title: 'Dědečku, dědečku, koleda', emoji: '👴' },
  { id: 'l-s-husy', type: 'song', song: 'husy', title: 'Když jsem husy pásala', emoji: '🪿' },
  { id: 'l-s-travicka', type: 'song', song: 'travicka', title: 'Travička zelená', emoji: '🌿' },
  { id: 'l-s-nanynka', type: 'song', song: 'nanynka', title: 'Šla Nanynka do zelí', emoji: '🥬' },
  { id: 'l-s-adamek', type: 'song', song: 'adamek', title: 'Adámku náš', emoji: '👦' },
  { id: 'l-s-neni', type: 'song', song: 'neni', title: 'Ach, není tu, není', emoji: '💔' },
  { id: 'l-s-plavala', type: 'song', song: 'plavala', title: 'Plavala husička po Dunaji', emoji: '🦢' },
  { id: 'l-s-louceni', type: 'song', song: 'louceni', title: 'Loučení, loučení', emoji: '👋' },
  { id: 'l-s-muzikant', type: 'song', song: 'muzikant', title: 'Já jsem muzikant', emoji: '🎻' },
  { id: 'l-s-vdolky', type: 'song', song: 'vdolky', title: 'Pekla vdolky', emoji: '🧇' },
  { id: 'l-s-ukolebavka', type: 'song', song: 'ukolebavka', title: 'Ukolébavka (J. Brahms)', emoji: '🌜' },
];

const STICKERS = [
  ['🐦','Sýkorka'],['🦊','Liška'],['🐱','Kočička'],['🦄','Jednorožec'],['🌈','Duha'],['🍓','Jahoda'],
  ['🐼','Panda'],['🦋','Motýl'],['🌻','Slunečnice'],['🐬','Delfín'],['🍦','Zmrzlina'],['🐞','Beruška'],
  ['🦔','Ježek'],['🎀','Mašle'],['🐰','Zajíček'],['🍰','Dortík'],['🐢','Želvička'],['🌸','Kvítek'],
  ['🦉','Sova'],['🐿️','Veverka'],['🍉','Meloun'],['🐧','Tučňák'],['🎠','Kolotoč'],['🦒','Žirafa'],
  ['🐙','Chobotnička'],['🌟','Hvězda'],['🐳','Velryba'],['🍭','Lízátko'],['🦜','Papoušek'],['👑','Korunka'],
  // druhá stránka alba (od 155 ⭐)
  ['🐨','Koala'],['🦁','Lev'],['🐸','Žabka'],['🍩','Kobliha'],['🎈','Balónek'],['🐝','Včelka'],
  ['🦩','Plameňák'],['🍒','Třešně'],['🐘','Slon'],['🌙','Měsíček'],['🧁','Muffin'],['🐴','Koník'],
  ['🦚','Páv'],['🍍','Ananas'],['🐹','Křeček'],['⛵','Plachetnice'],['🌵','Kaktus'],['🐠','Rybička'],
  ['🦈','Žralok'],['🍪','Sušenka'],['🐑','Ovečka'],['🎨','Paleta'],['🍄','Houba'],['🦕','Dinosaurus'],
  ['🐯','Tygr'],['🌺','Ibišek'],['🚲','Kolo'],['🐺','Vlk'],['🍫','Čokoláda'],['🦥','Lenochod'],
  ['🎪','Cirkus'],['🐻','Medvěd'],['🌋','Sopka'],['🦢','Labuť'],['🎁','Dárek'],['🐲','Drak'],
  ['🧜‍♀️','Mořská víla'],['🏰','Zámek'],['🚀','Raketa'],['💎','Diamant'],['🪐','Planeta'],['🏆','Pohár'],
];
const STARS_PER_STICKER = 5;

// Pásky jako v karate
const BELTS = [
  { min: 0,   name: 'Bílý pásek',     color: '#f8fafc', border: '#cbd5e1' },
  { min: 10,  name: 'Žlutý pásek',    color: '#fde047', border: '#eab308' },
  { min: 25,  name: 'Oranžový pásek', color: '#fb923c', border: '#ea580c' },
  { min: 45,  name: 'Zelený pásek',   color: '#4ade80', border: '#16a34a' },
  { min: 70,  name: 'Modrý pásek',    color: '#60a5fa', border: '#2563eb' },
  { min: 100, name: 'Hnědý pásek',    color: '#a16207', border: '#713f12' },
  { min: 140, name: 'Černý pásek',    color: '#1f2937', border: '#000000' },
  { min: 180, name: 'Bronzový pásek', color: 'linear-gradient(135deg, #f0b27a, #b87333, #f0b27a)', border: '#8c5523' },
  { min: 220, name: 'Stříbrný pásek', color: 'linear-gradient(135deg, #f8fafc, #a8b3c2, #f8fafc)', border: '#7b8794' },
  { min: 260, name: 'Zlatý pásek',    color: 'linear-gradient(135deg, #fff3b0, #f5b800, #fff3b0)', border: '#c98a00' },
  { min: 310, name: 'Diamantový pásek', color: 'linear-gradient(135deg, #e0fbff, #67e8f9, #e0fbff)', border: '#0891b2' },
  { min: 360, name: 'Duhový pásek',   color: 'linear-gradient(90deg, #ef4444, #f59e0b, #facc15, #22c55e, #3b82f6, #a855f7)', border: '#7c3aed' },
];

const PRAISE = ['Skvělé!', 'Výborně!', 'Paráda!', 'Super!', 'Jsi hvězda!', 'Ty to umíš!', 'Krásný tón!', 'Bravo!', 'Jupí!'];
