# SynapseMD — Offline-First USMLE Step 1 ↔ Step 2 CK Assimilation Engine

A free, zero-backend, **offline-ready PWA** built with React + Vite + Vanilla CSS + IndexedDB. Host it anywhere for **$0** (GitHub Pages, Cloudflare Pages, Netlify) or run it completely offline on your laptop/phone.

## Features
- **Modular question packs** (`public/packs/*.json`) — ships with **48 original integrated Step 1 ↔ Step 2 CK vignettes** across 8 packs (Cardio/Pulm/Renal, Endo/GI/Heme, Neuro/ID/OB/Psych, Pharm/Biostats/Ethics, Micro/Immuno/Onc, Renal/Cardio/Pulm II, GI/Endo/MSK/Derm, and Peds/OB/Neuro/Psych II).
- **SM-2 Spaced Repetition** — rate each reviewed case (`Again / Hard / Good / Easy`) to schedule active recall automatically in a live **Due Queue**.
- **Custom block builder** — Tutor or Timed Exam mode (`90s/item`), sizes `5 / 10 / 20 / 40 / All`, filter by pack, organ system, unused, SM-2 due, incorrect, or flagged.
- **Exam workbench tools** — stem text highlighting, choice strikethrough (`×` or right-click), Flag for Review, searchable USMLE lab reference, clinical & biostats calculators (`Anion Gap + Winter's`, `Corrected Na+`, `Osmolar Gap`, `A-a Gradient`, `NNT/ARR/RRR`, `PPV/NPV`), keyboard shortcuts, and dark/light theme.
- **Image attachments** — upload ECGs, CXRs, smears, or histology on custom cases (auto-compressed client-side into IndexedDB).
- **Bulk CSV / TSV / JSON import** — load whole spreadsheets, packs, or Anki-exported tables with live preview + template download.
- **Offline backup/restore** — export/import full JSON backups to sync across devices with zero server cost.

## Local Development
```bash
npm install
npm run dev
```

## Free $0 Hosting on GitHub Pages
1. Create a new GitHub repository (e.g., `synapsemd`).
2. Push this project to the `main` branch.
3. In **Repository Settings → Pages**, set **Source** to **GitHub Actions**.
4. The included `.github/workflows/deploy.yml` builds and publishes automatically to `https://<your-username>.github.io/synapsemd/`.

## Adding More Question Packs
1. Add a new JSON array file in `public/packs/` (matching the schema of existing packs).
2. Register it in `public/packs/index.json` (and optionally `public/sw.js` `CORE_ASSETS` for offline pre-caching).
3. Or import `.json` / `.csv` / `.tsv` packs right inside the **Mastery → Import CSV/JSON** UI.
