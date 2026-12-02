// Synthetic acceptance fixture. Values and totals are integer cents.
export function totalCents(items, shippingCents = 0) {
  return items.reduce((total, item) => total + item.priceCents * item.quantity, shippingCents);
}
