# Flétnička – design

A Czech-language web app that teaches a 9-year-old to play the **soprano recorder (zobcová flétna, baroque fingering)**.
It runs locally in a browser on the Mac. Progress is saved in the browser (localStorage), with no account and no internet needed.

## 1. Synthesis of similar apps

| App | What it does well | What we borrow |
|---|---|---|
| **Yousician** (guitar, piano, ukulele, ...) | Listens through the microphone and gives instant right/wrong feedback, a gamified path, stars per song | Mic pitch detection, a star score (1–3) per song and lesson, a play-in-tempo mode |
| **Simply Piano / Simply Flute** | A guided path of short lessons, and a **wait mode** where the song only moves on when you play the right note | Lesson path, wait mode ("Čeká na tebe"), a "listen first" demo |
| **Flute Master / Recorder Master** (recorder apps) | Interactive **fingering chart**, colour-coded notes, a song library with fingering under each note | Tap-to-see fingering chart, coloured notes, the current fingering shown big while you play |
| **Tonestro** (wind instruments) | Real-time pitch feedback, a tuner, practice tracking for parents | Tuner (ladička), daily practice minutes and a 7-day chart for parents |
| **Recorder Karate** (a classic US school method) | Coloured **belts** as motivation | Belt ranks (bílý → černý, then bronzový → duhový pásek) earned by stars |
| **Duolingo (incl. Duolingo Music)** | Streaks, a daily goal, a mascot, short sessions, confetti | Daily streak 🔥, a 10-minute daily goal, the mascot "sýkorka Fífa", stickers, celebrations |
| **Musicca / Note Rush** (note reading) | Quick note-reading drills | "Poznej notu" quiz on the staff, plus a fingering quiz and an ear-training quiz |
| **Method books (e.g. "B-A-G first")** | Start with H, A, G, which only use the left hand, then add notes one by one | The lesson order: h¹ a¹ g¹ → c² d² → e¹ d¹ c¹ → f¹ → fis¹ → e² (half thumb) |

## 2. Feature list (as built)

1. **Cesta (lesson path)**: 21 short lessons. Lessons unlock one after another, Duolingo-style. There are four types:
   - *Info*: picture cards (how to hold the recorder, breathing, tonguing "dů", the half-thumb hole)
   - *Nový tón* (new note): shows the note on the staff, a big fingering picture and a sound demo, then "play it 5×" with the microphone
   - *Písnička* (song): play-along with the microphone
   - *Kvíz* (quiz): a note-reading quiz
2. **Písničky (songs)**: 81 public-domain melodies and exercises (carols, folk songs, classics, duets, scales), including:
   - 🎄 Czech carols: Narodil se Kristus Pán, Nesem vám noviny, Hajej, nynej, Ježíšku
   - 🌾 Czech folk songs: Skákal pes, Když jsem já šel tou Putimskou branou
   - other songs: Óda na radost, Rolničky, Bratře Kubo and more

   The folk songs and carols come from scores on Czech, German and English Wikipedia, transposed so they need no B♭ fingering. Each song has three modes:
   - 🔊 *Poslechnout*: the app plays the song and highlights each note
   - 🐢 *Čeká na tebe* (wait mode): moves on only after the correct note is heard
   - 🎵 *V tempu* (in tempo): metronome count-in, then scored on hits
3. **Hmatník (fingering chart)**: every note from c¹ to d³ (except cis³; Dolmetsch baroque chart), with a sound demo, tips for fork fingerings and the half thumb, and a "check me" mic test.
4. **Hry (games)**: *Zahraj tón* (play the note, mic), *Poznej notu* (read the staff), *Poznej hmat* (fingering → note), *Co slyšíš?* (ear training).
5. **Ladička (tuner)**: shows the note name and a needle in cents.
6. **Metronom**: 40–160 BPM, 2/3/4 beats per bar, with a visible beat.
7. **Motivation**: stars, a sticker every 5 stars, karate-style belts, a daily streak, a daily goal ring, confetti.
8. **Pro rodiče (settings)**: name, minutes practised over the last 7 days, octave tolerance, note names and colours, an unlock-all switch, reset.

## 3. Didactic choices

- Note names are Czech (c d e f g a **h**, b = B♭), with octave marks (c¹, c²).
- A soprano recorder sounds an octave above the written note. Pitch detection subtracts 12 semitones.
- **Octave tolerance** is on by default, so a child who overblows still gets credit. A parent can turn it off for stricter checking. With it off, the app shows the tip "Foukej jemněji" (blow more gently).
- Notes from fis² up are strict about the octave even with tolerance on, otherwise g¹ would pass as g².
- The path ends with an advanced part: rests, scales, legato/staccato, b¹, gis¹, fis², g², a². The "Těžší" switch in a song hides colours, note names and fingerings.
- The master part adds long tones (steadiness = standard deviation in cents), staccato/legato (measured from loudness), random sight-reading melodies, and duets where the app plays the second voice (headphones needed in tempo mode).
- CREPE only covers up to about h² (1975 Hz sounding), so c³ and d³ rely on YIN alone.
- The microphone ignores itself while the app plays a demo, so the demo never counts as her playing.
- Every mic exercise has a "Zahrála jsem to" (I played it) button for when the microphone is unavailable.

## 4. Tech

Plain HTML, CSS and JS, with no build step and no dependencies.
- `js/data.js`: notes, fingerings, songs, lessons, stickers, belts
- `js/audio.js`: Web Audio flute-like synth, metronome click, YIN pitch detector
- `js/app.js`: screens, games, state

Run it with `./start.command` (double-click in Finder). This starts a local server at http://localhost:8765. The microphone needs localhost or https.

Adding a song: add an entry to `SONGS` in `js/data.js`. Notes are written as `key:beats`, e.g. `g1:1 a1:0.5 h1:2 |`.
