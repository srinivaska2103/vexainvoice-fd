/**
 * Centralized Frontend Plan Entitlement Helper
 * Mirrors backend/src/utils/subscriptionPolicy.js
 */

export const PLAN_HIERARCHY = {
  RESTRICTED: 0,
  BASIC: 1,
  STANDARD: 2,
  PREMIUM: 3,
  LIFETIME: 4
};

export const PLAN_META = {
  BASIC: {
    name: 'VEXA Basic',
    monthlyPrice: '₹199/mo',
    annualPrice: '₹1,999/yr'
  },
  STANDARD: {
    name: 'VEXA Standard',
    monthlyPrice: '₹399/mo',
    annualPrice: '₹3,999/yr'
  },
  PREMIUM: {
    name: 'VEXA Premium',
    monthlyPrice: '₹699/mo',
    annualPrice: '₹6,999/yr'
  },
  LIFETIME: {
    name: 'VEXA Lifetime',
    monthlyPrice: '₹19,999 one-time',
    annualPrice: '₹19,999 one-time'
  }
};

/**
 * Resolve the current company's effective plan tier from business object
 */
export function resolveCurrentPlanTier(business) {
  if (!business) return 'RESTRICTED';

  if (
    business.self_shopping_status === 'LIFETIME_ACTIVE' ||
    String(business.subscription_tier || '').toUpperCase() === 'LIFETIME'
  ) {
    return 'LIFETIME';
  }

  const isRestricted =
    business.subscription_allowed === false ||
    business.subscription_status === 'EXPIRED' ||
    business.subscription_status === 'CANCELLED' ||
    business.subscription_status === 'NO_SUBSCRIPTION' ||
    (business.subscription_status === 'PENDING' && business.license_status !== 'ACTIVE');

  if (isRestricted) return 'RESTRICTED';

  const tier = String(business.subscription_tier || '').toUpperCase();
  if (tier === 'PREMIUM' || tier === 'GROWTH' || business.self_shopping_status === 'GROWTH_ACTIVE') {
    return 'PREMIUM';
  }
  if (tier === 'STANDARD') {
    return 'STANDARD';
  }
  if (tier === 'BASIC' || tier === 'STARTER') {
    return 'BASIC';
  }

  return 'BASIC';
}

/**
 * Route-to-minimum-plan mapping
 */
export const ROUTE_REQUIRED_PLAN = {
  '/crm/whatsapp/campaigns': 'PREMIUM',
  '/sales/orders': 'PREMIUM',
  '/campaigns': 'PREMIUM',
  '/crm': 'STANDARD',
  '/quotations': 'STANDARD',
  '/purchases': 'STANDARD',
  '/stock': 'STANDARD',
  '/returns': 'STANDARD',
  '/payments': 'STANDARD',
  '/suppliers': 'STANDARD',
  '/settings/roles': 'STANDARD',
  '/settings/users': 'STANDARD',
  '/settings/whatsapp': 'STANDARD'
};

export function getRequiredPlanForRoute(href = '') {
  const sortedEntries = Object.entries(ROUTE_REQUIRED_PLAN).sort((a, b) => b[0].length - a[0].length);
  for (const [prefix, requiredPlan] of sortedEntries) {
    if (href === prefix || href.startsWith(`${prefix}/`)) {
      return requiredPlan;
    }
  }
  return 'BASIC';
}

export function hasPlanAccess(currentTier, requiredPlan = 'BASIC') {
  const currentRank = PLAN_HIERARCHY[currentTier] ?? 0;
  const requiredRank = PLAN_HIERARCHY[requiredPlan] ?? 1;
  return currentRank >= requiredRank;
}
