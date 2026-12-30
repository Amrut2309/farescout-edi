(() => {
  const providers = ['Ola', 'Uber', 'Rapido'];
  const aliases = {
    pune: 'pune', 'pimpri chinchwad': 'pune', pc: 'pune', pcmc: 'pune',
    mumbai: 'mumbai', bombay: 'mumbai', 'mumbai mmr': 'mumbai', 'navi mumbai': 'mumbai', thane: 'mumbai',
    bengaluru: 'bengaluru', bangalore: 'bengaluru', gurgaon: 'gurugram',
    trivandrum: 'thiruvananthapuram'
  };
  const commonIndianCities = ['delhi', 'new delhi', 'hyderabad', 'chennai', 'kolkata', 'ahmedabad', 'jaipur', 'lucknow', 'kanpur', 'nagpur', 'indore', 'bhopal', 'kochi', 'coimbatore', 'chandigarh', 'mysuru', 'patna', 'bhubaneswar', 'guwahati', 'visakhapatnam', 'nashik', 'surat', 'noida', 'gurugram', 'gurgaon', 'ghaziabad', 'faridabad', 'ludhiana', 'varanasi', 'vijayawada', 'rajkot', 'jodhpur', 'dehradun', 'ranchi', 'raipur', 'agra', 'amritsar', 'madurai', 'mangalore', 'trivandrum', 'thiruvananthapuram'];
  const normalizeCity = (value) => {
    const clean = String(value || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();
    if (aliases[clean]) return aliases[clean];
    if (clean.includes('pune') || clean.includes('pimpri chinchwad')) return 'pune';
    if (clean.includes('mumbai') || clean.includes('thane')) return 'mumbai';
    if (clean.includes('bengaluru') || clean.includes('bangalore')) return 'bengaluru';
    const commonCity = commonIndianCities.find((name) => clean === name || clean.startsWith(`${name} `));
    if (commonCity) return commonCity;
    return clean;
  };

  const normalizeCategory = (value) => {
    const clean = String(value || '').toLowerCase();
    if (clean.includes('bike') || clean.includes('moto')) return 'bike';
    if (clean.includes('auto') || clean.includes('rickshaw')) return 'auto';
    if (clean.includes('cab') || clean.includes('taxi') || clean.includes('sedan') || clean.includes('suv') || clean.includes('hatch')) return 'cab';
    return clean.trim();
  };

  const normalizeVehicleClass = (value, category) => {
    if (normalizeCategory(category) !== 'cab') return 'standard';
    const clean = String(value || category || '').toLowerCase();
    if (clean.includes('suv') || clean.includes('7 seater') || clean.includes('seven seater')) return 'suv';
    if (clean.includes('sedan')) return 'sedan';
    if (clean.includes('hatch')) return 'hatchback';
    return 'hatchback';
  };

  function tariff(cityValue, category, distanceKm, at = new Date(), vehicleClass = 'hatchback') {
    const city = normalizeCity(cityValue);
    const distance = Number(distanceKm);
    if (!Number.isFinite(distance) || distance <= 0) return null;

    let firstDistance;
    let firstFare;
    let perKm;
    let multiplier = 1;
    let source;
    let vehicleNote = '';

    if (city === 'pune' && category === 'auto') {
      firstDistance = 1.5; firstFare = 30; perKm = 20;
      source = 'Pune RTA auto tariff reported effective Sep 2026';
    } else if (city === 'pune' && category === 'cab') {
      const newCabTariff = at >= new Date('2027-01-01T00:00:00+05:30');
      if (newCabTariff) {
        const classTariffs = {
          hatchback: { firstFare: 78, perKm: 26, label: 'hatchback' },
          sedan: { firstFare: 87, perKm: 29, label: 'sedan' },
          suv: { firstFare: 96, perKm: 32, label: 'seven-seat SUV' }
        };
        const selectedClass = classTariffs[vehicleClass] || classTariffs.hatchback;
        firstDistance = 3; firstFare = selectedClass.firstFare; perKm = selectedClass.perKm;
        source = `Pune RTA app-cab ${selectedClass.label} base tariff effective Jan 1, 2027`;
      } else {
        firstDistance = 1.5; firstFare = 37; perKm = 25;
        source = 'Pune app-cab tariff through Dec 31, 2026';
      }
      vehicleNote = newCabTariff
        ? `Reference rate for the selected ${vehicleClass} class; app fare can vary with the service and trip.`
        : 'The class-wise Pune app-cab schedule starts Jan 1, 2027; all classes use the current tariff before then.';
    } else if (city === 'bengaluru' && category === 'auto') {
      firstDistance = 2; firstFare = 36; perKm = 18; multiplier = 1.10 * 1.05;
      source = 'Bengaluru auto meter tariff plus reported app uplift and GST';
    } else if (city === 'bengaluru' && category === 'cab') {
      firstDistance = 4; firstFare = 100; perKm = 24;
      source = 'Karnataka entry-category app-cab tariff';
      vehicleNote = 'Cab baseline uses the under-₹10 lakh entry class.';
    } else if (city === 'mumbai' && category === 'auto') {
      firstDistance = 1.5; firstFare = 27; perKm = 18.22;
      source = 'MMR revised auto tariff effective Sep 2026';
    } else if (city === 'mumbai' && category === 'bike') {
      firstDistance = 1.5; firstFare = 15; perKm = 10.27;
      source = 'Maharashtra e-bike taxi benchmark; verify city availability';
      vehicleNote = 'This is a Maharashtra benchmark; local licensing and availability can vary.';
    } else if (city === 'mumbai' && category === 'cab') {
      firstDistance = 1.5; firstFare = 33; perKm = 24.09;
      source = 'MMR AC taxi tariff benchmark effective Sep 2026';
      vehicleNote = 'Uses the local AC taxi tariff as a cab benchmark; app categories may differ.';
    } else if (city === 'chandigarh' && category === 'bike') {
      firstDistance = 3; firstFare = 30; perKm = 9;
      source = 'Chandigarh Transport Department bike taxi fare notification, Jul 2025';
    } else if (city === 'chandigarh' && category === 'auto') {
      firstDistance = 3; firstFare = 50; perKm = 13;
      source = 'Chandigarh Transport Department auto fare notification, Jul 2025';
    } else if (city === 'chandigarh' && category === 'cab') {
      firstDistance = 3; firstFare = 90; perKm = 25;
      source = 'Chandigarh Transport Department 4+1 cab fare notification, Jul 2025';
      vehicleNote = 'Cab baseline uses the 4+1 seat class.';
    } else {
      // City fallback: a deliberately broad prior from the median of selected
      // published city tariffs. It lets the tool estimate any Indian city while
      // clearly keeping the result separate from a verified local rate card.
      const nationalProxies = {
        bike: { firstDistance: 2.25, firstFare: 23, perKm: 9.64 },
        auto: { firstDistance: 1.75, firstFare: 34, perKm: 18.11 },
        cab: { firstDistance: 3, firstFare: 85, perKm: 25.5 }
      };
      const proxy = nationalProxies[category];
      if (!proxy) return null;
      ({ firstDistance, firstFare, perKm } = proxy);
      source = 'National proxy from selected published city tariffs; local rate not verified';
      vehicleNote = 'Low confidence until local quotes are saved. App class and availability can differ by city.';
    }

    const amount = (firstFare + Math.max(0, distance - firstDistance) * perKm) * multiplier;
    return { amount, source, vehicleNote, firstDistance, firstFare, perKm, multiplier };
  }

  const finiteQuotes = (history, provider, cityKey, category, vehicleClass) => history.flatMap((trip) => {
    if (normalizeCity(trip.city) !== cityKey || normalizeCategory(trip.category) !== category || normalizeVehicleClass(trip.vehicleClass, trip.category) !== vehicleClass || !Array.isArray(trip.quotes)) return [];
    const distance = Number(trip.distanceKm);
    const parsedDate = trip.savedAt ? new Date(trip.savedAt) : new Date();
    const at = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    const referenceFare = Number(trip.referenceFare) > 0
      ? Number(trip.referenceFare)
      : tariff(trip.city, category, distance, at, vehicleClass)?.amount ?? null;
    return trip.quotes.filter((quote) => quote.provider === provider && Number(quote.fare) > 0)
      .map((quote) => ({ fare: Number(quote.fare), distance, referenceFare: Number(quote.referenceFare) > 0 ? Number(quote.referenceFare) : referenceFare }));
  });

  function median(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function fitByDistance(samples) {
    const usable = samples.filter((sample) => Number.isFinite(sample.distance) && sample.distance > 0 && Number.isFinite(sample.fare));
    if (new Set(usable.map((sample) => sample.distance)).size < 3) return null;
    const meanX = usable.reduce((sum, sample) => sum + sample.distance, 0) / usable.length;
    const meanY = usable.reduce((sum, sample) => sum + sample.fare, 0) / usable.length;
    const denom = usable.reduce((sum, sample) => sum + (sample.distance - meanX) ** 2, 0);
    if (denom === 0) return null;
    const slope = usable.reduce((sum, sample) => sum + (sample.distance - meanX) * (sample.fare - meanY), 0) / denom;
    const intercept = meanY - slope * meanX;
    const rmse = Math.sqrt(usable.reduce((sum, sample) => sum + (sample.fare - (intercept + slope * sample.distance)) ** 2, 0) / usable.length);
    return { estimate: Math.max(0, intercept + slope * (usable.at(-1)?.distance || meanX)), intercept, slope, rmse, count: usable.length };
  }

  function estimate({ city, category, vehicleClass, distanceKm, history = [] }) {
    const cityKey = normalizeCity(city);
    const categoryKey = normalizeCategory(category);
    const vehicleClassKey = normalizeVehicleClass(vehicleClass, categoryKey);
    const base = tariff(city, categoryKey, distanceKm, new Date(), vehicleClassKey);
    return providers.map((provider) => {
      const samples = finiteQuotes(history, provider, cityKey, categoryKey, vehicleClassKey);
      if (base) {
        const ratios = samples.filter((sample) => sample.referenceFare > 0).map((sample) => sample.fare / sample.referenceFare);
        if (ratios.length >= 3) {
          const adjustment = median(ratios);
          const deviations = ratios.map((ratio) => Math.abs(ratio - adjustment));
          const residual = median(deviations) * 1.4826 * base.amount;
          return { provider, fare: Math.round(base.amount * adjustment), low: Math.max(0, Math.round(base.amount * adjustment - residual)), high: Math.round(base.amount * adjustment + residual), status: `Calibrated from ${ratios.length} saved quotes`, source: base.source, note: base.vehicleNote, calibrated: true };
        }
        const localFit = fitByDistance(samples);
        if (localFit) {
          const fare = Math.round(localFit.intercept + localFit.slope * Number(distanceKm));
          const residual = Math.max(1, Math.round(1.96 * localFit.rmse));
          return { provider, fare, low: Math.max(0, fare - residual), high: fare + residual, status: `Learned from ${localFit.count} saved quotes`, source: 'Local distance model', note: 'Prediction uses saved fares for this city and vehicle type.', calibrated: true };
        }
        const hasLocalTariff = !base.source.startsWith('National proxy');
        return { provider, fare: Math.round(base.amount), low: null, high: null, status: hasLocalTariff ? (ratios.length ? `Public baseline · ${ratios.length}/3 calibration quotes` : 'Local tariff baseline · uncalibrated') : (ratios.length ? `National proxy · ${ratios.length}/3 local quotes` : 'National proxy · low confidence'), source: base.source, note: base.vehicleNote, calibrated: false };
      }

      if (!base) return { provider, fare: null, low: null, high: null, status: 'Vehicle type not supported', source: 'Choose Bike, Auto, or Cab', note: '', calibrated: false };

      const fit = fitByDistance(samples);
      if (fit) {
        const residual = Math.max(1, Math.round(1.96 * fit.rmse));
        return { provider, fare: Math.round(fit.intercept + fit.slope * Number(distanceKm)), low: Math.max(0, Math.round(fit.intercept + fit.slope * Number(distanceKm) - residual)), high: Math.round(fit.intercept + fit.slope * Number(distanceKm) + residual), status: `Learned from ${fit.count} saved quotes`, source: 'Local distance model', note: 'Estimate uses saved quotes for this city and vehicle type.', calibrated: true };
      }
      return { provider, fare: Math.round(base.amount), low: null, high: null, status: samples.length ? `National proxy · ${samples.length} local quote${samples.length === 1 ? '' : 's'}` : 'National proxy · low confidence', source: base.source, note: 'Save at least 3 quotes at different distances to replace this broad benchmark with a local model.', calibrated: false };
    });
  }

  window.FareModel = {
    estimate,
    baselineFare: (city, category, distanceKm, vehicleClass) => tariff(city, normalizeCategory(category), distanceKm, new Date(), normalizeVehicleClass(vehicleClass, category))?.amount ?? null,
    reference: (city, category, distanceKm, vehicleClass) => {
      const row = tariff(city, normalizeCategory(category), distanceKm, new Date(), normalizeVehicleClass(vehicleClass, category));
      return row ? { amount: row.amount, source: row.source, proxy: row.source.startsWith('National proxy') } : null;
    },
    normalizeCity,
    normalizeCategory,
    normalizeVehicleClass
  };
})();
