# Uber fare estimate model

## Purpose and scope

This note describes FareScout's estimate for Uber Bike, Auto, and Cab. Uber's production pricing engine is proprietary. The project uses documented fare components, published city tariffs, and quotes entered by its members to build a separate approximation. It does not reproduce Uber's internal coefficients or return a live Uber quote.

## What Uber publicly describes

Uber's public rider help describes upfront pricing using trip distance and time, the selected vehicle, base and distance/time fares, demand-related surge, tolls, and other applicable charges. The rates vary by city and product. Uber offers an estimate API to approved applications, but its published API terms prohibit using the API to compare Uber's fares against competing services. FareScout does not call that API.

## FareScout calculation

For a configured city and vehicle pair, FareScout first calculates the public tariff baseline:

`baseline = first_fare + max(0, distance_km - first_distance_km) * additional_rate_per_km`

The first fare applies through the first-distance minimum. Current configured examples include Bengaluru entry-class cab and auto; Pune auto and the hatchback class rate scheduled to begin on 1 January 2027; Mumbai MMR auto and a local AC taxi cab benchmark; and Chandigarh bike, auto, and 4+1 cab. The code retains a source and applicability note for each tariff.

When no local rate is configured, FareScout still returns an estimate using a provisional all-India proxy derived from selected published city rates. It uses roughly ₹23 for the first 2.25 km then ₹9.64/km for Bike, ₹34 for the first 1.75 km then ₹18.11/km for Auto, and ₹85 for the first 3 km then ₹25.50/km for Cab. This is marked low confidence because local state rates, vehicle classes, and actual Uber products can differ.

For each Uber city and vehicle group, three saved quotes are enough to estimate a correction: FareScout takes the median of `observed Uber quote / baseline` and applies it to later baseline fares. If the imported observations lack a usable baseline, the model can learn a linear distance rate from three or more distinct distances. The team can export and import CSV quote logs to pool data across browsers.

## Example

For an 8 km Cab trip in a city without a configured tariff, the starting proxy is `₹85 + (8 - 3) × ₹25.50`, or about ₹213. With no saved quotes, this is a generic benchmark shared by the three services. Three matching Uber observations can provide a separate Uber multiplier for that city and vehicle type.

## Limits

Distance-only baselines omit live traffic duration, demand, pickup time, route changes, tolls, fees, and discounts. Published city tariff rates also do not guarantee that an app follows them in a particular quote. The local tariff examples are not a complete directory of Indian cities. The fallback allows any city to be entered but must be labeled low confidence. FareScout should be evaluated against contemporaneous quotes collected with the same route, product, date, and time window.

## References

- Uber Help, [upfront pricing components](https://help.uber.com/mr-IN/riders/article/uberx-upfront-pricing-?nodeId=492220db-ea04-4b6c-bf7c-4b06d254d025)
- Uber, [upfront pricing overview](https://www.uber.com/in/en/ride/how-it-works/upfront-pricing/)
- Uber Developer Docs, [price estimate endpoint and terms](https://developer.uber.com/docs/riders/references/api/v1.2/estimates-price-get)
- MoRTH, [Motor Vehicle Aggregators Guidelines 2025, clause 17](https://www.morth.gov.in/sites/default/files/circulars_document/MV-Aggregators-Guidelines-2025%20-%20English%20and%20Hindi.pdf#page=17)
- Chandigarh Administration, [notified cab, auto, and bike-taxi fares, July 2025](https://chdpr.gov.in/order/533)
- Indian Express, [revised Mumbai MMR auto and taxi tariffs, September 2026](https://indianexpress.com/article/cities/mumbai/auto-taxi-tariff-card-maharashtra-fare-hike-minimum-rates-september-1-10857022/)
- Punekar News, [Pune auto tariff update, September 2026](https://www.punekarnews.in/pune-pimpri-chinchwad-auto-rickshaw-fares-rise-minimum-fare-now-rs-30/)
- Indian Express, [Pune app-cab tariff effective January 2027](https://indianexpress.com/article/pune/pune-rta-fixes-uber-ola-rapido-base-fares-kaali-peeli-taxi-rates-2027-11012219/)
- Indian Express, [Bengaluru auto tariff update](https://indianexpress.com/article/cities/bangalore/new-auto-fare-rates-bengaluru-from-tomorrow-10162259/)
- Indian Express, [Karnataka entry-class app-cab tariff](https://indianexpress.com/article/cities/bangalore/karnataka-govt-ola-uber-fares-9143828/lite/)
- Hindustan Times, [Maharashtra bike-taxi fare announcement](https://www.hindustantimes.com/cities/mumbai-news/govt-fixes-fares-for-bike-taxis-101757962492430.html)
