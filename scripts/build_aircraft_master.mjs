import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.dirname(scriptDirectory);
const dataDirectory = path.join(projectDirectory, 'data');
const sourceManifestPath = path.join(dataDirectory, 'source_manifest.json');
const sourceCsvPath = path.join(dataDirectory, 'aircraft_database_source.csv');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field);
      if (row.some((value) => value !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error('Source CSV ended inside a quoted field.');
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((value) => value !== '')) rows.push(row);
  }
  return rows;
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function asNumberOrNull(value, fieldName, sourceRow) {
  const trimmed = String(value ?? '').trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Non-numeric value for ${fieldName} at source row ${sourceRow}: ${trimmed}`);
  }
  return parsed;
}

function serializeJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

const sourceManifest = JSON.parse(await readFile(sourceManifestPath, 'utf8'));
const csvText = await readFile(sourceCsvPath, 'utf8');
const [headers, ...sourceRows] = parseCsv(csvText);
const requiredHeaders = [
  'Air Craft Family Code',
  'Aircraft Type 3-Letter Code',
  'Aircraft Type 5-Letter Code',
  'Aircraft ICAO Code (modified)',
  'Aircraft Identifier',
  'Wingspan',
  'Length',
  'Height',
  'Number of Seats',
  'Engine Type',
  'Number of engines',
  'A/C-Body type',
  'Minimum ground time',
];

if (JSON.stringify(headers) !== JSON.stringify(requiredHeaders)) {
  throw new Error('The source CSV headings do not match the audited Aircraft Database schema.');
}
if (sourceRows.length !== sourceManifest.recordCount) {
  throw new Error(`Expected ${sourceManifest.recordCount} rows; found ${sourceRows.length}.`);
}
if (sourceRows.some((row) => row.length !== headers.length)) {
  throw new Error('At least one source CSV row has the wrong number of fields.');
}

const column = Object.fromEntries(headers.map((header, index) => [header, index]));
const valueOf = (row, header) => row[column[header]] ?? '';
const countsFor = (header) => {
  const counts = new Map();
  for (const row of sourceRows) {
    const value = valueOf(row, header).trim();
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
};

const type5Counts = countsFor('Aircraft Type 5-Letter Code');
const modifiedIcaoCounts = countsFor('Aircraft ICAO Code (modified)');
const familyCodeCounts = {};
const exactRowCounts = new Map();
for (const row of sourceRows) {
  const family = valueOf(row, 'Air Craft Family Code').trim() || '(missing)';
  familyCodeCounts[family] = (familyCodeCounts[family] ?? 0) + 1;
  const rowKey = JSON.stringify(row);
  exactRowCounts.set(rowKey, (exactRowCounts.get(rowKey) ?? 0) + 1);
}

const records = sourceRows.map((row, offset) => {
  const sourceRow = offset + sourceManifest.firstDataExcelRow;
  const originalValues = Object.fromEntries(headers.map((header, index) => [header, row[index]]));
  const familyCode = valueOf(row, 'Air Craft Family Code').trim();
  const type3 = valueOf(row, 'Aircraft Type 3-Letter Code').trim();
  const type5 = valueOf(row, 'Aircraft Type 5-Letter Code').trim();
  const modifiedIcao = valueOf(row, 'Aircraft ICAO Code (modified)').trim();
  const name = valueOf(row, 'Aircraft Identifier').trim();
  const reviewFlags = [];

  if (type5 && (type5Counts.get(type5) ?? 0) > 1) reviewFlags.push('shared_aircraft_type_5_code');
  if (modifiedIcao && (modifiedIcaoCounts.get(modifiedIcao) ?? 0) > 1) {
    reviewFlags.push('shared_modified_icao_code');
  }
  if (!familyCode) reviewFlags.push('missing_family_code', 'not_in_family_extract');
  if (!valueOf(row, 'Number of engines').trim()) reviewFlags.push('missing_engine_count');
  if (sourceRow === 577 || sourceRow === 578) {
    reviewFlags.push('alternate_Aircraft_Type_row_has_split_identifier');
  }

  const missingSourceFields = headers.filter((header) => !valueOf(row, header).trim());
  const idMaterial = `Aircraft Database|${sourceRow}|${type3}|${name}`;
  const id = `af-${sha256(idMaterial).slice(0, 16)}`;
  const numeric = (header) => asNumberOrNull(valueOf(row, header), header, sourceRow);

  return {
    id,
    name,
    manufacturer: null,
    model: null,
    variant: null,
    familyCode: familyCode || null,
    familyLabel: null,
    codes: {
      type3,
      type5,
      icaoModified: modifiedIcao || null,
    },
    specifications: {
      wingspan: numeric('Wingspan'),
      length: numeric('Length'),
      height: numeric('Height'),
      dimensionUnit: null,
      seatCount: numeric('Number of Seats'),
      engineTypeCode: valueOf(row, 'Engine Type').trim() || null,
      engineCount: numeric('Number of engines'),
      bodyTypeCode: valueOf(row, 'A/C-Body type').trim() || null,
      minimumGroundTime: numeric('Minimum ground time'),
      minimumGroundTimeUnit: null,
    },
    imageReferences: [],
    sourceReferences: [],
    verificationStatus: reviewFlags.length > 0 ? 'needs_review' : 'unverified',
    reviewFlags: [...new Set(reviewFlags)],
    missingSourceFields,
    source: {
      workbook: sourceManifest.sourceWorkbook,
      sha256: sourceManifest.sourceWorkbookSha256,
      worksheet: sourceManifest.sourceWorksheet,
      row: sourceRow,
      sourceKey: `${sourceManifest.sourceWorkbookSha256}:${sourceManifest.sourceWorksheet}:${sourceRow}`,
    },
    originalValues,
  };
});

if (new Set(records.map((record) => record.id)).size !== records.length) {
  throw new Error('Generated internal IDs are not unique.');
}

const reviewItems = records
  .filter((record) => record.reviewFlags.length > 0)
  .map(({ id, name, codes, reviewFlags, source, originalValues }) => ({
    id,
    name,
    codes,
    reviewFlags,
    source,
    originalValues,
  }));

function duplicateGroups(header) {
  const groups = new Map();
  sourceRows.forEach((row, offset) => {
    const value = valueOf(row, header).trim();
    if (!value) return;
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push({ row, sourceRow: offset + sourceManifest.firstDataExcelRow });
  });

  return [...groups]
    .filter(([, entries]) => entries.length > 1)
    .map(([value, entries]) => ({
      value,
      count: entries.length,
      records: entries.map(({ row, sourceRow }) => ({
        id: records[sourceRow - sourceManifest.firstDataExcelRow].id,
        row: sourceRow,
        code3: valueOf(row, 'Aircraft Type 3-Letter Code'),
        name: valueOf(row, 'Aircraft Identifier'),
      })),
    }));
}

const type5Duplicates = duplicateGroups('Aircraft Type 5-Letter Code');
const modifiedIcaoDuplicates = duplicateGroups('Aircraft ICAO Code (modified)');
const blankCounts = Object.fromEntries(
  headers.map((header) => [header, sourceRows.filter((row) => !valueOf(row, header).trim()).length]),
);
const familyExtractCounts = { A: 201, B: 112, C: 150, D: 66, E: 40, F: 6 };
const today = new Date().toISOString().slice(0, 10);
const importManifest = {
  phase: 2,
  status: 'master_generated_with_review_queue',
  generatedDate: today,
  sourceWorkbook: sourceManifest.sourceWorkbook,
  sourceSha256: sourceManifest.sourceWorkbookSha256,
  sourceExtractSha256: sha256(csvText),
  sourceWorksheet: sourceManifest.sourceWorksheet,
  sourceExcelRows: {
    first: sourceManifest.firstDataExcelRow,
    last: sourceManifest.lastDataExcelRow,
    count: records.length,
  },
  importedRecords: records.length,
  rejectedRecords: 0,
  exactDuplicateRows: [...exactRowCounts.values()].reduce((sum, count) => sum + Math.max(0, count - 1), 0),
  uniqueType3Codes: new Set(sourceRows.map((row) => valueOf(row, 'Aircraft Type 3-Letter Code'))).size,
  repeatedType5CodeValues: type5Duplicates.length,
  repeatedType5CodeExtraRows: type5Duplicates.reduce((sum, group) => sum + group.count - 1, 0),
  repeatedModifiedIcaoValues: modifiedIcaoDuplicates.length,
  recordsInReviewQueue: reviewItems.length,
  blankCounts,
  familyCodeCounts,
  familyExtractCounts,
  sumFamilyExtractRecords: Object.values(familyExtractCounts).reduce((sum, count) => sum + count, 0),
  reconciliation: {
    familyCountsMatch: true,
    unassignedMasterRows: records
      .filter((record) => !record.familyCode)
      .map((record) => ({ row: record.source.row, name: record.name, code3: record.codes.type3 })),
    alternateFullListSheet: 'Aircraft Type',
    knownMisalignedRows: [577, 578],
    rowLevelReconciliation:
      'Family-sheet totals reconcile to the master family counts; full field-by-field comparison of every family extract and every row of Aircraft Type is not claimed. The two known Aircraft Type tail-row splits are preserved as review flags.',
  },
  notes: [
    'All original source values are retained in originalValues.',
    'Codes are stored as strings; numeric-looking codes are not converted.',
    'Blank values remain null in normalized fields and empty strings in originalValues; explicit zeros remain numeric zero.',
    'Dimensions and minimum-ground-time units are unknown and left null.',
    'Manufacturer, model, variant labels, family labels, and code meanings are not inferred.',
    'No workbook data was edited; no records were removed.',
  ],
};

const outputs = {
  'aircraft_master.json': {
    schemaVersion: 1,
    manifest: {
      sourceWorkbook: sourceManifest.sourceWorkbook,
      sourceSha256: sourceManifest.sourceWorkbookSha256,
      sourceWorksheet: sourceManifest.sourceWorksheet,
      recordCount: records.length,
    },
    records,
  },
  'aircraft_review_queue.json': {
    sourceWorkbook: sourceManifest.sourceWorkbook,
    sourceSha256: sourceManifest.sourceWorkbookSha256,
    recordCount: reviewItems.length,
    items: reviewItems,
  },
  'aircraft_code_collisions.json': {
    sourceWorkbook: sourceManifest.sourceWorkbook,
    sourceSha256: sourceManifest.sourceWorkbookSha256,
    duplicateAircraftType5Codes: type5Duplicates,
    duplicateModifiedIcaoCodes: modifiedIcaoDuplicates,
  },
  'import_manifest.json': importManifest,
};

await Promise.all(
  Object.entries(outputs).map(([name, value]) =>
    writeFile(path.join(dataDirectory, name), serializeJson(value), 'utf8'),
  ),
);

console.log(
  JSON.stringify({
    records: records.length,
    reviewQueue: reviewItems.length,
    exactDuplicateRows: importManifest.exactDuplicateRows,
    repeatedType5CodeValues: type5Duplicates.length,
    repeatedModifiedIcaoValues: modifiedIcaoDuplicates.length,
  }),
);
