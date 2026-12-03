import './styles.css';

const root = document.querySelector('#app');
const baseUrl = import.meta.env.BASE_URL;
const FAVORITES_KEY = 'aircraft-finder:favorites:v1';
const pageSize = 24;

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

function readFavorites() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

let records = [];
let favorites = readFavorites();
let compared = new Set();
let visibleCount = pageSize;
let showFavoritesOnly = false;

const aircraftIcon = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M31.2 5.4c.4-1.5 1.2-2.2 2-2.2s1.6.7 2 2.2l3.4 23.1 18.1 8.1c1.5.7 2.3 1.7 2.1 2.7-.1 1-1.2 1.6-2.9 1.5l-16.4-1.2-2.1 13.1 6.3 3.9c.8.5 1.2 1.2 1 1.8-.2.6-.8.9-1.8.8l-9.7-1.6-9.7 1.6c-1 .1-1.6-.2-1.8-.8-.2-.6.2-1.3 1-1.8l6.3-3.9-2.1-13.1-16.4 1.2c-1.7.1-2.8-.5-2.9-1.5-.2-1 .6-2 2.1-2.7l18.1-8.1 3.4-23.1Z" fill="currentColor"/></svg>`;
const outlinePlane = `<svg viewBox="0 0 320 180" role="img" aria-label="Original aircraft outline illustration"><path d="M157 24c1-8 5-13 9-13s8 5 9 13l8 53 82 27c8 3 12 7 11 11-1 4-6 6-14 5l-76-9-10 35 29 18c3 2 4 4 3 6-1 2-4 3-7 2l-35-8-35 8c-3 1-6 0-7-2-1-2 0-4 3-6l29-18-10-35-76 9c-8 1-13-1-14-5-1-4 3-8 11-11l82-27 8-53Z" fill="currentColor" opacity=".92"/><path d="M66 143c23 8 41 12 58 15m130-15c-23 8-41 12-58 15" fill="none" stroke="currentColor" stroke-width="2" opacity=".28"/></svg>`;

function shell() {
  root.innerHTML = `
    <header class="topbar">
      <a class="brand" href="#top" aria-label="Aircraft Finder home">
        <span class="brand-mark">${aircraftIcon}</span>
        <span class="brand-name">Aircraft <b>Finder</b></span>
      </a>
      <div class="topbar-actions">
        <a class="nav-link" href="#catalog">Explore aircraft</a>
      </div>
    </header>

    <main id="top">
      <section class="hero-wrap">
        <div class="hero container">
          <div class="hero-copy">
            <p class="eyebrow"><span class="eyebrow-line"></span> AIRCRAFT EXPLORER</p>
            <h1>Find your<br /><em>aircraft type.</em></h1>
            <p class="hero-intro">Search for an aircraft by name or code. View its details, compare aircraft, and save favorites.</p>
            <form class="search-wrap" id="search-form" role="search">
              <span class="search-icon" aria-hidden="true">⌕</span>
              <label class="sr-only" for="search-input">Search aircraft name or code</label>
              <input id="search-input" type="search" autocomplete="off" placeholder="Enter an aircraft name or code…" />
              <button class="search-submit" type="submit">Find</button>
            </form>
            <div class="search-note"><span class="sparkle">✳</span> Search names and every code field together</div>
          </div>
          <div class="hero-art" aria-hidden="true">
            <div class="radar radar-one"></div><div class="radar radar-two"></div>
            <div class="hero-plane">${outlinePlane}</div>
            <span class="coordinate coord-a">40° 42′ 46.08″ N</span>
            <span class="coordinate coord-b">AIRCRAFT PROFILE / 001</span>
          </div>
          <div class="hero-bottom"><span>SEARCH · COMPARE · SAVE</span></div>
        </div>
      </section>

      <section class="finder-highlights container" aria-label="How to use Aircraft Finder">
        <div class="highlights-heading">
          <div><p class="eyebrow highlight-eyebrow"><span class="eyebrow-line"></span> QUICK GUIDE</p><h2>Find aircraft in <em>three easy steps</em></h2></div>
          <p class="highlights-intro">Search by name or code, then explore the details that matter to you.</p>
        </div>
        <div class="highlight-grid">
          <article class="finder-highlight">
            <div class="highlight-top"><span class="highlight-label">01 / SEARCH</span><span class="highlight-mark" aria-hidden="true">⌕</span></div>
            <h3>Find by name or code</h3><p>Look up an aircraft by name, type code, or ICAO code.</p><span class="highlight-example">NAME · TYPE CODE · ICAO</span>
          </article>
          <article class="finder-highlight">
            <div class="highlight-top"><span class="highlight-label">02 / FILTER</span><span class="highlight-mark" aria-hidden="true">⌖</span></div>
            <h3>Make it a closer match</h3><p>Choose a family, engine, body type, or seat count.</p><span class="highlight-example">FAMILY · ENGINE · SEATS</span>
          </article>
          <article class="finder-highlight">
            <div class="highlight-top"><span class="highlight-label">03 / COMPARE</span><span class="highlight-mark" aria-hidden="true">⇄</span></div>
            <h3>Save what you find</h3><p>Keep favorites or compare up to three aircraft.</p><span class="highlight-example">SAVE · SHORTLIST · COMPARE</span>
          </article>
        </div>
      </section>

      <section class="catalog-section container" id="catalog">
        <div class="section-heading">
          <div><p class="eyebrow dark"><span class="eyebrow-line"></span> AIRCRAFT DIRECTORY</p><h2>Explore <em>aircraft</em></h2></div>
        </div>

        <div class="filter-panel">
          <div class="filter-grid">
            <div class="filter-control"><label for="family-filter">AIRCRAFT FAMILY</label><select id="family-filter"><option value="">All families</option></select></div>
            <div class="filter-control"><label for="engine-filter">ENGINE TYPE</label><select id="engine-filter"><option value="">All engine types</option></select></div>
            <div class="filter-control"><label for="body-filter">BODY TYPE</label><select id="body-filter"><option value="">All body types</option></select></div>
            <div class="filter-control"><label for="seats-filter">PASSENGER SEATS</label><select id="seats-filter"><option value="">Any seat count</option><option value="zero">0 seats</option><option value="1-4">1–4 seats</option><option value="5-9">5–9 seats</option><option value="10-19">10–19 seats</option><option value="20+">20+ seats</option><option value="missing">Not provided</option></select></div>
            <button class="reset-button" id="reset-filters" type="button"><span aria-hidden="true">↺</span> Reset</button>
          </div>
          <div class="filter-foot"><span><i class="filter-dot"></i> Use a filter to see matching aircraft</span><span id="active-filter-summary">Search to begin</span></div>
        </div>

        <div class="results-toolbar" hidden>
          <div class="results-meta">
            <div class="results-label"><span class="live-dot"></span><strong id="result-count">—</strong><span>matching aircraft</span></div>
            <label class="sort-control" for="sort-filter"><span>Sort</span><select id="sort-filter"><option value="name">Name A–Z</option><option value="seats-desc">Most seats</option><option value="seats-asc">Fewest seats</option></select></label>
          </div>
          <div class="toolbar-actions">
            <button class="tool-button" id="favorites-toggle" type="button" aria-pressed="false"><span aria-hidden="true">♡</span> Saved <b id="favorites-count">0</b></button>
            <button class="tool-button" id="export-csv" type="button"><span aria-hidden="true">↓</span> Export CSV</button>
            <button class="tool-button print-button" id="print-results" type="button"><span aria-hidden="true">⎙</span> Print / PDF</button>
          </div>
        </div>

        <div class="search-prompt" id="search-prompt" role="status" aria-live="polite">
          <div class="search-prompt-mark" aria-hidden="true">⌕</div>
          <div class="search-prompt-copy"><p class="search-prompt-label">READY WHEN YOU ARE</p><h3>Search to see aircraft</h3><p>Enter a name or code above, or choose a filter to get started.</p></div>
          <span class="search-prompt-step"><b>01</b> SEARCH FIRST</span>
        </div>
        <div class="records-grid" id="records-grid" aria-live="polite" aria-busy="false" hidden></div>
        <div class="empty-state" id="empty-state" role="status" aria-live="polite" hidden><div class="empty-symbol" aria-hidden="true">⌕</div><h3>No aircraft found</h3><p>Try another name or code, or clear your filters and search again.</p><button class="button-primary" type="button" id="empty-reset">Clear search and filters</button></div>
        <div class="load-more-wrap" hidden><button class="load-more" id="load-more" type="button">Show more aircraft <span aria-hidden="true">↓</span></button></div>
      </section>

    </main>

    <footer class="footer"><div class="container footer-inner"><a class="brand footer-brand" href="#top"><span class="brand-mark">${aircraftIcon}</span><span class="brand-name">Aircraft <b>Finder</b></span></a><p class="footer-note">Find aircraft details quickly. This directory may not include every aircraft type.<span>Made by Muhammed Hafis K · 2026</span></p><a href="#top" class="back-top">Back to top ↑</a></div></footer>

    <dialog id="detail-dialog" class="detail-dialog" aria-labelledby="dialog-title"><div id="dialog-content"></div></dialog>
    <dialog id="compare-dialog" class="compare-dialog" aria-labelledby="compare-title"><div id="compare-content"></div></dialog>
    <div id="compare-tray" class="compare-tray" hidden></div>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  `;
}

function formatValue(value) {
  if (value === null || value === undefined || value === '') return 'Not provided';
  return String(value);
}

function codeChip(label, value, extraClass = '') {
  return `<span class="code-chip ${extraClass}"><small>${escapeHtml(label)}</small><b>${escapeHtml(formatValue(value))}</b></span>`;
}

function getOriginal(record, key) {
  return record.originalValues?.[key] ?? '';
}

function matchesSearch(record, query) {
  if (!query) return true;
  const searchable = [
    record.name,
    record.codes?.type3,
    record.codes?.type5,
    record.codes?.icaoModified,
    record.familyCode,
    record.specifications?.engineTypeCode,
    record.specifications?.bodyTypeCode,
  ].join(' ').toLocaleLowerCase();
  return searchable.includes(query.toLocaleLowerCase());
}

function seatCount(record) {
  const value = record.specifications?.seatCount;
  if (value === null || value === undefined || value === '') return null;
  const count = Number(value);
  return Number.isFinite(count) ? count : null;
}

function currentResults() {
  const query = document.querySelector('#search-input').value.trim();
  const family = document.querySelector('#family-filter').value;
  const engine = document.querySelector('#engine-filter').value;
  const body = document.querySelector('#body-filter').value;
  const seats = document.querySelector('#seats-filter').value;
  const sort = document.querySelector('#sort-filter').value;
  return records.filter((record) => {
    if (!matchesSearch(record, query)) return false;
    if (family === '__missing__') {
      if (record.familyCode) return false;
    } else if (family && record.familyCode !== family) return false;
    if (engine && record.specifications.engineTypeCode !== engine) return false;
    if (body && record.specifications.bodyTypeCode !== body) return false;
    const count = seatCount(record);
    if (seats === 'missing' && count !== null) return false;
    if (seats === 'zero' && count !== 0) return false;
    if (seats === '1-4' && !(count >= 1 && count <= 4)) return false;
    if (seats === '5-9' && !(count >= 5 && count <= 9)) return false;
    if (seats === '10-19' && !(count >= 10 && count <= 19)) return false;
    if (seats === '20+' && !(count >= 20)) return false;
    if (showFavoritesOnly && !favorites.has(record.id)) return false;
    return true;
  }).sort((a, b) => {
    const nameOrder = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    if (sort === 'name') return nameOrder;
    const aSeats = seatCount(a);
    const bSeats = seatCount(b);
    if (aSeats === null || bSeats === null) return aSeats === bSeats ? nameOrder : aSeats === null ? 1 : -1;
    if (aSeats === bSeats) return nameOrder;
    return sort === 'seats-desc' ? bSeats - aSeats : aSeats - bSeats;
  });
}

function recordCard(record) {
  const isSaved = favorites.has(record.id);
  const isCompared = compared.has(record.id);
  const specs = record.specifications;
  return `<article class="aircraft-card" data-record="${escapeHtml(record.id)}">
    <div class="card-topline"><span class="family-tag">${record.familyCode ? `FAMILY ${escapeHtml(record.familyCode)}` : 'FAMILY CODE —'}</span></div>
    <div class="card-heading"><div><h3>${escapeHtml(record.name || 'Unnamed aircraft')}</h3></div><div class="card-art" aria-hidden="true">${outlinePlane}</div></div>
    <div class="card-codes">${codeChip('TYPE CODE', record.codes.type3)}${codeChip('5-LETTER CODE', record.codes.type5)}${codeChip('MOD. ICAO', record.codes.icaoModified, 'muted-chip')}</div>
    <div class="card-specs"><span><i>SPAN</i> ${escapeHtml(formatValue(specs.wingspan))}</span><span><i>ENGINES</i> ${escapeHtml(formatValue(specs.engineCount))}</span><span><i>SEATS</i> ${escapeHtml(formatValue(specs.seatCount))}</span></div>
    <div class="card-actions"><button class="card-link details-button" type="button" data-open="${escapeHtml(record.id)}">View record <span aria-hidden="true">↗</span></button><div class="card-actions-right"><button class="icon-button compare-toggle ${isCompared ? 'is-selected' : ''}" type="button" data-compare="${escapeHtml(record.id)}" aria-pressed="${isCompared}" aria-label="${isCompared ? 'Remove from' : 'Add to'} comparison">⇄</button><button class="icon-button save-toggle ${isSaved ? 'is-selected' : ''}" type="button" data-save="${escapeHtml(record.id)}" aria-pressed="${isSaved}" aria-label="${isSaved ? 'Remove from' : 'Add to'} saved aircraft">${isSaved ? '♥' : '♡'}</button></div></div>
  </article>`;
}

function updateFilters() {
  const selectConfigs = [
    ['family-filter', [...new Set(records.map((record) => record.familyCode).filter(Boolean))].sort(), 'All families', true],
    ['engine-filter', [...new Set(records.map((record) => record.specifications.engineTypeCode).filter(Boolean))].sort(), 'All engine types', false],
    ['body-filter', [...new Set(records.map((record) => record.specifications.bodyTypeCode).filter(Boolean))].sort(), 'All body types', false],
  ];
  for (const [id, values, initialLabel, includeMissing] of selectConfigs) {
    const select = document.getElementById(id);
    const savedValue = select.value;
    select.innerHTML = `<option value="">${initialLabel}</option>${values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('')}${includeMissing ? '<option value="__missing__">Not provided</option>' : ''}`;
    select.value = savedValue;
  }
}

function activeFilterText() {
  const values = [
    document.querySelector('#search-input').value.trim() && `Search “${document.querySelector('#search-input').value.trim()}”`,
    document.querySelector('#family-filter').value && `Family ${document.querySelector('#family-filter').selectedOptions[0].textContent}`,
    document.querySelector('#engine-filter').value && `Engine ${document.querySelector('#engine-filter').value}`,
    document.querySelector('#body-filter').value && `Body ${document.querySelector('#body-filter').value}`,
    document.querySelector('#seats-filter').value && `${document.querySelector('#seats-filter').selectedOptions[0].textContent}`,
    showFavoritesOnly && 'Saved only',
  ].filter(Boolean);
  return values.length ? values.join(' · ') : 'Search to begin';
}

function hasSearchCriteria() {
  return Boolean(
    document.querySelector('#search-input').value.trim() ||
    document.querySelector('#family-filter').value ||
    document.querySelector('#engine-filter').value ||
    document.querySelector('#body-filter').value ||
    document.querySelector('#seats-filter').value ||
    showFavoritesOnly
  );
}

function renderResults(resetLimit = false) {
  if (resetLimit) visibleCount = pageSize;
  const hasCriteria = hasSearchCriteria();
  const results = hasCriteria ? currentResults() : [];
  const grid = document.querySelector('#records-grid');
  const shown = results.slice(0, visibleCount);
  grid.innerHTML = shown.map(recordCard).join('');
  grid.hidden = !hasCriteria || results.length === 0;
  document.querySelector('#search-prompt').hidden = hasCriteria;
  document.querySelector('.results-toolbar').hidden = !hasCriteria;
  document.querySelector('#result-count').textContent = results.length.toLocaleString();
  document.querySelector('#active-filter-summary').textContent = activeFilterText();
  document.querySelector('#empty-state').hidden = !hasCriteria || results.length > 0;
  document.querySelector('.load-more-wrap').hidden = !hasCriteria || results.length <= visibleCount;
  document.querySelector('#favorites-count').textContent = favorites.size;
  document.querySelector('#favorites-toggle').setAttribute('aria-pressed', String(showFavoritesOnly));
  document.querySelector('#favorites-toggle').classList.toggle('is-active', showFavoritesOnly);
  renderCompareTray();
}

function scrollToSearchResults() {
  const hasCriteria = hasSearchCriteria();
  const hasResults = hasCriteria && currentResults().length > 0;
  const target = document.querySelector(!hasCriteria ? '#search-prompt' : hasResults ? '.results-toolbar' : '#empty-state');
  document.querySelector('#search-input').blur();
  target.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: hasResults ? 'start' : 'center',
  });
}

function renderCompareTray() {
  const tray = document.querySelector('#compare-tray');
  const selected = records.filter((record) => compared.has(record.id));
  tray.hidden = selected.length === 0;
  if (!selected.length) return;
  tray.innerHTML = `<div class="compare-tray-inner"><span class="compare-tray-copy"><b>${selected.length}/3</b> selected for comparison</span><div class="compare-pills">${selected.map((record) => `<span class="compare-pill">${escapeHtml(record.name)} <button type="button" data-remove-compare="${escapeHtml(record.id)}" aria-label="Remove ${escapeHtml(record.name)} from comparison">×</button></span>`).join('')}</div><div class="compare-tray-actions"><button type="button" class="tray-clear" data-clear-compare>Clear</button><button type="button" class="button-primary tray-compare" data-show-compare ${selected.length < 2 ? 'disabled' : ''}>Compare <span aria-hidden="true">→</span></button></div></div>`;
}

const fieldRows = (record) => {
  const s = record.specifications;
  return [
    ['Family code', getOriginal(record, 'Air Craft Family Code')],
    ['Aircraft type 3-letter code', getOriginal(record, 'Aircraft Type 3-Letter Code')],
    ['Aircraft type 5-letter code', getOriginal(record, 'Aircraft Type 5-Letter Code')],
    ['Aircraft ICAO code (modified)', getOriginal(record, 'Aircraft ICAO Code (modified)')],
    ['Aircraft identifier', getOriginal(record, 'Aircraft Identifier')],
    ['Wingspan', getOriginal(record, 'Wingspan')],
    ['Length', getOriginal(record, 'Length')],
    ['Height', getOriginal(record, 'Height')],
    ['Number of seats', getOriginal(record, 'Number of Seats')],
    ['Engine type code', getOriginal(record, 'Engine Type')],
    ['Number of engines', getOriginal(record, 'Number of engines')],
    ['Body type code', getOriginal(record, 'A/C-Body type')],
    ['Minimum ground time', getOriginal(record, 'Minimum ground time')],
  ];
};

function showDetails(id) {
  const record = records.find((item) => item.id === id);
  if (!record) return;
  const dialog = document.querySelector('#detail-dialog');
  const rows = fieldRows(record);
  document.querySelector('#dialog-content').innerHTML = `<div class="dialog-top"><p class="eyebrow dark"><span class="eyebrow-line"></span> AIRCRAFT DETAILS</p><button class="dialog-close" type="button" data-close-dialog aria-label="Close details">×</button></div><div class="detail-hero"><div><span class="family-tag">${record.familyCode ? `FAMILY ${escapeHtml(record.familyCode)}` : 'FAMILY CODE —'}</span><h2 id="dialog-title">${escapeHtml(record.name || 'Unnamed aircraft')}</h2><p>Specifications and identification codes</p></div><div class="detail-plane">${outlinePlane}</div></div><div class="detail-table-wrap"><table class="detail-table"><tbody>${rows.map(([label, value]) => `<tr><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(formatValue(value))}</td></tr>`).join('')}</tbody></table></div><p class="unit-note">Units are not listed for measurements or ground time.</p><div class="dialog-footer"><span>Aircraft details</span><div class="dialog-footer-actions"><button class="share-button" type="button" data-share="${escapeHtml(record.id)}"><span aria-hidden="true">↗</span> Share aircraft</button><button class="button-primary" type="button" data-close-dialog>Done <span aria-hidden="true">✓</span></button></div></div>`;
  dialog.showModal();
}

function showComparison() {
  const selected = records.filter((record) => compared.has(record.id));
  if (selected.length < 2) return;
  const rows = [
    ['Family code', (r) => getOriginal(r, 'Air Craft Family Code')],
    ['Type 3-letter code', (r) => getOriginal(r, 'Aircraft Type 3-Letter Code')],
    ['5-letter type code', (r) => getOriginal(r, 'Aircraft Type 5-Letter Code')],
    ['Modified ICAO code', (r) => getOriginal(r, 'Aircraft ICAO Code (modified)')],
    ['Wingspan', (r) => getOriginal(r, 'Wingspan')],
    ['Length', (r) => getOriginal(r, 'Length')],
    ['Height', (r) => getOriginal(r, 'Height')],
    ['Seats', (r) => getOriginal(r, 'Number of Seats')],
    ['Engine type code', (r) => getOriginal(r, 'Engine Type')],
    ['Engines', (r) => getOriginal(r, 'Number of engines')],
    ['Body type code', (r) => getOriginal(r, 'A/C-Body type')],
    ['Minimum ground time', (r) => getOriginal(r, 'Minimum ground time')],
  ];
  const headings = selected.map((record) => `<th scope="col">${escapeHtml(record.name)}</th>`).join('');
  const body = rows.map(([label, pick]) => `<tr><th scope="row">${escapeHtml(label)}</th>${selected.map((record) => `<td>${escapeHtml(formatValue(pick(record)))}</td>`).join('')}</tr>`).join('');
  document.querySelector('#compare-content').innerHTML = `<div class="dialog-top"><p class="eyebrow dark"><span class="eyebrow-line"></span> AIRCRAFT COMPARISON</p><button class="dialog-close" type="button" data-close-dialog aria-label="Close comparison">×</button></div><h2 id="compare-title" class="compare-title">Compare <em>aircraft</em></h2><p class="compare-intro">Review selected aircraft side by side. Units are not listed for measurements or ground time.</p><div class="comparison-table-wrap"><table class="comparison-table"><thead><tr><th scope="col">SPECIFICATION</th>${headings}</tr></thead><tbody>${body}</tbody></table></div><div class="dialog-footer"><span>${selected.length} aircraft selected</span><button class="button-primary" type="button" data-close-dialog>Close <span aria-hidden="true">✓</span></button></div>`;
  document.querySelector('#compare-dialog').showModal();
}

let toastTimer;
function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2500);
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
  } catch {
    showToast('Browser storage is unavailable.');
  }
  renderResults();
}

function toggleCompare(id) {
  if (compared.has(id)) compared.delete(id);
  else if (compared.size < 3) compared.add(id);
  else showToast('Compare up to three records at a time.');
  renderResults();
}

function exportCsv() {
  const rows = currentResults();
  if (!rows.length) {
    showToast('There are no matching records to export.');
    return;
  }
  const headers = [
    'Aircraft', 'Aircraft identifier', 'Family code', '3-letter type code',
    '5-letter type code', 'Modified ICAO code', 'Wingspan', 'Length', 'Height',
    'Seats', 'Engine type', 'Engines', 'Body type', 'Minimum ground time',
  ];
  const values = (record) => [
    record.name, getOriginal(record, 'Aircraft Identifier'), getOriginal(record, 'Air Craft Family Code'),
    getOriginal(record, 'Aircraft Type 3-Letter Code'), getOriginal(record, 'Aircraft Type 5-Letter Code'),
    getOriginal(record, 'Aircraft ICAO Code (modified)'), getOriginal(record, 'Wingspan'),
    getOriginal(record, 'Length'), getOriginal(record, 'Height'), getOriginal(record, 'Number of Seats'),
    getOriginal(record, 'Engine Type'), getOriginal(record, 'Number of engines'),
    getOriginal(record, 'A/C-Body type'), getOriginal(record, 'Minimum ground time'),
  ];
  const csvCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const content = [headers, ...rows.map(values)].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = 'aircraft-finder-results.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Exported ${rows.length} aircraft.`);
}

async function shareAircraft(id) {
  const record = records.find((item) => item.id === id);
  if (!record) return;
  const url = new URL(window.location.href);
  url.searchParams.set('aircraft', id);
  url.hash = '';
  const shareData = { title: `${record.name} | Aircraft Finder`, text: `View ${record.name} on Aircraft Finder.`, url: url.href };
  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url.href);
    } else {
      const input = document.createElement('textarea');
      input.value = url.href;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      const copied = document.execCommand('copy');
      input.remove();
      if (!copied) throw new Error('Clipboard unavailable');
    }
    showToast('Aircraft link copied.');
  } catch (error) {
    if (error.name !== 'AbortError') showToast('Could not share this aircraft.');
  }
}

function resetFilters() {
  document.querySelector('#search-input').value = '';
  document.querySelector('#family-filter').value = '';
  document.querySelector('#engine-filter').value = '';
  document.querySelector('#body-filter').value = '';
  document.querySelector('#seats-filter').value = '';
  document.querySelector('#sort-filter').value = 'name';
  showFavoritesOnly = false;
  renderResults(true);
  document.querySelector('#search-input').focus();
}

function bindEvents() {
  const search = document.querySelector('#search-input');
  search.addEventListener('input', () => renderResults(true));
  document.querySelector('#search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    renderResults(true);
    scrollToSearchResults();
  });
  for (const id of ['family-filter', 'engine-filter', 'body-filter', 'seats-filter', 'sort-filter']) {
    document.getElementById(id).addEventListener('change', () => renderResults(true));
  }
  document.querySelector('#reset-filters').addEventListener('click', resetFilters);
  document.querySelector('#empty-reset').addEventListener('click', resetFilters);
  document.querySelector('#load-more').addEventListener('click', () => {
    visibleCount += pageSize;
    renderResults();
  });
  document.querySelector('#favorites-toggle').addEventListener('click', () => {
    showFavoritesOnly = !showFavoritesOnly;
    renderResults(true);
  });
  document.querySelector('#export-csv').addEventListener('click', exportCsv);
  document.querySelector('#print-results').addEventListener('click', () => window.print());
  document.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.open) showDetails(target.dataset.open);
    if (target.dataset.share) shareAircraft(target.dataset.share);
    if (target.dataset.save) toggleFavorite(target.dataset.save);
    if (target.dataset.compare) toggleCompare(target.dataset.compare);
    if (target.hasAttribute('data-close-dialog')) target.closest('dialog')?.close();
    if (target.dataset.removeCompare) {
      compared.delete(target.dataset.removeCompare);
      renderResults();
    }
    if (target.hasAttribute('data-clear-compare')) {
      compared.clear();
      renderResults();
    }
    if (target.hasAttribute('data-show-compare')) showComparison();
  });
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}

async function start() {
  shell();
  try {
    const response = await fetch(`${baseUrl}data/aircraft_master.json`);
    if (!response.ok) throw new Error(`Aircraft data request returned ${response.status}.`);
    const dataset = await response.json();
    if (!Array.isArray(dataset.records) || dataset.records.length === 0) throw new Error('Aircraft data file is empty or invalid.');
    records = dataset.records;
    updateFilters();
    bindEvents();
    renderResults();
    const sharedAircraftId = new URLSearchParams(window.location.search).get('aircraft');
    if (sharedAircraftId) showDetails(sharedAircraftId);
  } catch (error) {
    root.innerHTML = `<main class="load-error"><div class="error-mark">!</div><p class="eyebrow dark">AIRCRAFT FINDER</p><h1>We couldn't load<br /><em>the aircraft data.</em></h1><p>${escapeHtml(error.message || 'An unexpected error occurred.')}</p><p>Run the site with <code>npm run dev</code> so the local data file can load.</p></main>`;
  }
}

start();

