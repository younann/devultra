import test from 'node:test'
import assert from 'node:assert/strict'
import { totals, money } from './totals.js'

test('totals', () => {
  const t = totals({ items: [{ price: 10000 }, { price: 5000 }], payments: [{ percent: 40 }, { percent: 60 }] })
  assert.deepEqual([t.rate, t.subtotal, t.vat, t.total], [18, 15000, 2700, 17700])
  assert.deepEqual(t.payments.map((p) => p.amount), [7080, 10620])
  assert.equal(totals({ items: [{ price: 100 }], vat: 0 }).total, 100)
  assert.match(money(17700), /17,700/)
  assert.match(money(17700), /₪/)
})
