# Rusta Rampage: promo site

The site of the game at https://patternity.dev/rusta-rampage-promo/ in English and
Russian. Downloads are in [Releases](https://github.com/Patternity/rusta-rampage-promo/releases).

`src/words.json` holds all texts, `python3 build.py` writes `index.html` and
`ru/index.html` from them. Everything else is in `assets/`. Fonts: Dela Gothic One
and Rubik, SIL Open Font License, see `assets/fonts/`.

Little Rusta and Cargo walk around the page: `assets/ebiks.js`, on the MicroMascot
Engine (MIT, https://github.com/Patternity/MicroMascot). `npm install` gets it, and
`build.py` copies it to `assets/micromascot/`, which is what the page uses.
