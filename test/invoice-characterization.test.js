const test = require('node:test');
const assert = require('node:assert/strict');

const config = require('../config');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');
const reports = require('../lib/reports');

function order(overrides = {}) {
  return {
    id: 7,
    date: '29/11/2026',
    customer: 'Test customer',
    paymentMode: 'cash',
    status: 'completed',
    items: [{ id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 100, qty: 1 }],
    coupon: '',
    ...overrides
  };
}

test('checkout uses the HSN GST slab and discounts before tax', () => {
  const items = [{ name: 'Rice', hsn: '1006', price: 100, qty: 1 }];

  assert.deepEqual(
    (({ subtotal, discount, taxable, tax, cgst, sgst, total }) => ({ subtotal, discount, taxable, tax, cgst, sgst, total }))(pricing.computeTotals(items, 'SAVE10')),
    { subtotal: 100, discount: 0, taxable: 100, tax: 5, cgst: 2.5, sgst: 2.5, total: 105 }
  );
});

test('invoice GST breakdown matches the checkout order line and total', () => {
  const checkoutItems = [{ id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 100, qty: 1 }];
  const checkout = pricing.computeTotals(checkoutItems, '');
  const savedOrder = order({
    items: checkoutItems,
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    total: checkout.total
  });
  const result = invoice.computeInvoiceFigures(savedOrder);

  assert.equal(config.tax.hsnSlabs['1006'], 5);
  assert.equal(result.rows[0].gstPercent, checkout.lines[0].gstPercent);
  assert.equal(result.tax, checkout.tax);
  assert.equal(result.cgst, checkout.cgst);
  assert.equal(result.sgst, checkout.sgst);
  assert.equal(result.total, checkout.total);
});

test('invoice applies capped coupon discount to taxable value before matching checkout GST', () => {
  const checkoutItems = [{ id: 1, name: 'Rice', hsn: '1006', price: 2000, qty: 1 }];
  const checkout = pricing.computeTotals(checkoutItems, 'SAVE10');
  const savedOrder = order({
    coupon: 'SAVE10',
    items: checkoutItems,
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    total: checkout.total
  });
  const result = invoice.computeInvoiceFigures(savedOrder);

  assert.equal(result.discount, 150);
  assert.equal(result.tax, checkout.tax);
  assert.equal(result.total, checkout.total);
});

test('invoice accepts a coupon at the rounded checkout subtotal threshold', () => {
  const result = invoice.computeInvoiceFigures(order({
    coupon: 'FLAT50',
    items: [
      { name: 'Rice', hsn: '1006', price: 85.35, qty: 3 },
      { name: 'Butter', hsn: '0405', price: 43.95, qty: 1 }
    ]
  }));

  assert.equal(result.subtotal, 300);
  assert.equal(result.discount, 50);
  assert.equal(result.tax, 15.06);
  assert.equal(result.total, 265.06);
});

test('invoice uses checkout rounding for fractional line tax', () => {
  const result = invoice.computeInvoiceFigures(order({
    items: [{ name: 'Fractional item', gstRate: 5, price: 0.1, qty: 3 }]
  }));

  assert.equal(result.rows[0].lineTax, 0.02);
  assert.equal(result.tax, 0.02);
  assert.equal(result.total, 0.32);
});

test('invoice render omits a mismatch banner when invoice equals recorded checkout total', () => {
  const html = invoice.render(order({ total: 105 }));

  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});

test('GST reconciliation reports a match when invoice and checkout calculations agree', () => {
  const row = reports.getGstReconciliation({ orders: [order({ total: 105, tax: 5, subtotal: 100, discount: 0 })] }).rows[0];

  assert.equal(row.invoiceTotal, 105);
  assert.equal(row.invoiceTax, 5);
  assert.equal(row.delta, 0);
  assert.equal(row.matched, true);
});

test('CURRENT BEHAVIOUR: GST reconciliation excludes cancelled orders', () => {
  const result = reports.getGstReconciliation({
    orders: [order({ status: 'cancelled', total: 100, tax: 5 })]
  });

  assert.equal(result.totalChecked, 0);
  assert.equal(result.mismatchCount, 0);
  assert.deepEqual(result.rows, []);
});
