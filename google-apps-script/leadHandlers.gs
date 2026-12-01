const BRAND = 'Genmax IT Solution';
const SPREADSHEET_NAME = BRAND + ' - Website Leads';
const IST = 'Asia/Kolkata';
const CHANNEL = 'genmax-lead-confirmation-v1';
const LEAD_STATUSES = ['New', 'Contacted', 'In Progress', 'Follow-up', 'Converted', 'Rejected'];
const RETRYABLE_MAIL_STATUSES = ['Pending', 'Failed', 'Quota Deferred'];
const EMAIL_COLUMN = 'Email Notification Status';
const REQUEST_KEY_COLUMN = 'Request Key';
const DIGEST_COLUMN = 'Request Digest';
const MAX_PAYLOAD_BYTES = 16000;
const RATE_WINDOW_SECONDS = 600;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const ORIGIN = /^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?$/;
const EMAIL = /^[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)+$/i;
const WEBSITE = /^(?:https?:\/\/)?(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?(?::\d{1,5})?(?:[/?#][^\s]*)?$/iu;
const SINGLE_LINE_CONTROLS = /[\u0000-\u001f\u007f]/;
const MESSAGE_CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

// Keep these display values aligned with PRICING_PLANS in src/data/websiteContent.ts.
const PLANS = {
  starter: { name: 'Local SEO & Web Starter', price: '₹4,999 / month' },
  growth: { name: 'Growth SEO & Custom Web', price: '₹9,999 / month' },
  enterprise: { name: 'Enterprise Scale & App Dev', price: '₹19,999 / month' },
};

const CONTACT_SERVICES = [
  'Local SEO & Google Maps 3-Pack',
  'Comprehensive SEO & Penalty Recovery',
  'Website Design India',
  'WordPress & WooCommerce Stores',
  'Custom Laravel / CodeIgniter / Matx',
  'iOS & Android Mobile App Development',
  'Website Redesign & Speed Optimization',
];

const COMMON_FIELDS = {
  name: { label: 'Customer Name', limit: 120 },
  email: { label: 'Customer Email', limit: 254, pattern: EMAIL },
  phone: { label: 'Phone / WhatsApp', limit: 32, pattern: /^\+?[\d(). \-]+$/ },
  websiteUrl: { label: 'Website URL / Domain', limit: 500, pattern: WEBSITE },
};

const QUOTE_COLUMNS = {
  service: 'Selected Service',
  plan: 'Selected Plan',
  pages: 'Requested Pages',
  products: 'Requested Products',
  addOns: 'Selected Add-ons',
  gateways: 'Payment Gateways',
  projectType: 'Application Project Type',
  authentication: 'Authentication',
  roles: 'User Roles',
  modules: 'Modules & Integrations',
  oneTimeEstimate: 'One-time Estimate',
  monthlyEstimate: 'Monthly Estimate',
  lineItems: 'Estimate Breakdown',
};

const FORMS = {
  contact: {
    name: 'Contact Inquiry', tab: 'Contact Inquiries',
    fields: {
      name: COMMON_FIELDS.name, email: COMMON_FIELDS.email, phone: COMMON_FIELDS.phone,
      service: { label: 'Selected Service', limit: 160, options: CONTACT_SERVICES },
      message: { label: 'Project Scope & Goals', limit: 3000, multiline: true },
    },
  },
  quickAudit: {
    name: 'Quick Website & SEO Audit', tab: 'Quick Audits',
    fields: { websiteUrl: COMMON_FIELDS.websiteUrl, email: COMMON_FIELDS.email },
  },
  freeAudit: {
    name: 'Free SEO & Website Audit', tab: 'Free Audit Requests', hasPlan: true,
    fields: {
      websiteUrl: COMMON_FIELDS.websiteUrl, fullName: COMMON_FIELDS.name,
      email: COMMON_FIELDS.email, phone: COMMON_FIELDS.phone,
      serviceInterest: { label: 'Selected Service', limit: 160 },
      targetGoal: { label: 'Top Goal', limit: 200 },
    },
  },
  verifyDetails: {
    name: 'Verify Your Details', tab: 'Verified Details', uniqueEmail: true,
    fields: { name: COMMON_FIELDS.name, email: COMMON_FIELDS.email, phone: COMMON_FIELDS.phone },
  },
  websiteQuote: {
    name: 'Custom Website Quote', tab: 'Custom Website Quotes', hasQuote: true,
    fields: {
      name: COMMON_FIELDS.name,
      company: { label: 'Company Name', limit: 160, optional: true },
      email: COMMON_FIELDS.email,
      phone: COMMON_FIELDS.phone,
      country: { label: 'Country', limit: 100 },
      currency: { label: 'Quote Currency', limit: 3 },
      budget: { label: 'Budget Range', limit: 100, optional: true },
      timeline: { label: 'Project Timeline', limit: 100, optional: true },
      requirements: { label: 'Additional Requirements', limit: 3000, optional: true, multiline: true },
    },
  },
};

function doPost(event) {
  const post = event && event.postData;
  const framed = /^(?:application\/x-www-form-urlencoded)(?:;|$)/i.test(post?.type || '');
  let requestKey = '';
  let origin = '';
  let result;
  try {
    if (!post || Number(post.length) > (framed ? MAX_PAYLOAD_BYTES * 3 + 8 : MAX_PAYLOAD_BYTES)) reject_('PAYLOAD_TOO_LARGE');
    const raw = framed ? event.parameter?.payload : post.contents;
    if (typeof raw !== 'string' || raw.length > MAX_PAYLOAD_BYTES) reject_('INVALID_PAYLOAD');
    if (Utilities.newBlob(raw).getBytes().length > MAX_PAYLOAD_BYTES) reject_('PAYLOAD_TOO_LARGE');
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      reject_('INVALID_PAYLOAD');
    }
    const config = getConfig_();
    if (typeof body?.requestKey === 'string' && UUID.test(body.requestKey)) requestKey = body.requestKey;
    origin = approvedOrigin_(body?.sourceUrl, config.origins);
    if (!origin) reject_('SOURCE_NOT_ALLOWED');
    if (!requestKey) reject_('INVALID_REQUEST_KEY');
    result = storeSubmission_(validate_(body), config);
  } catch (error) {
    if (!error.publicCode) console.error('Lead storage or setup error. Check Script Properties, permissions and worksheet headers.');
    result = { ok: false, code: error.publicCode || 'SERVICE_UNAVAILABLE' };
  }
  const envelope = { ...result, requestKey };
  return framed ? frameResponse_(envelope, origin) : jsonResponse_(envelope);
}

function doGet(event) {
  const status = { service: BRAND + ' Website Leads' };
  if (event?.parameter?.check === 'websiteQuote') {
    status.formTypes = Object.keys(FORMS);
    status.websiteQuotePricingLoaded = typeof resolveBundledWebsiteQuotePricing_ === 'function';
    if (status.websiteQuotePricingLoaded) status.websiteQuotePricingSource = 'embedded';
  }
  return jsonResponse_(status);
}

function getConfig_() {
  const properties = PropertiesService.getScriptProperties().getProperties();
  const origins = (properties.ALLOWED_ORIGINS || 'https://genmaxitsolution.vercel.app,http://localhost:3000').split(',')
    .map((origin) => origin.trim()).filter((origin) => ORIGIN.test(origin));
  return {
    spreadsheetId: properties.SPREADSHEET_ID || '',
    recipient: (properties.NOTIFICATION_EMAIL || '').trim(),
    origins,
    globalLimit: positiveLimit_(properties.GLOBAL_RATE_LIMIT, 60),
    emailLimit: positiveLimit_(properties.EMAIL_RATE_LIMIT, 5),
  };
}

function positiveLimit_(value, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 1000 ? number : fallback;
}

function approvedOrigin_(sourceUrl, origins) {
  if (typeof sourceUrl !== 'string' || sourceUrl.length > 2048 || SINGLE_LINE_CONTROLS.test(sourceUrl) || /[\\\s]/.test(sourceUrl)) return '';
  const origin = sourceUrl.match(/^(https?:\/\/[a-z0-9.-]+(?::\d{1,5})?)(?=[/?#]|$)/)?.[1];
  return origins.includes(origin) ? origin : '';
}

function validate_(body) {
  if (typeof body.formType !== 'string' || !Object.prototype.hasOwnProperty.call(FORMS, body.formType)) reject_('UNKNOWN_FORM');
  if (body.websiteFax !== '') reject_('SPAM_REJECTED');
  const form = FORMS[body.formType];
  const input = body.fields;
  const fieldCount = Object.keys(form.fields).length + (form.hasPlan || form.hasQuote ? 1 : 0);
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== fieldCount) {
    reject_('INVALID_FIELDS');
  }

  const fields = {};
  for (const [key, rule] of Object.entries(form.fields)) {
    if (typeof input[key] !== 'string') reject_('INVALID_FIELDS');
    const value = input[key].trim();
    const controls = rule.multiline ? MESSAGE_CONTROLS : SINGLE_LINE_CONTROLS;
    if ((!value && !rule.optional) || value.length > rule.limit || controls.test(value) || (rule.pattern && !rule.pattern.test(value))
      || (rule.options && !rule.options.includes(value))) reject_('INVALID_FIELDS');
    fields[key] = value;
  }
  if (fields.phone && (!/^\d{7,15}$/.test(fields.phone.replace(/\D/g, '')) || (form.uniqueEmail && fields.phone.length < 8))) {
    reject_('INVALID_PHONE');
  }
  let planId = '';
  if (form.hasPlan) {
    planId = input.planId;
    if (typeof planId !== 'string' || (planId && !Object.prototype.hasOwnProperty.call(PLANS, planId))) reject_('INVALID_PLAN');
  }
  const quote = form.hasQuote ? validateQuote_(body.requestKey, fields, input.selection) : null;
  return { form, fields, planId, quote, requestKey: body.requestKey, sourceUrl: body.sourceUrl };
}

function validateQuote_(requestKey, fields, rawSelection) {
  if (typeof rawSelection !== 'string' || rawSelection.length > 4096) reject_('INVALID_QUOTE');
  let selection;
  try {
    selection = JSON.parse(rawSelection);
  } catch {
    reject_('INVALID_QUOTE');
  }
  if (typeof resolveBundledWebsiteQuotePricing_ !== 'function') reject_('QUOTE_PRICING_UNAVAILABLE');
  const details = resolveBundledWebsiteQuotePricing_({ id: requestKey, currency: fields.currency, contact: fields, selection });
  if (!details) reject_('INVALID_QUOTE');
  fields.email = fields.email.toLowerCase();
  return { selection, details };
}

function reject_(code) {
  const error = new Error(code);
  error.publicCode = code;
  throw error;
}

function schema_(form) {
  return ['Submission ID', 'Submission Date', 'Submission Time', 'Form Name']
    .concat(Object.values(form.fields).map((rule) => rule.label))
    .concat(form.hasPlan ? ['Selected Plan', 'Selected Price'] : [])
    .concat(form.hasQuote ? Object.values(QUOTE_COLUMNS) : [])
    .concat(['Source Page URL', 'Lead Status', EMAIL_COLUMN, REQUEST_KEY_COLUMN, DIGEST_COLUMN]);
}

function openSpreadsheet_(config) {
  if (!/^[\w-]+$/.test(config.spreadsheetId)) throw new Error('Set SPREADSHEET_ID in Script Properties.');
  return SpreadsheetApp.openById(config.spreadsheetId);
}

// Run from the Apps Script editor. A trailing underscore keeps admin functions private.
function setupLeadSpreadsheet_() {
  if (typeof resolveBundledWebsiteQuotePricing_ !== 'function') throw new Error('Replace Code.gs with the complete generated Code.gs before setup.');
  const config = getConfig_();
  if (config.recipient.length > 254 || !EMAIL.test(config.recipient)) throw new Error('Set NOTIFICATION_EMAIL to one valid email address.');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spreadsheet = openSpreadsheet_(config);
    const existing = spreadsheet.getSheets();
    if (existing.length === 1 && existing[0].getLastRow() === 0 && existing[0].getName() !== FORMS.contact.tab
      && !Object.values(FORMS).some((form) => form.tab === existing[0].getName())) {
      existing[0].setName(FORMS.contact.tab);
    }
    spreadsheet.rename(SPREADSHEET_NAME);
    spreadsheet.setSpreadsheetTimeZone(IST);
    for (const form of Object.values(FORMS)) {
      const sheet = spreadsheet.getSheetByName(form.tab) || spreadsheet.insertSheet(form.tab);
      const columns = schema_(form);
      const maxColumns = sheet.getMaxColumns();
      if (columns.length > maxColumns) sheet.insertColumnsAfter(maxColumns, columns.length - maxColumns);
      const header = sheet.getRange(1, 1, 1, columns.length);
      const current = header.getDisplayValues()[0];
      if (current.some((value, index) => value && value !== columns[index]) || (sheet.getLastRow() > 1 && current.every((value) => !value))) {
        throw new Error('Unexpected headers on ' + form.tab + '. Restore the configured column order before setup.');
      }
      const rows = sheet.getMaxRows();
      sheet.getRange(2, 1, rows - 1, columns.length).setNumberFormat('@').setVerticalAlignment('top');
      sheet.getRange(2, 2, rows - 1, 1).setNumberFormat('yyyy-mm-dd');
      sheet.getRange(2, 3, rows - 1, 1).setNumberFormat('hh:mm:ss');
      sheet.getRange(2, columns.indexOf('Lead Status') + 1, rows - 1, 1).setDataValidation(leadStatusRule_());
      header.setValues([columns]).setBackground('#312e81').setFontColor('#ffffff').setFontWeight('bold');
      sheet.setFrozenRows(1);
      // Include the hidden request columns so filtering or sorting moves each complete lead.
      if (!sheet.getFilter()) sheet.getRange(1, 1, rows, columns.length).createFilter();
      const visibleColumns = columns.indexOf(EMAIL_COLUMN) + 1;
      sheet.autoResizeColumns(1, visibleColumns);
      for (let column = 1; column <= visibleColumns; column++) {
        sheet.setColumnWidth(column, Math.max(115, Math.min(sheet.getColumnWidth(column) + 36, 340)));
      }
      sheet.hideColumns(columns.indexOf(REQUEST_KEY_COLUMN) + 1, 2);
    }
    SpreadsheetApp.flush();
    console.info('Lead worksheets are ready. Remaining MailApp recipients today: ' + MailApp.getRemainingDailyQuota());
  } finally {
    lock.releaseLock();
  }
}

function leadStatusRule_() {
  return SpreadsheetApp.newDataValidation().requireValueInList(LEAD_STATUSES, true).setAllowInvalid(false).build();
}

function storeSubmission_(data, config) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(7000)) reject_('BUSY');
  try {
    const sheet = openSpreadsheet_(config).getSheetByName(data.form.tab);
    const columns = schema_(data.form);
    if (!sheet || (data.form.hasQuote && sheet.getMaxColumns() < columns.length)
      || sheet.getRange(1, 1, 1, columns.length).getDisplayValues()[0].some((value, index) => value !== columns[index])) {
      if (data.form.hasQuote) reject_('QUOTE_SHEET_SETUP_REQUIRED');
      throw new Error('Run setupLeadSpreadsheet_ first.');
    }
    const digestInput = [data.fields, data.planId, data.sourceUrl];
    if (data.quote) digestInput.push(data.quote.selection);
    const digest = hash_(JSON.stringify(digestInput));
    const existing = findRow_(sheet, columns.indexOf(REQUEST_KEY_COLUMN) + 1, data.requestKey);
    if (existing) {
      if (sheet.getRange(existing, columns.indexOf(DIGEST_COLUMN) + 1).getValue() !== digest) reject_('REQUEST_KEY_CONFLICT');
      return { ok: true, submissionId: sheet.getRange(existing, 1).getValue() };
    }

    const email = data.fields.email.toLowerCase();
    applyRateLimit_(config, email);
    if (data.form.uniqueEmail && findRow_(sheet, columns.indexOf(COMMON_FIELDS.email.label) + 1, email)) {
      reject_('EMAIL_ALREADY_REGISTERED');
    }

    const submissionId = 'GMX-' + Utilities.getUuid();
    const now = new Date();
    const date = Utilities.formatDate(now, IST, 'yyyy-MM-dd');
    const time = Utilities.formatDate(now, IST, 'HH:mm:ss');
    const [hours, minutes, seconds] = time.split(':').map(Number);
    const dateNumber = Date.parse(date + 'T00:00:00Z') / 86400000 + 25569;
    const timeNumber = (hours * 3600 + minutes * 60 + seconds) / 86400;
    const rowValues = [submissionId, dateNumber, timeNumber, data.form.name]
      .concat(Object.values(data.fields));
    if (data.form.hasPlan) rowValues.push(PLANS[data.planId]?.name || '', PLANS[data.planId]?.price || '');
    if (data.quote) rowValues.push(...Object.keys(QUOTE_COLUMNS).map((key) => data.quote.details[key] ?? ''));
    rowValues.push(data.sourceUrl, 'New', 'Pending', data.requestKey, digest);

    const row = sheet.getLastRow() + 1;
    // Grow inside the filter range. Keep the last physical row as a spare.
    if (row >= sheet.getMaxRows()) sheet.insertRowsBefore(sheet.getMaxRows(), 100);
    const range = sheet.getRange(row, 1, 1, columns.length);
    range.setNumberFormats([columns.map((_, index) => index === 1 ? 'yyyy-mm-dd' : index === 2 ? 'hh:mm:ss' : '@')]);
    sheet.getRange(row, columns.indexOf('Lead Status') + 1).setDataValidation(leadStatusRule_());
    range.setVerticalAlignment('top').setWrap(true).setValues([rowValues.map(sheetValue_)]);
    SpreadsheetApp.flush();

    // Keep a confirmed lead when email or an email-status update fails.
    try {
      sendNotification_(sheet, submissionId, columns, config.recipient);
    } catch {
      console.error('Notification status could not be updated for ' + submissionId + '. Check its worksheet.');
    }
    return { ok: true, submissionId };
  } finally {
    lock.releaseLock();
  }
}

function findRow_(sheet, column, value) {
  const rowCount = sheet.getLastRow() - 1;
  if (rowCount < 1) return 0;
  const match = sheet.getRange(2, column, rowCount, 1).createTextFinder(value).matchEntireCell(true).findNext();
  return match ? match.getRow() : 0;
}

function applyRateLimit_(config, email) {
  const cache = CacheService.getScriptCache();
  const window = Math.floor(Date.now() / (RATE_WINDOW_SECONDS * 1000));
  const totalKey = 'lead-total-' + window;
  const emailKey = 'lead-email-' + window + '-' + hash_(email);
  const hits = cache.getAll([totalKey, emailKey]);
  const total = Number(hits[totalKey] || 0);
  const individual = Number(hits[emailKey] || 0);
  if (total >= config.globalLimit || individual >= config.emailLimit) reject_('RATE_LIMITED');
  cache.putAll({ [totalKey]: String(total + 1), [emailKey]: String(individual + 1) }, RATE_WINDOW_SECONDS);
}

function hash_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(bytes);
}

function sheetValue_(value) {
  return typeof value === 'string' && /^[\s\u200b\ufeff]*[=+\-@']/.test(value) ? "'" + value : value;
}

function sendNotification_(sheet, submissionId, columns, recipient) {
  const row = findRow_(sheet, 1, submissionId);
  if (!row) throw new Error('Missing lead for notification.');
  const statusColumn = columns.indexOf(EMAIL_COLUMN) + 1;
  const status = sheet.getRange(row, statusColumn);
  if (recipient.length > 254 || !EMAIL.test(recipient)) {
    status.setValue('Failed');
    SpreadsheetApp.flush();
    return 'Failed';
  }

  let outcome;
  try {
    if (MailApp.getRemainingDailyQuota() < 1) outcome = 'Quota Deferred';
  } catch {
    outcome = 'Failed';
  }
  if (!outcome) {
    const values = sheet.getRange(row, 1, 1, columns.indexOf('Lead Status')).getDisplayValues()[0];
    const link = sheet.getParent().getUrl() + '#gid=' + sheet.getSheetId();
    const mail = notification_(columns, values, link);
    status.setValue('Sending');
    SpreadsheetApp.flush();
    try {
      MailApp.sendEmail({ ...mail, to: recipient });
      outcome = 'Sent';
    } catch {
      outcome = 'Failed';
    }
  }
  const currentRow = findRow_(sheet, 1, submissionId);
  if (!currentRow) throw new Error('Lead was removed during notification.');
  sheet.getRange(currentRow, statusColumn).setValue(outcome);
  SpreadsheetApp.flush();
  return outcome;
}

function notification_(columns, values, link) {
  const entries = values.map((value, index) => [columns[index], value]);
  entries[1][0] = 'Submission Date (IST)';
  entries[2][0] = 'Submission Time (IST)';
  const replyTo = values[columns.indexOf(COMMON_FIELDS.email.label)];
  const htmlRows = entries.map(([label, value]) =>
    '<tr><td style="padding:9px 0;border-bottom:1px solid #e2e8f0"><strong style="color:#312e81">' + escapeHtml_(label)
      + '</strong><br><span style="overflow-wrap:anywhere;word-break:break-word">' + escapeHtml_(value || '—').replace(/\r\n|\r|\n/g, '<br>')
      + '</span></td></tr>').join('');
  return {
    name: BRAND,
    subject: 'New ' + values[3] + ' Submission | ' + BRAND,
    body: BRAND + '\n\n' + entries.map(([label, value]) => label + ': ' + (value || '—')).join('\n') + '\n\nGoogle Sheet: ' + link,
    htmlBody: '<div style="background:#f1f5f9;padding:16px;font:15px/1.5 Arial,sans-serif;color:#0f172a">'
      + '<div style="max-width:620px;margin:auto;background:#fff;border-radius:12px;overflow:hidden">'
      + '<div style="background:#312e81;color:#fff;padding:24px"><div style="font-size:14px;color:#a5f3fc">' + BRAND
      + '</div><h1 style="font-size:24px;margin:6px 0 0">New ' + escapeHtml_(values[3]) + ' Submission</h1></div>'
      + '<div style="padding:20px 24px"><table role="presentation" width="100%" style="table-layout:fixed;border-collapse:collapse">'
      + htmlRows + '</table><p style="margin:24px 0 8px"><a href="' + escapeHtml_(link)
      + '" style="display:inline-block;background:#4338ca;border-radius:8px;padding:10px 16px;color:#fff;text-decoration:none">Open Google Sheet</a>'
      + '</p></div></div></div>',
    ...(replyTo && replyTo.length <= 254 && EMAIL.test(replyTo) ? { replyTo } : {}),
  };
}

function escapeHtml_(value) {
  const replacements = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

function jsonResponse_(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function frameResponse_(result, origin) {
  const serialize = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const script = origin
    ? '<script>window.top.postMessage(' + serialize({ channel: CHANNEL, result }) + ',' + serialize(origin) + ');</script>'
    : '';
  return HtmlService.createHtmlOutput('<!doctype html><html><body>' + script + '</body></html>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Run from the editor after checking MailApp quota. Each run handles up to 20 leads.
function retryFailedNotifications_() {
  const config = getConfig_();
  const spreadsheet = openSpreadsheet_(config);
  const lock = LockService.getScriptLock();
  let remaining = 20;
  for (const form of Object.values(FORMS)) {
    if (!remaining) break;
    const sheet = spreadsheet.getSheetByName(form.tab);
    if (!sheet || sheet.getLastRow() < 2) continue;
    const columns = schema_(form);
    const matches = sheet.getRange(2, columns.indexOf(EMAIL_COLUMN) + 1, sheet.getLastRow() - 1, 1)
      .createTextFinder('^(Pending|Failed|Quota Deferred)$').useRegularExpression(true).findAll();
    for (const match of matches) {
      lock.waitLock(10000);
      try {
        if (!RETRYABLE_MAIL_STATUSES.includes(match.getValue())) continue;
        const submissionId = sheet.getRange(match.getRow(), 1).getValue();
        const result = sendNotification_(sheet, submissionId, columns, config.recipient);
        remaining--;
        if (!remaining || result === 'Quota Deferred') return;
      } finally {
        lock.releaseLock();
      }
    }
  }
}
