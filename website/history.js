const storageKey = 'farescout-observed-quotes-v1';
const estimateStorageKey = 'farescout-saved-estimates-v1';
const cards = document.querySelector('#history-cards');
const emptyState = document.querySelector('#history-empty');

function readHistory() {
  try {
    const rows = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function readEstimates() {
  try {
    const rows = JSON.parse(localStorage.getItem(estimateStorageKey) || '[]');
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function renderHistory() {
  const observations = readHistory();
  const estimates = readEstimates();
  const observationCount = observations.reduce((total, item) => total + (Array.isArray(item.quotes) ? item.quotes.length : 0), 0);
  document.querySelector('#history-trip-count').textContent = estimates.length;
  document.querySelector('#history-quote-count').textContent = observationCount;
  cards.replaceChildren();
  emptyState.hidden = estimates.length + observations.length > 0;

  const records = [
    ...estimates.map((item) => ({ ...item, recordType: 'estimate', displayFares: item.estimates || [] })),
    ...observations.map((item) => ({ ...item, recordType: 'observation', displayFares: item.quotes || [] }))
  ].sort((left, right) => new Date(right.savedAt || 0) - new Date(left.savedAt || 0));

  records.forEach((item, reverseIndex) => {
    const card = document.createElement('article');
    card.className = 'history-card';
    const header = document.createElement('div');
    header.className = 'history-card-header';
    const routeBlock = document.createElement('div');
    const route = document.createElement('h3');
    route.textContent = `${item.pickup || 'Pickup'} → ${item.drop || 'Drop'} · ${item.city || 'City not recorded'}`;
    const meta = document.createElement('span');
    const date = item.savedAt ? new Date(item.savedAt).toLocaleString() : 'Date unavailable';
    const kind = item.recordType === 'estimate' ? 'FareScout estimate' : 'Imported app observation';
    const vehicleLabel = item.category === 'Cab' && item.vehicleClass ? `${item.category} · ${item.vehicleClass}` : item.category || 'Vehicle not recorded';
    meta.textContent = `${kind} · ${vehicleLabel} · ${Number(item.distanceKm || 0).toFixed(1)} km · ${date}`;
    routeBlock.append(route, meta);
    const index = document.createElement('span');
    index.className = 'history-card-index';
    index.textContent = `RECORD ${String(records.length - reverseIndex).padStart(2, '0')}`;
    header.append(routeBlock, index);
    const fareGrid = document.createElement('div');
    fareGrid.className = 'history-fare-grid';
    const sortedFares = item.displayFares.slice().filter((fare) => Number.isFinite(Number(fare.fare))).sort((a, b) => Number(a.fare) - Number(b.fare));
    sortedFares.forEach((quote, position) => {
      const fare = document.createElement('div');
      fare.className = `history-fare${position === 0 ? ' lowest' : ''}`;
      const name = document.createElement('small');
      name.textContent = `${position === 0 ? 'LOWEST · ' : ''}${quote.provider}${item.recordType === 'estimate' ? ' · EST.' : ''}`;
      const value = document.createElement('b');
      value.textContent = `₹${Number(quote.fare).toFixed(0)}`;
      fare.append(name, value);
      fareGrid.append(fare);
    });
    card.append(header, fareGrid);
    cards.append(card);
  });
}

document.querySelector('#export-quotes').addEventListener('click', () => {
  const observations = readHistory();
  const estimates = readEstimates();
  if (!observations.length && !estimates.length) return;
  const columns = ['record_type', 'saved_at', 'pickup', 'drop', 'city', 'vehicle_type', 'vehicle_class', 'distance_km', 'provider', 'fare_inr', 'estimate_low_inr', 'estimate_high_inr', 'status', 'reference_fare_inr', 'gap_from_cheapest_inr', 'gap_from_cheapest_percent', 'reference_ratio'];
  const escapeCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const estimateRows = estimates.flatMap((item) => (item.estimates || []).map((estimate) => ['farescout estimate', item.savedAt, item.pickup, item.drop, item.city, item.category, item.vehicleClass, item.distanceKm, estimate.provider, estimate.fare, estimate.low, estimate.high, estimate.status, estimate.referenceFare, estimate.gapFromCheapest, estimate.gapFromCheapestPercent, estimate.referenceFare > 0 ? Number(estimate.fare) / Number(estimate.referenceFare) : '']));
  const observationRows = observations.flatMap((item) => (item.quotes || []).map((quote) => ['app observation', item.savedAt, item.pickup, item.drop, item.city, item.category, item.vehicleClass, item.distanceKm, quote.provider, quote.fare, '', '', '', quote.referenceFare, '', '', quote.referenceFare > 0 ? Number(quote.fare) / Number(quote.referenceFare) : '']));
  const rows = [...estimateRows, ...observationRows];
  const csv = [columns, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const blobUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = 'farescout-quote-history.csv';
  link.click();
  URL.revokeObjectURL(blobUrl);
});

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"' && quoted && text[index + 1] === '"') { cell += '"'; index += 1; }
    else if (character === '"') quoted = !quoted;
    else if (character === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += character;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  if (rows.length < 2) return [];
  const headers = rows.shift().map((value) => value.trim().toLowerCase());
  return rows.filter((values) => values.some((value) => value.trim())).map((values) => Object.fromEntries(headers.map((header, index) => [header, (values[index] || '').trim()])));
}

function firstValue(row, names) {
  for (const name of names) if (row[name] !== undefined && row[name] !== '') return row[name];
  return '';
}

function normalizeCategory(value) {
  const category = String(value || '').toLowerCase();
  if (category.includes('bike') || category.includes('moto')) return 'Bike / Moto';
  if (category.includes('auto') || category.includes('rickshaw')) return 'Auto rickshaw';
  if (category.includes('cab') || category.includes('taxi') || category.includes('sedan') || category.includes('suv') || category.includes('hatch')) return 'Cab';
  return value || 'Vehicle not recorded';
}

function normalizeVehicleClass(value, category) {
  if (category !== 'Cab') return 'standard';
  const vehicleClass = String(value || '').toLowerCase();
  if (vehicleClass.includes('suv') || vehicleClass.includes('seven') || vehicleClass.includes('7 seat')) return 'suv';
  if (vehicleClass.includes('sedan')) return 'sedan';
  return 'hatchback';
}

function normalizeProvider(value) {
  const provider = value.toLowerCase();
  if (provider.includes('ola')) return 'Ola';
  if (provider.includes('uber')) return 'Uber';
  if (provider.includes('rapido')) return 'Rapido';
  return value;
}

function importedTimestamp(row) {
  const savedAt = firstValue(row, ['saved_at', 'timestamp']);
  if (savedAt) {
    const parsed = new Date(savedAt);
    return Number.isNaN(parsed.getTime()) ? savedAt : parsed.toISOString();
  }
  const date = firstValue(row, ['date_local', 'date']);
  if (!date) return '';
  const time = firstValue(row, ['time_local', 'time']) || '12:00';
  const normalizedTime = /^\d{1,2}:\d{2}$/.test(time) ? `${time}:00` : time;
  let parsed = new Date(`${date}T${normalizedTime}`);
  if (Number.isNaN(parsed.getTime())) {
    const usDate = date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (usDate) parsed = new Date(`${usDate[3]}-${usDate[1].padStart(2, '0')}-${usDate[2].padStart(2, '0')}T${normalizedTime}`);
  }
  return Number.isNaN(parsed.getTime()) ? date : parsed.toISOString();
}

document.querySelector('#import-quotes').addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const status = document.querySelector('#import-status');
  try {
    const rows = parseCsv(await file.text());
    const incoming = new Map();
    rows.forEach((row, index) => {
      const recordType = firstValue(row, ['record_type', 'record type']).toLowerCase();
      if (recordType.includes('estimate')) return;
      const provider = normalizeProvider(firstValue(row, ['provider', 'service', 'platform']));
      const fare = Number(firstValue(row, ['fare_inr', 'quoted_fare_inr', 'fare', 'price_inr']));
      const distanceKm = Number(firstValue(row, ['distance_km', 'shown_distance_km', 'distance']));
      const city = firstValue(row, ['city', 'pricing_city', 'region']);
      if (!['Ola', 'Uber', 'Rapido'].includes(provider) || !city || !Number.isFinite(fare) || fare <= 0 || !Number.isFinite(distanceKm) || distanceKm <= 0) return;
      const rawVehicleType = firstValue(row, ['vehicle_type', 'ride_category', 'category', 'vehicle']);
      const category = normalizeCategory(rawVehicleType);
      const vehicleClass = normalizeVehicleClass(firstValue(row, ['vehicle_class', 'cab_class']) || rawVehicleType, category);
      const pickup = firstValue(row, ['pickup', 'pickup_label', 'origin']);
      const drop = firstValue(row, ['drop', 'drop_label', 'destination']);
      const savedAt = importedTimestamp(row) || new Date().toISOString();
      const observation = firstValue(row, ['observation_id', 'route_id']);
      const key = [observation, savedAt, city.toLowerCase(), category, vehicleClass, pickup, drop, distanceKm].join('|');
      if (!incoming.has(key)) incoming.set(key, { pickup, drop, city, category, vehicleClass, distanceKm, savedAt, quotes: [] });
      incoming.get(key).quotes.push({ provider, fare, referenceFare: Number(firstValue(row, ['reference_fare_inr', 'baseline_fare_inr'])) || null });
    });
    if (!incoming.size) {
      status.textContent = 'No usable quote rows found. Include city, category, distance, provider, and fare columns.';
      return;
    }
    const existing = readHistory();
    const signatures = new Set(existing.flatMap((trip) => (trip.quotes || []).map((quote) => [trip.savedAt, trip.city, trip.category, trip.vehicleClass, trip.distanceKm, quote.provider, quote.fare].join('|'))));
    let added = 0;
    incoming.forEach((trip) => {
      const newQuotes = trip.quotes.filter((quote) => !signatures.has([trip.savedAt, trip.city, trip.category, trip.vehicleClass, trip.distanceKm, quote.provider, quote.fare].join('|')));
      if (newQuotes.length) { existing.push({ ...trip, quotes: newQuotes }); added += newQuotes.length; }
    });
    localStorage.setItem(storageKey, JSON.stringify(existing));
      status.textContent = `${added} app observation${added === 1 ? '' : 's'} imported. Matching observations can help calibrate estimates by city and vehicle.`;
    renderHistory();
  } catch {
    status.textContent = 'The CSV could not be read. Check its format and try again.';
  } finally {
    event.target.value = '';
  }
});

renderHistory();
