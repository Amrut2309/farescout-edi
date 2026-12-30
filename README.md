# FareScout EDI Project

FareScout compares modelled Bike, Auto, and Cab fares across Ola, Uber, and Rapido. It finds a road distance from the pickup and destination, then applies selected city tariff benchmarks or a low-confidence India-wide fallback. Imported app observations can calibrate estimates by city, vehicle, and service.

The comparison shows each estimate's rupee and percentage gap from the lowest estimate, plus its difference and ratio against the reference fare. Pune cab estimates support hatchback, sedan, and seven-seat SUV rates effective 1 January 2027. The Maharashtra surge-model band is shown only as context for calibrated Pune cab estimates; it is not a legal finding. App-specific pricing remains private, and uncalibrated providers can share the same tariff baseline.

## Open the website

Start at `website/index.html`. Use VS Code Live Server for a local preview. Route lookup uses Photon and OSRM public demo services and requires an internet connection; they can be unavailable or throttled. FareScout does not fetch live prices from the ride apps.

## Folder guide

- `website/` - Frontend pages, styles, estimator, CSV template, and downloadable algorithm notes.
- `research/algorithm-models/` - Markdown notes describing the public pricing inputs and FareScout approximation for each app.
