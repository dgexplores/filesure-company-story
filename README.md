# Company story

A responsive, dependency-free dashboard for FileSure's fictional Tarangini Packaging filings. Open the live site or run `python3 -m http.server 8000` in this folder.

## Data decisions

- Dates are normalized to ISO and duplicate filing IDs are removed.
- Rupees and crores are converted into lakhs.
- Revised accounts replace earlier accounts for the same fiscal year.
- Missing accounts are left as gaps.
- A repayment predating the corresponding registration is flagged.
- FY 2023–24 reports an extreme drop followed by a rebound. The data may contain a unit error, but no correction is assumed without original source documents.
- Company events use calendar dates, while financial results use the fiscal year ending date.

Upload another JSON file to explore its company filings. Invalid input displays an error, and empty filings display an empty state. Financial charts scroll on narrow screens; exact figures are accessible in the table below.

## Code

- model.js — parsing, normalization, data quality and grouping
- app.js — rendering, chart and upload workflow
- style.css — responsive design
- filings.json — original fictional dataset

Run `npm test` for model checks.
