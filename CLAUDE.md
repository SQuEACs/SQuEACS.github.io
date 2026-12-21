# Notes for working on this site

## Live games and their teacher versions

Whenever a live game is changed, make the same change to its teacher/classroom version in the same pull request.

- **Tadpole Trek**: the live game is `tadpole-game.html`; the unlisted classroom edition is `tadpole-classroom.html` (with `tadpole-teachers.html` and `tadpole-worksheets.html`). Both pages load the same `tadpole-game.js` (the classroom page sets `window.TG_CLASSROOM`), so a script change reaches both, but page markup, help text, and the `?v=` cache-busting numbers on `tadpole-game.js` and `styles.css` must be updated on both pages. Check whether the teacher guide or worksheets describe the thing you changed.
- **Mammal Mystery**: the live game is `mammal-mystery.html`; the unlisted classroom edition is `mammal-mystery-classroom.html` (with `mammal-mystery-teachers.html`, `mammal-mystery-coloring.html`, and the PDF built by `tools/build_mammal_mystery_pdf.js`). Both pages load the same `mammal-mystery-art.js`, `-data.js`, `.js`, and `.css` (the classroom page sets `window.MM_CLASSROOM`); bump `?v=` on both pages and in `sw.js`.
- **Skull Detective** (unlisted for now: not in the menu, home page, sitemap, or `sw.js`, and set to noindex): the live game is `skull-detective.html`; the unlisted classroom edition is `skull-detective-classroom.html` (with `skull-detective-teachers.html`). Both load the same `skull-detective-data.js`, `-art.js`, `.js`, and `.css` (the classroom page sets `window.SD_CLASSROOM`); bump `?v=` on both pages (and in `sw.js` once listed). Lab CT renders go in `assets/skull-detective/` and are listed under each skull's `ct` in the data file.
- **Inside the Tadpole** (unlisted for now, same as Skull Detective): the live game is `inside-the-tadpole.html`; the unlisted classroom edition is `inside-the-tadpole-classroom.html` (with `inside-the-tadpole-teachers.html`). Both load the same `inside-the-tadpole-data.js`, `-art.js`, `.js`, and `.css` (the classroom page sets `window.TP_CLASSROOM`); bump `?v=` on both pages (and in `sw.js` once listed). Real CT slice images go in `assets/inside-the-tadpole/` and are listed in `CT` in the data file.
- **Anatomy Lab** (listed in the menu, home page, Open Science games, and sitemap; no offline play): the live lab is `anatomy-lab/index.html`, a grades 4-8 lab with four stations (Inside the Tadpole, Skull Detective, a fossil timeline, Build-a-Chimera); the unlisted classroom edition is `anatomy-lab/classroom.html` (with `anatomy-lab/teachers.html`). Both load the same `anatomy-lab/lab.js` and `lab.css` (the classroom page sets `window.AL_CLASSROOM`); bump `?v=` on both pages. It also loads `../inside-the-tadpole-data.js` and `-art.js`, so check it still works when those change. The visit-counter address is in `lab.js` as well as `script.js`; the classroom edition sends nothing.
- **Let's Decuss Neuroanatomy** (formerly Neuraxis Run; unlisted, same as Skull Detective; share by link only): `neuraxis-run/index.html` (plus `join.html` for phone play and `pinball-fun.html`), a 3D neuroanatomy pathways app for med students. Self-contained (three.js from jsdelivr). Diagrams only: the stained slices (course material, likely Haines atlas) must not be published here, so `HAS_SLICES` stays false. No classroom edition.
- **Otter Evolution**: `otter-game.html` and `otter-game.js`. It has no teacher version yet; if one is added, the same rule applies.

GitHub Pages serves `main` directly, so changes go live when merged.

## Offline play

`sw.js` saves the game files on tablets. When you add a file a game needs or bump its `?v=`, update `CORE` in `sw.js` and bump `VERSION`. QR codes for `tablet-install.html` live in `assets/qr/` (made with the Python `segno` package).

## Versions and changelog

Every game release gets an entry in `CHANGELOG.md` (in the same pull request) and, after it merges, a tag on `main` named `<game>-v<number>`: `mammal-mystery`, `otter-evolution`, `tadpole-trek`, `skull-detective`, `inside-the-tadpole`, `anatomy-lab`, `neuraxis-run`. Push tags with `git push origin <tag>`.
