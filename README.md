# 🐦 Flétnička

A Czech web app that teaches children to play the **soprano recorder (zobcová flétna, baroque fingering)**.
It listens through the microphone and has lessons, songs (including Czech folk songs and carols), a fingering chart, games, a tuner and a metronome.
Progress is saved in the browser. There is no account and no server.

The design and the comparison with similar apps are in [DESIGN.md](DESIGN.md).

## Running locally

Double-click `start.command`, or run:

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765. The microphone only works on `localhost` or `https://`.

## GitHub Pages

1. Push this repository to GitHub.
2. Go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.
3. The app will be at `https://<username>.github.io/<repo>/`.

## Login and cloud backup (Firebase)

Optional. Once you fill in `js/firebase-config.js`, the app asks for an email and password, and progress syncs between devices.
See [FIREBASE.md](FIREBASE.md) for the setup.

## Releasing

Before each commit that changes `css/` or `js/`, run `scripts/bump-version.sh`. It updates the `?v=` version in `index.html`, so browsers fetch the new files right after the push and don't wait for their cache to expire. The running version is shown in **Pro rodiče**.

## Adding a song

Add an entry to `SONGS` in `js/data.js`. Notes are written as `key:beats` (`g1:2` = g¹ half note), and `|` is a bar line.
Available notes: `c1 d1 e1 f1 fis1 g1 a1 b1 h1 c2 cis2 d2 e2 f2 g2 a2`.

## Rozpoznávání tónů

Výšku tónu měří algoritmus YIN (`js/audio.js`). Oktávu navíc ověřuje malá neuronová síť
[CREPE](https://github.com/marl/crepe) (MIT licence), která běží v prohlížeči přes TensorFlow.js.
Obojí je přímo v repozitáři (`js/vendor/`), načítá se až se zapnutím mikrofonu (≈ 3,4 MB, pak z cache).
Když se síť nenačte, aplikace funguje dál jen s YIN.
