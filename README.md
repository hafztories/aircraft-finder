# Aircraft Finder

A free, static aircraft reference finder built from the supplied `Copy of Quick_Ref_AC_TYPES.xls` workbook. The site loads `data/aircraft_master.json`; it does not require Firebase, sign-in, or a paid service.

## Run locally

1. Install Node.js 22.12 or newer.
2. Run `npm install` once.
3. Run `npm run dev` and open the local address printed by Vite.

To produce a static site, run `npm run build`. The generated site is in `dist/`. `npm run preview` serves that build locally.

## What the data means

- The master file contains all 577 rows from the workbook's `Aircraft Database` sheet. Each row retains its original cell values, source row, and a generated internal ID.
- Codes are kept as strings. Repeated 5-character-code values are preserved because they can represent distinct aircraft records.
- Empty source cells stay empty in the source values and display as “Not provided”. A displayed zero is a source zero.
- The workbook does not define the units for dimensions or minimum ground time. The interface therefore labels these as source values and does not convert them.
- The workbook does not define the meanings of family, engine-type, or body-type codes. The interface shows their codes without assigning labels.
- Records with audit findings remain in the finder. They are marked “Needs review”; see `data/aircraft_review_queue.json` and `WORKBOOK_AUDIT.md`.
- No photographs have been independently sourced or licensed yet. The gallery area uses an original aircraft outline and only displays a photo if a verified image reference is added to the master record with its source and license information.

## Features

- Search by aircraft name and workbook codes; filter by family, engine code, and body code.
- Inspect source fields and provenance, save favorites in this browser, and compare up to three records.
- Export the current results to CSV or use the browser's print dialog to save a PDF.
- Browse a learning center covering the workbook's field limitations and code cautions.

Favorites are stored locally in the browser and are not synced. The project contains no admin login or write access to the public data.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds the site and deploys `dist/` when pushed to `main` or started manually. Vite uses `/` for user or organization pages and derives the repository path for project pages from GitHub Actions' `GITHUB_REPOSITORY`. In the repository settings, select **Settings → Pages → GitHub Actions**. No repository has been initialized or pushed from this workspace.

## Data maintenance

`node scripts/build_aircraft_master.mjs` rebuilds the normalized master, review queue, collision report, and import manifest from the audited CSV extract. Review `WORKBOOK_AUDIT.md` before changing normalization rules or adding external aircraft facts.
