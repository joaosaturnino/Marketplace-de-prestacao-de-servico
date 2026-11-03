export function resolveNotificationCategory(actionView, explicitCategory = null) {
  if (explicitCategory && ['service', 'billing', 'marketing', 'system'].includes(explicitCategory)) {
    return explicitCategory;
  }

  const view = String(actionView || '').toLowerCase();
  if (['finance', 'billing', 'plans', 'payouts', 'withdrawals', 'boletos'].some((value) => view.includes(value))) {
    return 'billing';
  }
  if (['marketing', 'campaigns', 'benefits', 'coupons'].some((value) => view.includes(value))) {
    return 'marketing';
  }
  if (['security', 'audit', 'settings'].some((value) => view.includes(value))) {
    return 'system';
  }
  return 'service';
}
