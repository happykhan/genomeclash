# Genome Clash

[Play Genome Clash](https://genomeclash.happykhan.com)
![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
![Pixi](https://img.shields.io/badge/pixi-enabled-4c1?logo=conda-forge&logoColor=white)

Genome Clash is a browser-based, educational genomics card game. It turns bacterial genomes into stat-comparison trading cards built from automatically computed genome metrics.

## Architecture (short)
- **Taxid summary**: `scripts/taxid_reference_table.py` reads `taxids` and resolves each taxid to a reference genome accession + metadata (summary only).
- **Data pipeline**: `scripts/genome_metrics.py` downloads each referenced assembly, computes metrics from sequence + annotation files, and emits a single JSON/CSV table.
- **Web app**: Next.js bundles the JSON deck at build time. Solo and two-phone matches save progress locally. The deck explorer supports search, side-by-side comparison and stat definitions.
- **Print & play**: `scripts/print_cards_pdf.py` builds a ready-to-print PDF of all cards (A4, standard 2.5\" × 3.5\" size).
- **Curation**: `data/reference_genomes.json` pins the 34 reviewed records, Gram labels and phyla. `data/curation.csv` provides species names, strain labels and factoids keyed by assembly accession. The ANI match is retained as metadata only.

## Cloudflare deployment

Use Node 24 and a shell that supports POSIX environment variables. Run `npm ci`,
then `npx wrangler@4.176.0 login` if needed. Run `npm run deploy` to export
the site to `out/` and publish it to the production Cloudflare Pages project.
This is a manual deployment; pushing to GitHub does not publish.

## Quick start

### 1) Install NCBI Datasets via pixi

```bash
pixi install
```

### 2) Review candidate records (optional)

```bash
npm run taxid-summary -- --taxids taxids
```

The sample `taxids` list is separate from the published deck. Results go to
`data/reference_candidates.json`. Check the organism, strain, taxonomy and Gram
label before making any changes to the published selection.

### 3) Generate genome metrics

```bash
npm run genome-metrics -- \
  --input-table data/reference_genomes.json \
  --out-json public/data/genomes.json \
  --out-csv data/genomes.csv
```

This command downloads each assembly from the reference table, calculates genome-wide metrics, and writes a single table.

### 4) Run the web app

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### 5) Build the print-and-play PDF

```bash
npm run build-pdf -- --input public/data/genomes.json --output public/print/genome-clash-cards.pdf --include-backs
```

The PDF generator expects these font files to match the web UI typography:
- `fonts/Space_Grotesk/static/SpaceGrotesk-Regular.ttf`
- `fonts/Space_Grotesk/static/SpaceGrotesk-Bold.ttf`
- `fonts/IBM_Plex_Serif/static/IBMPlexSerif-Regular.ttf`
- `fonts/IBM_Plex_Serif/static/IBMPlexSerif-SemiBold.ttf`

### 6) Balance analysis

Open `/deck` and sort by highest win rate. Each card faces every other card on each stat.
The rate is wins divided by all comparisons, including ties. The game uses displayed
precision and rewards earlier release dates. The computer randomly samples two stats
and chooses whichever gives its card more wins against the full deck.
Run `npm test` with Node 24 to check these rules and match progression.

## Data outputs

The generated table includes, at minimum:
- `species`
- `species_ani`
- `display_species`
- `display_strain_name`
- `genome_size_mb`
- `total_cdss`
- `pseudogenes`
- `trna`
- `gc_content_pct`
- `is_elements_per_mb`
- `factoid`

Plus additional metadata when available (assembly accession, taxonomy id, assembly level, release date, etc.).

## Notes
- The IS element count is estimated from annotations using a transparent heuristic (mobile element features or transposase/insertion-sequence keywords). See `scripts/genome_metrics.py` for details.
- Rebuild the app after changing `public/data/genomes.json`.

## Local files
- Taxid summary: `scripts/taxid_reference_table.py`
- Data pipeline: `scripts/genome_metrics.py`

## End-to-end workflow
1) Review the pinned deck in `data/reference_genomes.json`.
2) Check display names and factoids in `data/curation.csv`.
3) Run `npm run genome-metrics -- --input-table data/reference_genomes.json`.
4) Run the app (`npm run dev`) or build the PDF (`npm run build-pdf -- --include-backs`).
- Curation: `data/curation.csv`
- Web app: `app`, `public`
