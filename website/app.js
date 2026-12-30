const form = document.querySelector('#ride-form');
const results = document.querySelector('#results');
const pickupInput = document.querySelector('#pickup');
const dropInput = document.querySelector('#drop');
const distanceInput = document.querySelector('#distance');
const rideTypeInput = document.querySelector('#ride-type');
const cityInput = document.querySelector('#pricing-city');
const quoteHistoryKey = 'farescout-observed-quotes-v1';
const places = [
  'Vishwakarma University, Kondhwa Budruk, Pune',
  'VIT Pune, Bibwewadi, Pune',
  'Viman Nagar, Pune',
  'Vishrantwadi, Pune',
  'Pune Railway Station, Pune',
  'Swargate Bus Station, Pune',
  'Pune Airport, Lohegaon, Pune',
  'FC Road, Pune',
  'Shivajinagar, Pune',
  'Hinjawadi Phase 1, Pune',
  'MG Road, Bengaluru',
  'Indiranagar, Bengaluru',
  'Majestic Bus Station, Bengaluru',
  'Bengaluru City Railway Station, Bengaluru',
  'Kempegowda International Airport, Bengaluru'
];

function setupPlaceSuggestions(input, list) {
  let activeIndex = -1;
  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    activeIndex = -1;
  };
  const choose = (value) => {
    input.value = value;
    close();
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const render = () => {
    const query = input.value.trim().toLocaleLowerCase();
    list.replaceChildren();
    activeIndex = -1;
    if (!query) return close();
    const matches = places.filter((place) => place.toLocaleLowerCase().includes(query)).slice(0, 6);
    if (!matches.length) return close();
    matches.forEach((place, index) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'suggestion-option';
      option.id = `${list.id}-option-${index}`;
      option.setAttribute('role', 'option');
      option.textContent = place;
      option.addEventListener('pointerdown', (event) => event.preventDefault());
      option.addEventListener('click', () => choose(place));
      list.append(option);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('keydown', (event) => {
    const options = [...list.querySelectorAll('.suggestion-option')];
    if (list.hidden || !options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = event.key === 'ArrowDown'
        ? (activeIndex + 1) % options.length
        : (activeIndex - 1 + options.length) % options.length;
      options.forEach((option, index) => option.classList.toggle('active', index === activeIndex));
      input.setAttribute('aria-activedescendant', options[activeIndex].id);
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      choose(options[activeIndex].textContent);
    } else if (event.key === 'Escape') {
      close();
    }
  });
}

setupPlaceSuggestions(pickupInput, document.querySelector('#pickup-suggestions'));
setupPlaceSuggestions(dropInput, document.querySelector('#drop-suggestions'));

const vehicleLabels = { bike: 'Bike / Moto', auto: 'Auto rickshaw', cab: 'Cab' };

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const pickup = pickupInput.value.trim();
  const drop = dropInput.value.trim();
  const km = Number(distanceInput.value);
  const rideType = rideTypeInput.value;
  const city = cityInput.value.trim();
  if (!pickup || !drop || !city || !Number.isFinite(km) || km < 1 || km > 200) return;

  document.querySelector('#route-summary').textContent = `${pickup} → ${drop} · ${city} · ${vehicleLabels[rideType]} · ${km} km`;
  document.querySelector('#quote-category').textContent = vehicleLabels[rideType];
  const modelEstimates = window.FareModel.estimate({ city, category: vehicleLabels[rideType], distanceKm: km, history: readQuoteHistory() });
  renderModelEstimates(modelEstimates);
  document.querySelector('#model-note').textContent = 'Any Indian city can be estimated. A national proxy is a low-confidence starting point where no local tariff is configured; saved quotes gradually replace it with a local model. Estimates do not include live demand, route time, tolls, fees, or offers.';
  ['ola', 'uber', 'rapido'].forEach((provider) => { document.querySelector(`#quote-${provider}`).value = ''; });
  document.querySelector('#quote-result').textContent = '';

  results.hidden = false;
  results.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function renderModelEstimates(estimates) {
  const container = document.querySelector('#model-estimates');
  container.replaceChildren();
  estimates.forEach((estimate) => {
    const row = document.createElement('div');
    row.className = `model-row${estimate.calibrated ? ' calibrated' : ''}`;
    const service = document.createElement('div');
    service.className = 'model-service';
    const name = document.createElement('b');
    name.textContent = estimate.provider;
    const status = document.createElement('small');
    status.textContent = estimate.status;
    service.append(name, status);
    const estimateValue = document.createElement('div');
    estimateValue.className = 'model-value';
    estimateValue.textContent = estimate.fare === null ? 'Need more quotes' : `₹${estimate.fare}`;
    const range = document.createElement('small');
    range.className = 'model-range';
    range.textContent = estimate.low === null ? estimate.source : `Typical fit band ₹${estimate.low}–₹${estimate.high}`;
    const details = document.createElement('div');
    details.className = 'model-detail';
    details.append(estimateValue, range);
    row.append(service, details);
    container.append(row);
  });
}

document.querySelector('#edit-route').addEventListener('click', () => {
  document.querySelector('#compare').scrollIntoView({ behavior: 'smooth', block: 'center' });
  pickupInput.focus({ preventScroll: true });
});

document.querySelector('#quote-compare').addEventListener('click', () => {
  const quotes = [
    { name: 'Ola', value: Number(document.querySelector('#quote-ola').value) },
    { name: 'Uber', value: Number(document.querySelector('#quote-uber').value) },
    { name: 'Rapido', value: Number(document.querySelector('#quote-rapido').value) }
  ].filter((quote) => Number.isFinite(quote.value) && quote.value > 0);
  const output = document.querySelector('#quote-result');
  if (!quotes.length) {
    output.textContent = 'Enter at least one fare above to compare.';
    output.classList.add('quote-error');
    return;
  }
  quotes.sort((a, b) => a.value - b.value);
  const winner = quotes[0];
  const highest = quotes.at(-1).value;
  const saving = highest - winner.value;
  const savingPercent = highest > 0 ? Math.round((saving / highest) * 100) : 0;
  const rank = quotes.map((quote, index) => `${index + 1}. ${quote.name} ₹${quote.value.toFixed(0)}`).join('  ·  ');
  const spread = quotes.length > 1 ? ` You save ₹${saving.toFixed(0)} (${savingPercent}%) compared with the highest quote.` : ' Add another service quote for a price comparison.';
  output.textContent = `${vehicleLabels[rideTypeInput.value]}: lowest is ${winner.name} at ₹${winner.value.toFixed(0)}.${spread} Ranking: ${rank}`;
  output.classList.remove('quote-error');
});

function getEnteredQuotes() {
  return [
    { provider: 'Ola', fare: Number(document.querySelector('#quote-ola').value) },
    { provider: 'Uber', fare: Number(document.querySelector('#quote-uber').value) },
    { provider: 'Rapido', fare: Number(document.querySelector('#quote-rapido').value) }
  ].filter((quote) => Number.isFinite(quote.fare) && quote.fare > 0);
}

function readQuoteHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(quoteHistoryKey) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

document.querySelector('#save-comparison').addEventListener('click', () => {
  const quotes = getEnteredQuotes();
  const output = document.querySelector('#quote-result');
  if (!quotes.length) {
    output.textContent = 'Enter at least one app fare before saving.';
    output.classList.add('quote-error');
    return;
  }
  const history = readQuoteHistory();
  const referenceFare = window.FareModel.baselineFare(cityInput.value.trim(), vehicleLabels[rideTypeInput.value], Number(distanceInput.value));
  history.push({
    pickup: pickupInput.value.trim(),
    drop: dropInput.value.trim(),
    city: cityInput.value.trim(),
    category: vehicleLabels[rideTypeInput.value],
    distanceKm: Number(distanceInput.value),
    savedAt: new Date().toISOString(),
    quotes: quotes.map((quote) => ({ ...quote, referenceFare }))
  });
  try {
    localStorage.setItem(quoteHistoryKey, JSON.stringify(history));
    output.textContent = 'Comparison saved in this browser. Open Saved quotes to review it.';
    output.classList.remove('quote-error');
  } catch {
    output.textContent = 'Could not save in this browser. Check available site storage.';
    output.classList.add('quote-error');
  }
});

document.querySelector('#use-location').addEventListener('click', () => {
  const button = document.querySelector('#use-location');
  if (!navigator.geolocation) {
    button.title = 'Location is not available in this browser';
    return;
  }
  button.disabled = true;
  button.textContent = '…';
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    // Reverse geocoding needs a location service. Keep coordinates local and readable.
    pickupInput.value = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
    button.disabled = false;
    button.textContent = '◎';
  }, () => {
    button.disabled = false;
    button.textContent = '◎';
    button.title = 'Could not get your location. Check browser permission.';
  }, { enableHighAccuracy: false, timeout: 10000 });
});
