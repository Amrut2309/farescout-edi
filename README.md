# FareScout EDI Project

FareScout compares modelled Bike, Auto, and Cab fares across Ola, Uber, and Rapido. It finds a road distance from the pickup and destination, then applies selected city tariff benchmarks or a low-confidence India-wide fallback. Imported app observations can calibrate estimates by city, vehicle, and service.

## Open the website

Start at `website/index.html`. Use VS Code Live Server for a local preview. Route lookup uses Photon and OSRM public demo services and requires an internet connection; they can be unavailable or throttled. FareScout does not fetch live prices from the ride apps.

## Folder guide

- `website/` - Frontend pages, styles, estimator, CSV template, and downloadable algorithm notes.
- `research/algorithm-models/` - Markdown notes describing the public pricing inputs and FareScout approximation for each app.
