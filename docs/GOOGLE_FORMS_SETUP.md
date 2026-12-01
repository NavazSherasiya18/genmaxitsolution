# Genmax IT Solution website leads

The React integration submits five agency lead forms to one Google Apps Script web app. Apps Script writes each lead to a dedicated worksheet and uses MailApp to send a notification after the row is saved. The website shows success only after it receives the submission ID.

## Update an existing deployment

An Apps Script web app URL ending in `/exec` runs the version selected for that specific deployment. Saving files in the editor or running setup updates the saved project and the spreadsheet. The existing web app starts using the updated form registry after you publish a new version to that deployment. [Google's deployment guide](https://developers.google.com/apps-script/concepts/deployments)

1. Open the Google spreadsheet that already contains your leads, then choose **Extensions → Apps Script**. Find the web app in **Deploy → Manage deployments** and confirm its `/exec` URL matches `VITE_GOOGLE_SCRIPT_URL` in your local environment.
2. Replace all of `Code.gs` with the complete [generated Code.gs](../google-apps-script/Code.gs) and save. It includes the pricing catalog and calculation. An existing `WebsiteQuotePricing.gs` file can stay in the project. Use the **V8** runtime in **Project Settings**.
3. In **Project Settings → Script properties**, confirm `SPREADSHEET_ID` points to the same workbook, `NOTIFICATION_EMAIL` is `navazsherasiya0@gmail.com`, and the existing `ALLOWED_ORIGINS` includes `http://localhost:3000` for local testing. Keep any other existing allowed origins.
4. Select `setupLeadSpreadsheet_` and click **Run**. The function reuses the **Custom Website Quotes** tab by name or creates it if absent. It preserves existing lead rows and rejects a conflicting header rather than overwriting it. If setup reports a header mismatch, compare row 1 with the configured column order before changing it. Keep the tab and its data.
5. Open **Deploy → Manage deployments**, select the web app from step 1, click **Edit**, choose **New version**, and click **Deploy**. For the public form, keep **Execute as** set to the owner and **Who has access** set to **Anyone**. Updating the same deployment keeps its `/exec` URL.
6. In a private browser window, open the existing `/exec` URL with `?check=websiteQuote` appended. The JSON should list `websiteQuote` under `formTypes` and show `"websiteQuotePricingLoaded": true` and `"websiteQuotePricingSource": "embedded"`. If either pricing field is missing or different, recheck the pasted file, deployment URL, and version from steps 1, 2, and 5.
7. Submit a test from **Solutions & Plans → Request Custom Quote**. Check **Custom Website Quotes** for the matching reference, customer details, selections, currency, budget, **One-time Estimate**, **Monthly Estimate** when applicable, and **Estimate Breakdown**. Check the same submission ID in the email at the configured inbox. If the current website build already sends `websiteQuote` to this same URL, the fix takes effect when the Apps Script version is deployed.

`Code.gs` registers the case-sensitive `websiteQuote` form, validates the 10 fields, and calculates the estimate from its embedded server pricing catalog. **One-time Estimate** is the total development estimate, and recurring maintenance is recorded separately. An unconfigured rate shows **Price on Request**.

## Forms and worksheets

| Form and location | Submit button | Submitted fields | Worksheet |
| --- | --- | --- | --- |
| Contact Inquiry at `/contact` | Submit Project Inquiry | Full name, email, phone/WhatsApp, primary service focus, project scope and goals | **Contact Inquiries** |
| Quick Website & SEO Audit on the home page | Run Free Audit & Send Recommendations | Website/domain, business email | **Quick Audits** |
| Free SEO & Website Audit modal | Generate My Free Audit Report | Website/domain, name, phone/WhatsApp, work email, primary service focus, top goal. Opening from a pricing card also captures its plan and displayed monthly price. | **Free Audit Requests** |
| Verify Your Details popup | Verify & Connect With Team | Full name, business email, phone/WhatsApp | **Verified Details** |
| Custom Website Quote at `/solutions-and-plans` or `/pricing` | Send Quote Request | Name, company, email, phone, country, currency, budget, timeline, requirements, website type and package or application scope, selected options, calculated estimates | **Custom Website Quotes** |

The audit forms accept a domain with or without `https://`. A phone number can have a leading `+` and formatting punctuation and must contain 7–15 digits. Verification permits one entry per email address in its worksheet. Custom quotes require name, email, phone, and country. Company, budget, timeline, and additional requirements can be left blank. Portfolio and showcase forms serve their respective demo workflows.

All five worksheets include an ID, date and time in IST, form name, source page URL, lead status, and email notification status. Each also has its own fields from the table above. The setup adds a frozen header, a filter, sized columns, and a dropdown with **New**, **Contacted**, **In Progress**, **Follow-up**, **Converted**, and **Rejected**. Keep the hidden **Request Key** and **Request Digest** columns with their rows when sorting. Use the worksheet filter to sort the full range. New verification leads are available in **Verified Details**. The existing website admin panel reads its separate legacy data source.

## 1. Create the spreadsheet and authorize Apps Script

1. Sign in to the Google account that will own the spreadsheet, deploy the web app, and send notifications. Create a blank spreadsheet in Google Sheets and title it **Genmax IT Solution - Website Leads**.
2. Copy the spreadsheet ID from the address bar. In `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`, it is the portion between `/d/` and `/edit`.
3. In the spreadsheet, open **Extensions → Apps Script**. Name the Apps Script project **Genmax Website Leads**. Replace the starter content in `Code.gs` with the complete [generated Code.gs](../google-apps-script/Code.gs) and save.
4. Open **Project Settings → Script properties → Add script property**. Add these values and save:

   | Property | Value |
   | --- | --- |
   | `SPREADSHEET_ID` | The ID from step 2 |
   | `NOTIFICATION_EMAIL` | `navazsherasiya0@gmail.com` |
   | `ALLOWED_ORIGINS` | `https://genmaxitsolution.vercel.app,http://localhost:3000`. Add the exact scheme, host and port of each custom domain, local port, or Vercel preview you use. Use commas between origins and omit paths and trailing slashes. |
   | `GLOBAL_RATE_LIMIT` | Optional. Defaults to 60 valid attempts per 10-minute window across the five forms. |
   | `EMAIL_RATE_LIMIT` | Optional. Defaults to 5 valid attempts per email address per 10-minute window across the five forms. |

5. In the Apps Script editor, select `setupLeadSpreadsheet_` from the function dropdown and click **Run**. When prompted, review and grant the script access to the spreadsheet and permission to send mail as the deploying account. The function formats the five tabs and logs the remaining MailApp quota. It can be run again to restore setup for missing tabs or headers. Confirm the five tab names before deploying.
6. In Google Sheets, keep sharing **Restricted** and grant access only to the people who need to review leads. The sheet link in a notification uses the sheet's existing permissions. [Apps Script authorization](https://developers.google.com/apps-script/guides/services/authorization)

## 2. Deploy the web app

1. In Apps Script, select **Deploy → New deployment** and choose **Web app**.
2. Set **Execute as** to **Me** and **Who has access** to **Anyone**, which allows visitors to submit without signing into Google. Review the permissions and click **Deploy**. If **Anyone** is missing, check whether the account's Workspace policy allows anonymous web apps.
3. Copy the Web app URL ending in `/exec`, for example `https://script.google.com/macros/s/DEPLOYMENT_ID/exec`. Open it in a signed-out or private window. The endpoint should return a small JSON service identifier. [Google web app deployment](https://developers.google.com/apps-script/guides/web)

## 3. Configure local and Vercel environments

1. For local testing, create `.env.local` in the repo root with `VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec`. Run `npm run dev` and open `http://localhost:3000`. If `ALLOWED_ORIGINS` is already set, append `,http://localhost:3000` to its existing value and save. Script property changes apply without redeploying. If you launch Vite directly on port 5173, add `http://localhost:5173` as well.
2. In Vercel, open the existing project's **Settings → Environment Variables**. Add `VITE_GOOGLE_SCRIPT_URL` with the same `/exec` URL for **Production**. For a preview deployment, also set the variable in **Preview** and list that deployment's origin in Apps Script.
3. Redeploy the current website revision from **Deployments**, or trigger a fresh build on the production branch. Vite reads the endpoint at build time. Only the web app URL belongs in Vercel and local frontend settings. [Vercel environment variables](https://vercel.com/docs/environment-variables)

## 4. Run the live acceptance checklist

Use a test deployment or clearly identified sample submissions and valid test email addresses. Use a different address for each verification test.

- [ ] On desktop and mobile, submit each of the five forms in the table. The submit button should disable while saving. Confirm the success message after a receipt and verify the form clears after success.
- [ ] For each test, confirm there is exactly one row on the mapped worksheet and that the ID matches the email. Compare the recorded fields, source URL, **New** status, IST date and time, and **Sent** notification status.
- [ ] Open a pricing card on the homepage or `/pricing`, submit the audit modal, and compare the stored plan and monthly price to that card. Submit from a generic audit CTA to verify the plan and price cells are blank.
- [ ] Submit a configured website package and a custom application through **Request Custom Quote**. Compare the selected options, currency, budget, and calculated amounts in **Custom Website Quotes** with the quote summary. Verify that the dialog reference matches the stored submission ID.
- [ ] At `navazsherasiya0@gmail.com`, verify the subject, branding, field values, worksheet link, and customer Reply-To. Check spam if the email does not appear in the inbox.
- [ ] Try blank required fields, malformed email, invalid phone, and an invalid domain where applicable. Confirm that validation prevents submission without adding a row.
- [ ] Double-click submit. Verify that one request is saved. For a stronger test, interrupt the response after posting and retry in the same form with the same values. The saved row and receipt should be reused. Submit a second verification with the same email and changed details to verify the one-per-email rule.
- [ ] Test offline and restore the connection. Verify that the error appears without clearing the fields, then retry. In Chromium DevTools, you can temporarily replace `window.fetch` with a rejecting function before submit to exercise the iframe confirmation path. Reload the page afterward to restore fetch.
- [ ] On a staging script where no visitor is submitting, temporarily set `NOTIFICATION_EMAIL` to an invalid value. Submit a lead and verify the row is saved with **Failed**. Restore the property, run the retry function, and verify the notification changes to **Sent** without a second row.
- [ ] Confirm the existing navigation, pricing displays, modal entry points, and showcase routes still work. Download the lead workbook via **File → Download → Microsoft Excel (.xlsx)** and open it to verify the tabs and formatting. [Google Sheets and Excel](https://support.google.com/docs/answer/9331167)

Run the local checks with `npm run lint`, `npm run build`, and `node --import tsx --test tests/websiteForms.test.ts tests/websitePricing.test.ts`. Automated Apps Script tests simulate Google's services. Complete the checklist against the deployed endpoint to verify actual Sheets writes, inbox delivery, redirects, and export.

## 5. Maintain the deployment

- To change the recipient, edit `NOTIFICATION_EMAIL` under **Project Settings → Script properties**. The next send uses the new address.
- To retry unsent messages, restore the recipient or wait for the MailApp quota to reset. Select `retryFailedNotifications_` in the editor and click **Run**. Each run processes up to 20 existing **Pending**, **Failed**, or **Quota Deferred** rows. It stops when quota is exhausted. **Sent** rows are skipped. **Sent** records that MailApp accepted the send, so check the destination inbox for delivery.
- A row left in **Sending** can mean the script stopped before recording the result. Search the recipient inbox for its submission ID. When the original execution has ended, mark the row **Sent** if the email exists or set it to **Failed** before retrying if you confirm it was never sent. This avoids sending twice after an interrupted execution.
- After replacing the generated `Code.gs`, save and open **Deploy → Manage deployments**. Edit the active Web app deployment, select **New version**, and deploy. Rerun setup when a tab or sheet formatting needs repair. Editing the same deployment retains its URL. If you create a different deployment, update the Vercel/local URL and deploy a new website build. [Managing Apps Script versions](https://developers.google.com/apps-script/concepts/deployments)
- The three audit plan IDs resolve to their names and prices in Apps Script. If the agency pricing catalog changes, update the `PLANS` map in `google-apps-script/leadHandlers.gs` to match `src/data/websiteContent.ts`.
- After changing the lead handlers, custom pricing catalog, or estimate calculation, run `npm run generate:quote-pricing`. Replace `Code.gs` in Apps Script with the regenerated file and deploy a new script version. Deploy the updated website if its pricing changed. [Website development pricing](website-pricing.md)

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Google sign-in, access denied, or script endpoint HTML in a private window | Confirm the URL ends in `/exec`, the script executes as the owner, and **Anyone** has access. Verify that the deployment owner granted Sheets and MailApp permissions. |
| Generic confirmation error | Verify the deployed frontend has the correct environment variable, the exact browser origin appears in `ALLOWED_ORIGINS`, and all five tabs and headers are present. Check **Apps Script → Executions** for failures. |
| `UNKNOWN_FORM` for `websiteQuote` | Check that the frontend is calling the correct `/exec` deployment and publish a new version to it. Confirm the exact lowercase `w` and uppercase `Q`. |
| `QUOTE_PRICING_UNAVAILABLE` | Replace the entire Apps Script `Code.gs` with the generated file and publish a new version to the active deployment. Verify `websiteQuotePricingSource` is `embedded` at `/exec?check=websiteQuote`. |
| `QUOTE_SHEET_SETUP_REQUIRED` | Run `setupLeadSpreadsheet_` against the configured workbook, then check the existing **Custom Website Quotes** tab name and column order. |
| Browser CORS or redirect error | The client starts with a simple `text/plain` POST and follows Google's Content Service redirect. If it cannot read a matching response, it posts the same submission key through a hidden iframe. The Apps Script page sends a receipt to the configured site origin using `postMessage`. If a browser policy, extension, or site CSP blocks the Google endpoints or iframe, allow the configured Apps Script URL and its Google response origin and retry. The client needs a matching receipt to show success. [Content Service redirects](https://developers.google.com/apps-script/guides/content#redirects), [HTML Service framing](https://developers.google.com/apps-script/reference/html/x-frame-options-mode) |
| Duplicate or busy response | A retry with unchanged values in the same mounted form keeps its request key. Wait briefly before trying again. For verification, a different submission using an email already on its sheet is rejected. |
| Row saved but no email | Check the row status, the configured inbox and spam folder, the deploying account's quota, and Apps Script execution history. Use the retry procedure above. |
| New lead rejected after several attempts | The script rate limits valid attempts by email and across the site. Wait for the next 10-minute window. Cache eviction can reset these counters early. The source allowlist checks the URL supplied by the browser. The public endpoint uses that check, the size limit, and the honeypot to filter basic abuse. |

## Cost and capacity

| Component | Additional recurring cost |
| --- | --- |
| React integration | $0 |
| Google Apps Script web app | $0 within a consumer Google account's applicable quotas |
| Google Sheets | $0 within the account's Drive and Sheets limits |
| Gmail notifications through MailApp | $0 within the account's mail quota |
| Additional hosting | $0 on the existing Vercel plan |
| Additional database | $0 |
| Third-party subscriptions | $0 |

- Google currently lists 100 email recipients per day for consumer accounts and 1,500 for Google Workspace accounts. The quota counts recipients and is shared with other Apps Script activity on the sending account. Quotas are per user and reset 24 hours after the first request. The web app can keep accepting leads when its mail quota is depleted, subject to the remaining service limits. [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)
- Apps Script currently allows 6 minutes per execution, 30 simultaneous executions per user, and 1,000 per script. The default global application rate limit is 60 valid attempts per 10 minutes. The decoded request limit is 16,000 bytes. [Apps Script execution limits](https://developers.google.com/apps-script/guides/services/quotas#current_limitations)
- Google currently publishes a limit of up to 20 million cells or 100 MB for a spreadsheet, covering all tabs. The workbook and deployment also use the account's normal Drive and Vercel allowances. [Google Drive file limits](https://support.google.com/drive/answer/37603), [Vercel limits](https://vercel.com/docs/limits)
