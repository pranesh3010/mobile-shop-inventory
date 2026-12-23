import { test, equal } from './runner.js';
import { salesPerDay, reorderList, fitBudget, reorderReason } from '../reorder.js';

const today = new Date('2026-12-22T12:00:00Z');
const daysAgo = (days) => new Date(today - days * 24 * 60 * 60 * 1000).toISOString();
const cable = { id: 'c', name: 'Cable', model: '1 m', qty: 5, reorderAt: 3, cost: 100 };
const opening = { productId: 'c', type: 'Stock in', change: 50, date: daysAgo(28) };
const sale = (days, sold) => ({ productId: 'c', type: 'Sale', change: -sold, date: daysAgo(days) });

test('28 sold in 28 days is 1 per day', () => {
  const result = salesPerDay(cable, [opening, sale(20, 14), sale(3, 14)], today);
  equal(result.sold, 28);
  equal(result.perDay, 1);
});

test('old sales and other products are not counted', () => {
  const other = { ...sale(2, 9), productId: 'other' };
  equal(salesPerDay(cable, [sale(40, 9), other], today).sold, 0);
});

test('a new product is averaged over its own age', () => {
  const added = { ...opening, date: daysAgo(10) };
  equal(salesPerDay(cable, [added, sale(5, 10)], today).perDay, 1);
});

test('order covers two weeks of sales plus the reorder level', () => {
  // 1 per day: 14 for two weeks + 3 reorder level - 5 in stock = 12
  const [item] = reorderList([cable], [opening, sale(20, 14), sale(3, 14)], today);
  equal(item.order, 12);
  equal(item.orderCost, 1200);
  equal(item.daysLeft, 5);
});

test('a product with plenty of stock is not listed', () => {
  equal(reorderList([{ ...cable, qty: 40 }], [opening, sale(3, 14)], today).length, 0);
});

test('the product that runs out first comes first', () => {
  const guard = { ...cable, id: 'g', qty: 0 };
  const guardSale = { ...sale(3, 14), productId: 'g' };
  const list = reorderList([cable, guard], [opening, sale(3, 28), guardSale], today);
  equal(list[0].id, 'g');
});

test('low stock with no sales says to check first', () => {
  const [item] = reorderList([{ ...cable, qty: 1 }], [opening], today);
  equal(reorderReason(item), '1 left. None sold in four weeks, so check before ordering.');
});

test('a budget skips what is too costly but keeps what still fits', () => {
  const items = [{ orderCost: 2340 }, { orderCost: 280 }, { orderCost: 420 }, { orderCost: 400 }];
  const marks = fitBudget(items, 1000).map((item) => item.inBudget);
  equal(marks.join(), 'false,true,true,false');
});
