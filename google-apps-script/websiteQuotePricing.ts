import { ADD_ONS, GATEWAYS, PACKAGES, WEBSITE_TYPES, type Currency, type PackagedSelection } from '../src/data/websitePricing';
import { calculateEstimate } from '../src/utils/websiteEstimate';
import { parseQuoteRequest } from '../src/utils/websiteQuote';

function priceText(amount: number | null, currency: Currency) {
  return amount === null ? 'Price on Request' : `${currency} ${(amount / 100).toFixed(2)}`;
}

function packagedDetails(selection: PackagedSelection, currency: Currency) {
  const plan = PACKAGES[selection.type][selection.tier];
  const estimate = calculateEstimate(selection, currency);
  return {
    plan: plan.name,
    pages: String(selection.pages),
    products: selection.type === 'ecommerce' ? String(selection.products) : '',
    addOns: (Object.entries(selection.addOns) as [keyof typeof ADD_ONS, number][])
      .map(([key, quantity]) => `${ADD_ONS[key].name} × ${quantity}`).join('\n'),
    gateways: selection.gateways.map((key) => GATEWAYS[key].name).join(', '),
    oneTimeEstimate: priceText(estimate.oneTime, currency),
    monthlyEstimate: estimate.hasMonthly ? priceText(estimate.monthly, currency) : '',
    lineItems: estimate.lines.map((line) => {
      const cost = line.included ? 'Included' : priceText(line.amount, currency);
      return `${line.label} × ${line.quantity}: ${cost}${line.billing === 'monthly' ? ' / month' : ''}`;
    }).join('\n'),
  };
}

export function resolveWebsiteQuote_(request: unknown) {
  const parsed = parseQuoteRequest(request);
  if ('error' in parsed) return null;

  const { selection, currency } = parsed.quote;
  const service = WEBSITE_TYPES[selection.type];
  if (selection.type !== 'application') return { service, ...packagedDetails(selection, currency) };

  return {
    service,
    projectType: selection.scope.project,
    authentication: selection.scope.authentication,
    roles: selection.scope.roles.join(', '),
    modules: selection.scope.modules.join(', '),
    oneTimeEstimate: 'Custom Pricing — Request a Quote',
  };
}
