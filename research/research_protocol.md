# Fare comparison study: collection protocol

## Study question

How do displayed ride fares vary across providers, routes, and time periods, and how accurately can a transparent model estimate and rank the quotes observed in this sample?

This study measures observed app quotes. It does not claim to recover or reproduce a provider's private pricing algorithm.

## Scope

- One city and a fixed set of 10 route pairs.
- Three consistent collection windows: morning, afternoon, and evening.
- Five collection days, preferably spread across weekdays and a weekend.
- Three providers: Ola, Uber, and Rapido.
- Compare the closest equivalent ride category that is available across the selected providers. Record the actual displayed category.
- Target: 10 routes × 3 time windows × 5 days × 3 providers = 450 provider quotes.

## Collection procedure

1. Finalize routes and assign stable route IDs before collecting quotes. Use public place names and avoid recording home addresses or personal details.
2. At each scheduled time, enter the same pickup and destination into each provider's normal app interface. Collect the three quotes as close together in time as practical.
3. Record the displayed quote, any displayed range, ETA, distance, category, availability, visible surge/peak indicator, and visible offer. Enter `NA` when something is not shown; do not guess.
4. Record the actual local date and time for every provider quote. Do not combine values from different collection times into one observation.
5. If an app gives no quote or has no ride available, record that as unavailable. Do not silently omit it.
6. Use ordinary app access and follow each service's terms. Do not automate requests, scrape app screens, create extra accounts, or attempt to bypass access controls.
7. Keep a screenshot only if permitted and useful for checking transcription. Remove account names, phone numbers, and other personal information before sharing research material.

## Data dictionary

| Field | Meaning |
| --- | --- |
| `observation_id` | Unique row label, such as `R03-2026-07-01-AM-UBER` |
| `date_local`, `time_local` | Local date and time the quote was displayed |
| `time_window` | The pre-agreed window, such as morning, afternoon, or evening |
| `city`, `route_id` | Study city and stable route identifier |
| `pickup_label`, `drop_label` | Public place labels; avoid personal addresses |
| `ride_category` | Category actually selected/shown, such as bike, auto, or cab |
| `provider` | Ola, Uber, or Rapido |
| `quoted_fare_inr` | Single displayed quote, if provided |
| `quote_low_inr`, `quote_high_inr` | Low and high values when the app displays a range |
| `shown_eta_min`, `shown_distance_km` | ETA and distance displayed by the app, if any |
| `availability` | `available`, `unavailable`, or `no_quote` |
| `surge_or_peak_indicator` | Visible indicator only; otherwise `not_shown` |
| `offer_applied`, `offer_value_inr` | Whether a displayed offer changed the quote; record unknown as `unknown` |
| `quote_source` | For example `app_display` or `permitted_screenshot` |
| `collector_notes` | Short notes on mismatch, missing fields, or unusual conditions |

## Analysis plan

1. Summarize quote counts and missing/unavailable results by provider, route, and time window.
2. Compare providers only within matched route, time window, and ride category observations. Report the lowest displayed quote and the spread between lowest and highest.
3. Build a baseline fare estimator using route distance and provider. If the sample supports it, compare with a simple regression or decision tree using distance, time window, route, and category.
4. Hold out complete routes or collection days for evaluation; avoid randomly splitting near-duplicate observations from the same route and time into both training and test sets.
5. Report mean absolute error (MAE) and root mean squared error (RMSE) for fare estimates, plus cheapest-provider ranking accuracy for matched observations. Include the number of observations behind every metric.
6. State that findings describe this sample, city, period, and observed app quotes. Do not generalize them to all users or claim to identify proprietary algorithms.

## Suggested paper sections

1. Abstract and keywords
2. Introduction and problem statement
3. Related work and provider/API access limitations
4. Methodology and data collection
5. Fare estimation and comparison models
6. Results
7. Discussion, limitations, and ethics
8. Conclusion and future work
