# Katula Vaishnavi · Portfolio

An immersive, three-stage portfolio: a developer boot console, a WebGL warp through a
time-space tunnel, and an editorial site where every contents entry opens through its own portal.
Plain HTML, CSS and JavaScript modules. No framework and no build step, so GitHub Pages serves it as is.

Live at https://k-vaishnavi12.github.io/portfolio/

## Run locally

The scripts are ES modules, so the page needs a local server (opening `index.html` from disk won't run them):

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Structure

```
index.html        all content: boot screen, home, and the eleven notes (00 Profile ... 10 Contact)
css/style.css     tokens and themes at the top, then boot, warp, home, notes, responsive, reduced motion
js/main.js        orchestration: stages, view manager, routing (#hash), keyboard, theme, cursor
js/boot.js        stage 1: terminal sequence, particle field, floating code
js/warp.js        stage 2: Three.js tunnel (loaded lazily from a CDN) with a Canvas 2D fallback
js/portal.js      section transitions: a circular portal with a unique decoration per note
js/sections.js    per-note interactions (agents, RAG pipeline, MediCare languages, DSA lab, toolkit)
assets/           resume.pdf
```

## How it behaves

- The intro runs once per browser session. Deep links such as `/#rag` skip straight to that note,
  and **Replay intro** on the home page plays it again.
- Keys: `←` `→` move between notes, `0`–`9` jump to a note, `Esc` returns to the index.
- **Invert** switches between the paper and carbon themes with a circular wipe; the choice is saved.
- With `prefers-reduced-motion`, the warp is skipped and portals become a simple cross-fade.
- If JavaScript fails, the page falls back to a plain, scrollable document.

## Project details

Project descriptions and links are maintained in index.html and connect each writeup to its source repository.

1. **AmazonQA-RAG**: the published RAGAS chart reports Base → RAG + Base → Fine-tuned faithfulness of 0.61 → 0.78 → 0.86 and answer relevancy of 0.55 → 0.74 → 0.83. For the two retrieval systems, context precision is 0.71 → 0.71 and context recall is 0.68 → 0.69. Base retrieval metrics are not applicable.
2. **PatientFlow AI**: XGBoost estimates cancellation risk, and LightGBM quantile models forecast wait times; FastAPI serves predictions persisted in MySQL.
3. **Contact**: GitHub, LinkedIn, résumé, and demo links are listed on the Contact page.

## Editing content

- **Add a note:** copy a `<section class="view dim">` block, give it an `id`, `data-label`,
  `data-portal` (one of the styles in `js/portal.js`) and `data-acc` (accent colour), then add the id
  to `ORDER` in `js/main.js` and an entry to the contents list.
- **Toolkit links:** each tool's `data-in` lists the note ids that use it.
- **Resume:** replace `assets/resume.pdf`.
