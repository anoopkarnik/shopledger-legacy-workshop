# Repository Guidelines

## Project Structure

- `server.js` starts Express, serves `public/`, mounts the four routers under `/api`, and serves printable order invoices.
- `routes/` handles products, orders, customers, and reports. Keep HTTP handling there and business rules in `lib/`, which contains pricing, GST, inventory, khata (customer credit), invoicing, reporting, and persistence.
- `public/index.html`, `public/js/app.js`, and `public/css/style.css` make up the browser UI. `config.js` holds shop settings, GST rates, and coupons. `data/db.json` is the checked-in data file and the runtime store. See `docs/shopledger-architecture.png` for the module map and checkout flow.

## Local Development

- `npm install` installs the dependencies declared in `package.json`.
- `PORT=3005 npm start` runs the app at `http://localhost:3005`. Express serves the static assets directly, so there is no build step.
- `node --check routes/orders.js` checks JavaScript syntax. Substitute the path of the file you changed.

## Coding Style

Use two-space indentation, single quotes, and statement-ending semicolons in JavaScript. Match the surrounding CommonJS code (`require`, `exports`, and `module.exports`) and use descriptive camelCase names. No formatter or linter is configured. Reuse existing helpers and check how changes to data fields affect existing records.

## Testing

`npm test` is a placeholder that exits with an error. The repository has no automated suite, coverage target, or test naming convention. Use a disposable checkout or data copy for checks that write orders or settlements. For checkout changes, verify the cart preview, saved totals, stock changes, and printed invoice. For khata changes, check the customer balance after an order, cancellation, or settlement.

## Commits and Pull Requests

Recent commit subjects are short, lowercase descriptions such as `customer khata credit ledger and order cancellation`. Keep each commit focused. In the pull request, describe the behavior change, record what you verified, and link a related issue when one exists. Include screenshots for visible UI changes and call out any changes to the JSON data format.
