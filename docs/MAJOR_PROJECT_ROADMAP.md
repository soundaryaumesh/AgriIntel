# AgriIntel: major-project development roadmap

## Problem statement
A farmer may see a high reported mandi price but receive less after transport and transaction expenses. A tool that compares like-for-like produce using recent data and transparent cost assumptions can make this tradeoff easier to evaluate.

## Research question
For realistic synthetic and validated historical sales scenarios, how often does cost-adjusted ranking improve estimated net proceeds compared with ranking only by headline modal prices? If adequate historical observations are obtained, can a validated forecasting model improve on a naive last-observation baseline?

## Existing MVP
- An end-to-end browser-based market comparison with data validation, selectable crop, variety and grade.
- Round-trip costs, fees, optional cultivation costs, net proceeds, transparent ranking and historical observations.
- Date-based data freshness, duplicate conflict exclusion and missing-cost exclusion.
- Data import from a compatible CSV, local storage, report export and Kannada text guidance.
- Synthetic demo explicitly labeled; real official data can be imported but is not bundled.
- Twelve core automated tests and a frontend smoke test. No forecasting claim is made.

## Extend to research depth
1. Establish the official data access method, source terms, reporting units, market identifiers and freshness constraints. Acquire a validated historical dataset for a small set of comparable commodities, varieties and markets.
2. Design a data pipeline with provenance, conflict resolution and missing-data checks. Use a supervised comparison between rank-by-modal-price and rank-by-net proceeds with user-entered logistics scenarios.
3. Add optional route-distance estimation with approved mapping API and check against manually entered travel distances. Document whether return journey is charged.
4. Perform stakeholder validation with consenting users; do not collect sensitive details unnecessarily. Compare results with actual prices and real cost records only where permission and reliable records exist.
5. If enough continuous historical observations exist, define chronological train/validation/test splits. Start with naive and moving-average baselines, then compare more advanced forecasting methods. Evaluate MAE and RMSE on held-out dates; document sparse markets and uncertainty.
6. Extend Kannada guidance, accessibility, mobile optimization and deployment with validated data source attribution.
7. Prepare a reproducible methodology, architecture, related-work review, evaluation results and limitations. Seek mentor approval before formal selection and submission.

## Understand the project independently
- Explain wholesale modal price, kilogram/quintal conversions and differences between gross, net proceeds and profit.
- Trace a CSV row through strict parsing → normalized record → latest observation → scenario calculation → ranked results.
- Explain why stale observations and missing transport costs are excluded.
- Demonstrate a test where the highest modal price is not the best net market.
- Add and test one new scenario or input rule independently before discussing the project in an interview.

## Evaluation discipline
Do not invent actual farmer outcomes, forecasting accuracy, real-data coverage or academic approval. Report the source, sample scope, assumptions, test data and observed metrics.
