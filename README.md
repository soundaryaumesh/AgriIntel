# AgriIntel — Intelligent Crop Market Decision Support

**Status:** v0.1 working prototype · designed for agricultural decision-support and software placement portfolios.

AgriIntel is a browser-based application for comparing mandi market prices while accounting for transportation, handling, market fees and optional cultivation costs. Instead of simply selecting the highest reported price, it ranks eligible markets by **estimated net sale proceeds**. No server, subscription or API key is needed for the first version.

## Quick start
1. Extract the project folder.
2. Double-click `index.html` to open it in Chrome or Edge.
3. Choose a crop, variety, grade, quantity and comparison date.
4. Enter transport, handling and fee estimates. The dashboard updates automatically.
5. Explore the ranking and historical price observations; download the CSV comparison.

If your browser does not permit local file access, open a terminal inside the folder and execute:
```powershell
python -m http.server 8766
```
Visit http://127.0.0.1:8766 and keep the terminal open.

## Features
- Crop, state, variety and grade filters, with prices normalized to ₹/quintal.
- Quantity in kg or quintals and optional total cultivation cost.
- Market-specific round-trip travel distance and handling; configurable cost per km and market fee.
- Gross sale, transport, fees, net sale proceeds, optional estimated profit and a min–max what-if range.
- Market ranking excludes stale price observations and markets missing cost inputs.
- Historical modal price chart; English and Kannada recommendation text.
- Import CSV with strict date, unit, price-range and duplicate validation; preview rejected rows.
- Browser-local scenario persistence, CSV export and a clearly labeled synthetic demo.

## Dataset and methodology
The bundled `data/sample_prices.csv` and `data/sample.js` are **synthetic example data** for Karnataka markets. They are not actual market reports. Travel distances and costs in the example are also illustrative assumptions, not route estimates.

To use reported market data, download a recent CSV from the Ministry of Agriculture and Farmers Welfare, Directorate of Marketing and Inspection's [AGMARKNET-linked OGD catalog](https://data.gov.in/catalog/current-daily-price-various-commodities-various-markets-mandi) or [variety-wise daily prices resource](https://data.gov.in/resource/variety-wise-daily-market-prices-data-commodity). The catalog describes daily wholesale minimum, maximum and modal prices. Import the file through **Data & sources**, explicitly select the unit shown by the source, and choose a validation reference date. This application does not automatically verify the imported file's origin.

Expected headers: `State, District, Market, Commodity, Variety, Grade, Arrival_Date, Min_Price, Max_Price, Modal_Price`. Aliases such as Min Price are supported. A missing grade must be explicitly labeled as unspecified in the input rather than silently mixed with known grades. Dates: YYYY-MM-DD or DD/MM/YYYY (also DD-MM-YYYY). Files up to 2 MB and 5,000 records are accepted. All prices must be positive and min ≤ modal ≤ max; when prices are given per kg they are converted ×100. Invalid or conflicting duplicate records are excluded. Exact duplicates are deduplicated.

For a selected state, commodity, variety and grade, select the latest observation per market on/before the reference date. Markets older than the chosen freshness threshold remain visible but are excluded from recommendations. Set distances and handling costs manually for imported markets.

```
Quantity in quintals = quantity in kg / 100 (when kg is selected)
Gross = quantity × reported modal price
Transport = round-trip km × transport ₹/km
Commission = gross × fee percentage / 100
Net sale proceeds = gross − transport − commission − handling
Estimated profit = net sale proceeds − optional total cultivation cost
```

A minimum/maximum-price what-if range is calculated with the same cost assumptions. It is not a prediction or confidence interval. Actual selling prices and costs vary. Confirm market availability, price, quality and fees before traveling. No external network requests are used by the application; visits to the official source links are separate.

## Technology
JavaScript (calculation, validation and state), HTML/CSS (responsive interface), browser localStorage, CSV and SVG chart. No dependencies, no build step. This architecture enables identical local and GitHub Pages behavior. The calculation engine is tested separately from the UI.

| File | Purpose |
|---|---|
| index.html | Responsive dashboard and data import |
| style.css | Interface layout and charts |
| engine.js | CSV parser, data validation, unit conversion, rankings and calculations |
| app.js | Dashboard controls, import, browsers' local storage and export |
| data/sample.js | Synthetic illustrative dataset and costs |
| data/sample_prices.csv | Example CSV template for import |
| tests/engine.test.js | 12 automated calculation and validation tests |
| tests/ui-smoke.js | Frontend data flow smoke test using a mock DOM |
| docs/MAJOR_PROJECT_ROADMAP.md | Future research scope and evaluation plan |

## Automated checks
With Node.js 18+ installed:
```sh
node --test tests/engine.test.js
node tests/ui-smoke.js
```
The core tests cover costs, kg conversion, ranking, staleness, missing fields, CSV quoting, malformed dates, unit conversion, duplicate conflicts and spreadsheet injection prevention. The mock-DOM test covers changes in scenario, report download logic, import and reset. Run the dashboard in a real browser for visual confirmation.

## GitHub Pages deployment
Push the **contents of this folder** to your own repository. In repository Settings → Pages select Deploy from a branch, the main branch and **/(root)**, then Save. The exact same dashboard is deployed; no backend service is required.

## Next steps
This is a prototype, not a live market-price or forecasting service. Future work can integrate an approved data feed, route planning, historical data pipelines and rigorously evaluated price forecasting; see the roadmap. Major-project submission requires faculty approval.
