# Foundation Models for Brain MRI: Model Tracker

A companion resource to the review *Foundation models for brain MRI: a structured review of models, pretraining data, preprocessing and readiness for use* (manuscript in preparation).

The site lists model families of foundation models (FMs) for brain MRI. For each family it shows how the family meets the review's operational FM criteria (C1–C4), what data it was pretrained on, and what is needed to reuse it: code, weights, licence, weights host, preprocessing and input requirements. Every value comes with its status code and source.

**Status:** draft. Entries were extracted with AI assistance; a human audit of a stratified sample is under way. FM classifications are provisional. Performance metrics are deliberately not shown, because results from different papers do not share a benchmark.

**Maintenance:** the site is maintained by the authors of the review. To suggest a model or a correction, contact the authors.

## Pages

| File | Content |
|---|---|
| `index.html` | Model tracker: one row per family, with search, filters, sorting, CSV download and per-family details (records, C1–C4 evidence, extracted values) |
| `readiness.html` | Reuse readiness: code, weights, licence, host, preprocessing and inputs per family |
| `methods.html` | How the data were collected, the FM definition, classifications, categories and status codes |
| `assets/style.css`, `assets/app.js` | Styles and behaviour (plain CSS and JavaScript, no build step, no external requests) |
| `assets/data.js` | Data, generated from the review's extraction tables; do not edit by hand |

## Updating the data

The data file is generated in the (private) working repository of the review with `python3 scripts/build_site.py`, which reads `extraction/model-families.csv`, `extraction/fulltext-eligibility.csv`, `extraction/fulltext-extraction.csv`, the taxonomy labels in `docs/scope-options.md`, citation metadata in `literature/references.bib` (matched by DOI, arXiv ID or title) and the manuscript title, and writes `assets/data.js`, which is then copied here. Nothing is typed into the site by hand.

**Live page:** https://lucia-barros.github.io/brain-mri-fm-tracker/

## Viewing

Open `index.html` in a browser (it works from disk, without a server), or serve the folder with any static host, such as GitHub Pages.

## Citation

Citation details will be added when the review is published.
