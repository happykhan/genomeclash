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
- **Curation**: `data/reference_genomes.json` pins 54 records, deck numbers, Gram labels and phyla. `data/curation.csv` provides species names, strain labels and factoids keyed by assembly accession. The ANI match is retained as metadata only.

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
npm run build-pdf
```

The three numbered A4 PDFs each contain 18 different species on two sheets.
Theme names live in `data/themes.json`. The combined PDF uses six sheets.
Print long-edge duplex at 100%. The press PDF alternates
individual fronts and backs at 63.5 × 88.9 mm trim with 3 mm bleed and crop marks.
Both embed the project fonts. The press artwork uses RGB; confirm the printer's
required colour profile and proof a card before a full run. The Helix Ace SVG
is in `public/helix-ace.svg`; its 1024 px render `app/icon.png` also supplies the backs.

### 6) Balance analysis

Open `/deck` and sort by highest win rate. Each card faces every other card on each stat.
The rate is wins divided by all comparisons, including ties. The game uses displayed
precision and rewards earlier release dates. The computer randomly samples two stats
and chooses whichever gives its card more wins against the selected deck.
Run `npm test` with Node 24 to check these rules and match progression.
Run `npm run balance` for CSVs and plots under `data/balance/`.

## Data outputs

The generated table includes, at minimum:
- `species`
- `species_ani`
- `display_species`
- `display_strain_name`
- `genome_size_mb`
- `genes_per_mb`
- `gene_overlap_pct`
- `gc_content_pct`
- `coding_dna_pct`
- `pseudogenes`
- `trna_per_mb`
- `rrna_per_mb`
- `release_date`
- `factoid`

Plus additional metadata when available (assembly accession, taxonomy id, assembly level, release date, etc.).

## Notes
- Densities use the full assembly length before rounding. Genes/Mb counts GFF `gene` rows and rounds down. RNA densities count the corresponding RNA features. Pseudogenes use the NCBI count or GFF `pseudogene` rows when absent.
- Gene overlap uses consecutive pairs in coordinate order within each sequence, across both strands, without wrapping. Coding DNA is the union of CDS intervals with a protein ID, divided by assembly length.
- Decimal stats round once to two places. The earliest GenBank release wins.
- The reference table pins `genbank_accession` and `genbank_release_date`. Match chromosomes via NCBI Datasets `sequence_reports` and use NCBI Nucleotide ESummary `createdate` for the unversioned GenBank accession. Exclude plasmids and drafts. For multiple chromosomes use the date all were available. Where a complete set of earlier sections predates the merged record, `genbank_sections` identifies that set. Publication dates can differ.
- The generated `release_date` is the scored date. `assembly_release_date` retains the assembly version date. Missing GenBank dates stay unscored.
- In curation CSV factoids, enclose scientific names in asterisks, e.g. `*E. coli*`. Both renderers use the resulting alternating plain and italic `factoid_parts`. The `factoid` field remains plain text.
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
