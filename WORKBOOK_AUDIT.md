# Aircraft Finder workbook audit

**Phase:** 1 — inspection only  
**Audited:** 2026-12-03  
**Source:** `Copy of Quick_Ref_AC_TYPES.xls` (the workbook provided for this audit)

No aircraft records were edited, removed, or externally verified during this audit. The workbook opened in Excel Compatibility Mode. I did not run its legacy macros or convert/save the `.xls` file. Its original visible/hidden worksheet state has been restored.

## Workbook inventory

There are 10 worksheets. The two lookup pages were visible when opened; the other eight were hidden.

| Worksheet | Observed role | Records / used range |
|---|---|---:|
| `Aircraft Finder` | Single-aircraft lookup form; current query `73W` returns one result | 1 current lookup result; not a record table |
| `Aircraft Type Finder Codeswise` | Family-code lookup form with a 498-row output area; current input `F` returns 6 records | 6 current results; rows 4–501 are formula/output slots, not 498 source records |
| `Aircraft Type` | Full aircraft type table, alternate column order | 577 rows (2–578) |
| `Aircraft Database` | Full aircraft table, recommended canonical source | 577 rows (2–578) |
| `A` | Family-code extract with serial number | 201 rows (2–202) |
| `B` | Family-code extract with serial number | 112 rows (2–113) |
| `C` | Family-code extract with serial number | 150 rows (2–151) |
| `D` | Family-code extract with serial number | 66 rows (2–67) |
| `E` | Family-code extract with serial number | 40 rows (2–41) |
| `F` | Family-code extract with serial number | 6 rows (2–7) |

The `Aircraft Type Finder Codeswise` sheet has six valid results for `F`; the remaining output slots display formula errors such as `#N/A`. Those are unused lookup slots, not missing aircraft records. `Aircraft Finder` currently displays code `73W` (Boeing B737-700 Winglets (BBJ)).

## Column headings

### `Aircraft Database`

1. Air Craft Family Code
2. Aircraft Type 3-Letter Code
3. Aircraft Type 5-Letter Code
4. Aircraft ICAO Code (modified)
5. Aircraft Identifier
6. Wingspan
7. Length
8. Height
9. Number of Seats
10. Engine Type
11. Number of engines
12. A/C-Body type
13. Minimum ground time

### `Aircraft Type`

1. Aircraft Type 3-Letter Code
2. Aircraft Type 5-Letter Code
3. Aircraft ICAO Code (modified)
4. Aircraft Identifier
5. Wingspan
6. Length
7. Height
8. Number of Seats
9. Engine Type
10. Number of engines
11. Air Craft Family Code
12. A/C-Body type
13. Minimum ground time

### `A`, `B`, `C`, `D`, `E`, and `F`

These six family extracts share the same 14-column layout:

1. SL.NO
2. Air Craft Family Code
3. Aircraft Type 3-Letter Code
4. Aircraft Type 5-Letter Code
5. Aircraft ICAO Code (modified)
6. Aircraft Identifier
7. Wingspan
8. Length
9. Height
10. Number of Seats
11. Engine Type
12. Number of engines
13. A/C-Body type
14. Minimum ground time

### Lookup pages

`Aircraft Finder` is a form rather than a catalogue. It accepts an aircraft type code and shows: Aircraft Type 5-Letter Code, Aircraft ICAO Code (modified), Aircraft Identifier, Wingspan, Length, Height, Number of Seats, Engine Type, Number of engines, Air Craft Family Code, A/C-Body type, and Minimum ground time. The input area is labeled “Enter AC TYPE” and “AC Finder with IATA Code.”

`Aircraft Type Finder Codeswise` has a family-code input, a sequence column (1–498), and these result headings: Aircraft Type 3-Letter Code, Aircraft Type 5-Letter Code, Aircraft ICAO Code (modified), Aircraft Identifier, Wingspan, Length, Height, Number of Seats, Engine Type, Number of engines, A/C-Body type, and Remarks.

## How the sheets relate

- `Aircraft Database` is the best import candidate: it has one 13-field row per type and is internally consistent for the two final records described below.
- `Aircraft Type` contains another 577-row table with a different column order. Its last two rows are misaligned and need reconciliation against `Aircraft Database` before import.
- `A`–`F` appear to be family-specific extracts of the main data. Their counts total 575, matching the 575 master rows that have a family code. They should be used for cross-checking, not imported as additional aircraft.
- `Aircraft Finder` is a one-code lookup. `Aircraft Type Finder Codeswise` is a multi-result family-code lookup.

## Duplicate and inconsistency findings

- **Exact duplicate aircraft rows:** 0 in `Aircraft Database`.
- **3-letter codes:** all 577 are populated and distinct in this workbook. Some values are numeric-only, so store codes as text.
- **5-letter-code field:** the heading says “5-Letter,” but the observed values are 3 or 4 characters (57 and 520 records, respectively). Seven values begin with zero, including `0A4`, `0D7`, `0M7`, `0A7`, `0C2`, `0P3`, and `0C5`.
- **Repeated 5-letter-code values:** 63 values repeat, accounting for 108 additional rows. These often refer to distinct models or variants, such as four Fokker F28 variants under `F28`, or passenger/freighter variants under shared codes. Do not merge or deduplicate records by this field.
- **Repeated modified ICAO codes:** `B722F` occurs on rows 435 and 438; `DC10F` occurs on rows 511 and 525. Keep the source code and record identity separately for review.
- **`Aircraft Type` alignment issue:** rows 577–578 split slash-separated identifiers across two cells. Row 577 has `Storch` in `Aircraft Identifier` and `Fly Synthesis` in the `Wingspan` column; row 578 similarly splits `Bombardier / Regional Jet CRJ-1000`. The following specification values shift one column right. `Aircraft Database` stores each complete identifier in one cell.
- **Blank displayed as zero:** `Aircraft Finder` shows minimum ground time `0` for `73W`, while that field is blank for the corresponding row in `Aircraft Database`. Treat this as a likely blank-to-zero lookup behavior, not a verified zero-minute value.

## Missing and questionable data

Counts below are from the 577 rows in `Aircraft Database`; blanks are not filled by inference.

| Field | Blank values | Other observation |
|---|---:|---|
| Air Craft Family Code | 2 | Rows 577–578: `STC` Storch / Fly Synthesis; `CRK` Bombardier / Regional Jet CRJ-1000 |
| Aircraft Type 3-Letter Code | 0 | 577 distinct values |
| Aircraft Type 5-Letter Code | 0 | 63 repeated values; lengths do not match the heading |
| Aircraft ICAO Code (modified) | 527 | 50 populated; two repeated values |
| Aircraft Identifier | 0 | 577 distinct values |
| Wingspan / Length / Height | 0 / 0 / 0 | All values are numeric; the workbook does not state units |
| Number of Seats | 57 | 73 additional records explicitly contain `0`; preserve zero separately from blank |
| Engine Type | 0 | Values are coded (`P`, `H`, `J`, `T`); no legend was found in the worksheet inventory |
| Number of engines | 2 | Missing on the same two rows with blank family code |
| A/C-Body type | 0 | Values are coded (`L`, `M`, `H`); no legend was found in the worksheet inventory |
| Minimum ground time | 576 | Only row 501 (`Airbus A300ST Beluga`) contains a value (`20`); units are not stated |

The two unassigned records are not present in the `A`–`F` extracts. Keep both records for manual review instead of dropping them. Dimensions, engine/body codes, and ground-time units need source documentation before publication; no values should be guessed.

## Proposed normalized master structure

- **`aircraft_types`**: one record per distinct source type/variant, with an internal ID, raw identifier, nullable family code, and verification status. Keep manufacturer/model/variant separate only after they are verified.
- **`aircraft_codes`**: one row per original code field and value (`code_system`, `value_text`, modified flag, source field). Store every code as a string. Do not make the repeated 5-letter or modified ICAO values globally unique.
- **`aircraft_specs`**: wingspan, length, height, seats, engine-type code, engine count, body-type code, and minimum ground time. Preserve blank and explicit-zero values distinctly; store units as unknown until verified.
- **`aircraft_families`**: family code and verified label/meaning. Keep an unknown or missing family nullable; do not infer what A–F mean.
- **`source_provenance`**: workbook version, original worksheet, Excel row, and the unmodified source values for every imported record. Use a repeatable source key so re-importing the same workbook does not create new copies.
- **`media_sources`**: image/illustration reference, creator, license, attribution, and verification status, kept separate from aircraft specifications.

Recommended import approach: use `Aircraft Database` as the primary source table, reconcile it against `Aircraft Type` and the six family extracts, and create one imported record per `Aircraft Database` row. Preserve all 577 rows—including the two unassigned rows—and flag the unresolved items for review. No records have been rejected or normalized in this Phase 1 audit.
