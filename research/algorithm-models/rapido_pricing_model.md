# Rapido fare estimate model

## Purpose and scope

This note explains FareScout's estimate for Rapido Bike, Auto, and Cab. Rapido does not publish the coefficients or source code of its production fare calculation. FareScout follows Rapido's public description of pricing inputs, combines public city tariff examples with project observations, and labels its output as an estimate. It is not Rapido's algorithm or an app quote.

## What Rapido publicly describes

Rapido's public ride information says that the fare estimate considers distance, time, and the selected ride option. Its service offers can include bike, auto, and cab products. Exact prices depend on the route and the ride option; no complete public nationwide rate table is available for the project to use.

## FareScout calculation

For a city and vehicle pair with a configured tariff, FareScout calculates:

`baseline = first_fare + max(0, distance_km - first_distance_km) * additional_rate_per_km`

The first fare covers the initial tariff distance. Configured examples include Pune auto and cab, Bengaluru auto and entry-category cab, Mumbai MMR auto and AC taxi benchmark plus Maharashtra e-bike benchmark, and Chandigarh bike, auto, and 4+1 cab. These public rates are starting points, not Rapido-specific prices.

For every other Indian city, the app uses a provisional India-wide proxy from selected city tariff examples. The approximate fallback is ₹23 for the first 2.25 km then ₹9.64/km for Bike, ₹34 for the first 1.75 km then ₹18.11/km for Auto, and ₹85 for the first 3 km then ₹25.50/km for Cab. The UI marks this low confidence until local Rapido quotes have been collected.

After three Rapido quotes are saved for a city and vehicle type, the model takes the median of `observed Rapido quote / baseline` and multiplies subsequent baseline estimates by that adjustment. If observations do not carry a matching baseline, it can instead fit a straight line through fare and distance after seeing at least three distinct distances. Saved quote files can be exchanged between project members through CSV import and export.

## Example

For an 8 km Bike trip in a city without a configured tariff, the starting estimate is `₹23 + (8 - 2.25) × ₹9.64`, approximately ₹78 before any service adjustment. Without collected quotes, Ola, Uber, and Rapido may show the same national proxy. The tie means there is not yet evidence to distinguish their prices in that city and vehicle category.

## Limits

Rapido publicly mentions time as a pricing input, while the project's initial formula uses distance and base fare only. Live demand, traffic, route, ride availability, promotions, tolls, and fees are not modeled. A public rate card can also be limited to a state, city, vehicle class, or licensing area. The Maharashtra e-bike figure is not a nationwide bike-taxi tariff. FareScout does not access private databases or automate booking apps; team members enter observations manually.

## References

- Rapido, [Pune ride options and fare estimate description](https://www.rapido.bike/Pune/main-page)
- Rapido, [customer terms](https://www.rapido.bike/CustomerTerms)
- MoRTH, [Motor Vehicle Aggregators Guidelines 2025, clause 17](https://www.morth.gov.in/sites/default/files/circulars_document/MV-Aggregators-Guidelines-2025%20-%20English%20and%20Hindi.pdf#page=17)
- Chandigarh Administration, [notified cab, auto, and bike-taxi fares, July 2025](https://chdpr.gov.in/order/533)
- Indian Express, [revised Mumbai MMR auto and taxi tariffs, September 2026](https://indianexpress.com/article/cities/mumbai/auto-taxi-tariff-card-maharashtra-fare-hike-minimum-rates-september-1-10857022/)
- Punekar News, [Pune auto tariff update, September 2026](https://www.punekarnews.in/pune-pimpri-chinchwad-auto-rickshaw-fares-rise-minimum-fare-now-rs-30/)
- Indian Express, [Pune app-cab tariff effective January 2027](https://indianexpress.com/article/pune/pune-rta-fixes-uber-ola-rapido-base-fares-kaali-peeli-taxi-rates-2027-11012219/)
- Indian Express, [Bengaluru auto tariff update](https://indianexpress.com/article/cities/bangalore/new-auto-fare-rates-bengaluru-from-tomorrow-10162259/)
- Indian Express, [Karnataka entry-class app-cab tariff](https://indianexpress.com/article/cities/bangalore/karnataka-govt-ola-uber-fares-9143828/lite/)
- Hindustan Times, [Maharashtra bike-taxi fare announcement](https://www.hindustantimes.com/cities/mumbai-news/govt-fixes-fares-for-bike-taxis-101757962492430.html)
