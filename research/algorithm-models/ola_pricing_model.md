# Ola fare estimate model

## Purpose and scope

This note explains FareScout's estimate for Ola Bike, Auto, and Cab. Ola's production pricing coefficients are private, so this is a transparent project approximation based on public fare descriptions, published city tariffs, and quotes entered by the project team. It is not Ola's algorithm and is not a live quote.

## What Ola publicly describes

Ola describes fares as a combination of a base fare, distance fare, ride-time fare, and peak pricing. The rate can vary by city and ride category. The app may also include booking or access charges, airport charges, tolls, parking, taxes, advance-booking fees, or other category charges. Ola's partner estimate endpoint describes fare ranges and availability for eligible partners; it does not provide the private pricing coefficients.

## FareScout calculation

The user selects a city, vehicle type, and trip distance. For configured city and vehicle pairs, FareScout calculates a public tariff baseline:

`baseline = first_fare + max(0, distance_km - first_distance_km) * additional_rate_per_km`

For a distance shorter than the tariff's first-distance minimum, the minimum fare is used. The city table currently includes Pune auto and cab; Bengaluru auto and entry-class cab; Mumbai Metropolitan Region auto, AC cab benchmark, and Maharashtra e-bike benchmark; and Chandigarh bike, auto, and 4+1 cab. Every rate carries a source and applicability note in `pricing-model.js`.

If the requested city and vehicle pair has no configured rate, the estimator uses a low-confidence India-wide proxy calculated from the median of selected published city tariff examples. It is a practical starting prior, not a rate prescribed for India. The current fallback values are approximately ₹23 for the first 2.25 km then ₹9.64/km for Bike, ₹34 for the first 1.75 km then ₹18.11/km for Auto, and ₹85 for the first 3 km then ₹25.50/km for Cab. The broad Cab proxy includes local cab and taxi examples, so it may not match a specific app product.

After three saved Ola observations for the same city and vehicle type, FareScout calculates the median ratio of the observed quote to its baseline. It multiplies future baselines by that Ola-specific adjustment. If an observation has no matching baseline, FareScout can fit a linear fare-versus-distance model after collecting at least three distinct distances. The CSV import/export lets a group combine observations from several browsers.

## Example

For an 8 km trip in a city without a configured local tariff, the Bike proxy is `₹23 + (8 - 2.25) × ₹9.64`, or about ₹78 before any Ola adjustment. Before local observations exist, Ola, Uber, and Rapido can show the same proxy. After three Ola quotes are saved, only Ola's adjustment changes from its observed history.

## Limits

Ola's real quote can account for route time, traffic, supply and demand, ride product, fees, tolls, waiting, airport pickup, and promotions. FareScout does not currently model those variables. A tariff or national proxy should not be presented as a guaranteed price. Maharashtra bike-taxi pricing and local permission vary; Mumbai's cab benchmark uses the local AC taxi tariff, not an Ola-specific class. The app uses user-entered observations and public information; it does not access Ola's private database.

## References

- Ola Help, [fare breakdown](https://help.olacabs.com/support/dreport/205686842)
- Ola Help, [rate card and fare estimate](https://help.olacabs.com/support/dreport/211258149)
- Ola Developer Docs, [ride estimate](https://developers.olacabs.com/docs/ride-estimate)
- MoRTH, [Motor Vehicle Aggregators Guidelines 2025, clause 17](https://www.morth.gov.in/sites/default/files/circulars_document/MV-Aggregators-Guidelines-2025%20-%20English%20and%20Hindi.pdf#page=17)
- Chandigarh Administration, [notified cab, auto, and bike-taxi fares, July 2025](https://chdpr.gov.in/order/533)
- Indian Express, [revised Mumbai MMR auto and taxi tariffs, September 2026](https://indianexpress.com/article/cities/mumbai/auto-taxi-tariff-card-maharashtra-fare-hike-minimum-rates-september-1-10857022/)
- Punekar News, [Pune auto tariff update, September 2026](https://www.punekarnews.in/pune-pimpri-chinchwad-auto-rickshaw-fares-rise-minimum-fare-now-rs-30/)
- Indian Express, [Pune app-cab tariff effective January 2027](https://indianexpress.com/article/pune/pune-rta-fixes-uber-ola-rapido-base-fares-kaali-peeli-taxi-rates-2027-11012219/)
- Indian Express, [Bengaluru auto tariff update](https://indianexpress.com/article/cities/bangalore/new-auto-fare-rates-bengaluru-from-tomorrow-10162259/)
- Indian Express, [Karnataka entry-class app-cab tariff](https://indianexpress.com/article/cities/bangalore/karnataka-govt-ola-uber-fares-9143828/lite/)
- Hindustan Times, [Maharashtra bike-taxi fare announcement](https://www.hindustantimes.com/cities/mumbai-news/govt-fixes-fares-for-bike-taxis-101757962492430.html)
