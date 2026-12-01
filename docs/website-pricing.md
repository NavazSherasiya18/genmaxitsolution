# Website development pricing

Both `/solutions-and-plans` and `/pricing` render the configurator below the existing plans. Website development pricing lives in `src/data/websitePricing.ts` and is shared by the calculator and the Apps Script quote handler.

## Set prices and package policies

- Enter each approved INR, AED, or USD rate as a nonnegative integer in minor units. One hundred minor units are one rupee, dirham, or dollar. A missing currency rate displays **Price on Request**. A zero rate represents a free item.
- Configure package base prices in `PACKAGES`, page and product overages in `WEBSITE_PRICING`, feature rates in `ADD_ONS`, and gateway integration rates in `GATEWAYS`. Maintenance rates are monthly. Per-unit allowances come from each selected package.
- Set `delivery`, `revisions`, and `support` on a package when approved. Informational pages for eCommerce are scoped separately unless a package has a page allowance. Set `includedGateways` to a number for a defined allowance or `null` when scope must be confirmed before pricing.
- Run `npm run generate:quote-pricing` after updating the catalog or calculation. Copy the complete generated `Code.gs` to Apps Script and deploy it with the frontend so both use the same pricing.

## Run the quote service

- The website sends custom quotes to `VITE_GOOGLE_SCRIPT_URL`. Apps Script validates the configuration, calculates the estimate, and saves it under **Custom Website Quotes** before returning a reference. The worksheet stores customer details, selected options, budget, timeline, and estimates. [Google Sheets and Apps Script setup](GOOGLE_FORMS_SETUP.md)
- The legacy `POST /api/website-quotes` endpoint is available for existing API callers. Its JSON records remain in `WEBSITE_QUOTE_DATA_DIR` or the server user's `.genmax-it/website-quotes` directory.

## Run the pricing tests

`node --import tsx --test tests/websitePricing.test.ts`
