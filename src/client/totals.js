const ils = new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 })
export const money = (n) => ils.format(n)

// Whole shekels; extras are not part of the total
export function totals(p) {
  const rate = p.vat ?? 18
  const subtotal = p.items.reduce((sum, i) => sum + i.price, 0)
  const vat = Math.round((subtotal * rate) / 100)
  const total = subtotal + vat
  const payments = (p.payments || []).map((pay) => ({ ...pay, amount: Math.round((total * pay.percent) / 100) }))
  return { rate, subtotal, vat, total, payments }
}
