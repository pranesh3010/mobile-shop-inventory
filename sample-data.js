// Made-up data, so the demo is not empty the first time it opens.
// "opening" is the stock four weeks ago.
// Each sale is [how many days ago, how many were sold].

import { STOCK_IN, SALE, applyMovement } from './stock.js';

const samples = [
  { name: 'Fast charging cable', brand: 'Generic', model: 'Type-C, 1 m', sku: 'CBL-TC-1M', category: 'Cables', opening: 40, reorderAt: 8, cost: 95, price: 149, sales: [[25, 4], [19, 5], [13, 4], [6, 5], [2, 4]] },
  { name: 'Screen guard', brand: 'Generic', model: 'Vivo Y16', sku: 'SG-VY16', category: 'Screen guards', opening: 20, reorderAt: 6, cost: 28, price: 99, sales: [[24, 3], [17, 4], [10, 4], [5, 3], [1, 2]] },
  { name: 'Power bank', brand: 'Zebronics', model: 'EnergiPod PB17, 10,000 mAh', sku: 'ZEB-PB17', category: 'Power banks', opening: 8, reorderAt: 3, cost: 720, price: 999, sales: [[20, 1], [8, 1]] },
  { name: 'Back cover', brand: 'Generic', model: 'OPPO A6x 5G', sku: 'BC-OA6X', category: 'Cases & covers', opening: 10, reorderAt: 5, cost: 60, price: 149, sales: [[22, 2], [14, 3], [7, 2], [3, 1]] },
  { name: 'Wall charger', brand: 'Generic', model: '20 W USB-C', sku: 'CHR-20W', category: 'Chargers', opening: 9, reorderAt: 4, cost: 260, price: 399, sales: [[21, 2], [15, 3], [9, 2], [4, 2]] },
  { name: 'Wired earphones', brand: 'Zebronics', model: 'Zeb-Bro', sku: 'ZEB-BRO', category: 'Audio', opening: 14, reorderAt: 4, cost: 180, price: 299, sales: [[18, 1], [6, 1]] },
];

function daysBefore(today, days) {
  const date = new Date(today);
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

// Builds the starting data by replaying each sale through the real stock
// rules, so the quantities and the history always agree.
export function makeSampleData(today) {
  const products = [];
  const movements = [];

  samples.forEach((sample, index) => {
    const { opening, sales, ...details } = sample;
    let product = { id: `sample-${index + 1}`, ...details, qty: 0, photo: '' };

    const steps = [
      [28, opening, STOCK_IN, 'Opening stock'],
      ...sales.map(([days, sold]) => [days, sold, SALE, '']),
    ];
    for (const [days, quantity, type, note] of steps) {
      const result = applyMovement(product, type, quantity, note, daysBefore(today, days));
      product = result.product;
      movements.push(result.movement);
    }
    products.push(product);
  });

  return { products, movements, repairs: [] };
}
