// Works out what to reorder. This is plain arithmetic, not AI, so the numbers
// can always be checked by hand.

import { SALE } from './stock.js';

const DAY = 24 * 60 * 60 * 1000;
const HISTORY_DAYS = 28; // look at the last four weeks of sales
const COVER_DAYS = 14; // order enough for the next two weeks

// How many of this product were sold per day, on average?
export function salesPerDay(product, movements, today) {
  const history = movements.filter((move) => move.productId === product.id);
  const daysAgo = (move) => (today - new Date(move.date)) / DAY;

  const sold = history
    .filter((move) => move.type === SALE && daysAgo(move) <= HISTORY_DAYS)
    .reduce((total, move) => total - move.change, 0);

  // A product added 10 days ago is averaged over 10 days, not 28.
  // At least 7 days are used, so one busy day does not look like a trend.
  const oldest = Math.max(0, ...history.map(daysAgo));
  const days = Math.min(HISTORY_DAYS, Math.max(7, oldest));
  return { sold, perDay: sold / days };
}

// Returns one entry for each product that needs ordering, most urgent first.
// A product needs ordering when it is at its reorder level, or when it would
// sell out within a week.
export function reorderList(products, movements, today) {
  return products
    .map((product) => {
      const { sold, perDay } = salesPerDay(product, movements, today);
      const daysLeft = perDay > 0 ? product.qty / perDay : Infinity;
      const target = Math.ceil(perDay * COVER_DAYS) + product.reorderAt;
      const order = Math.max(0, target - product.qty);
      return {
        id: product.id,
        name: product.name,
        model: product.model,
        qty: product.qty,
        reorderAt: product.reorderAt,
        sold,
        daysLeft: daysLeft === Infinity ? null : Math.floor(daysLeft),
        order,
        orderCost: order * product.cost,
      };
    })
    .filter((item) => item.order > 0)
    .filter((item) => item.qty <= item.reorderAt || (item.daysLeft !== null && item.daysLeft < 7))
    .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999));
}

// Marks which entries fit the money available, most urgent first. An entry that
// costs too much is skipped, so cheaper ones after it can still be bought.
export function fitBudget(items, budget) {
  let left = budget;
  return items.map((item) => {
    const inBudget = item.orderCost <= left;
    if (inBudget) left = left - item.orderCost;
    return { ...item, inBudget };
  });
}

// Explains one entry in words, without AI.
export function reorderReason(item) {
  const stock = item.qty === 0 ? 'Out of stock.' : `${item.qty} left.`;
  if (item.sold === 0) return `${stock} None sold in four weeks, so check before ordering.`;
  const pace = `${item.sold} sold in four weeks.`;
  if (item.qty === 0) return `${stock} ${pace}`;
  const days = item.daysLeft === 1 ? '1 day' : `${item.daysLeft} days`;
  return `${stock} ${pace} Lasts about ${days} at this pace.`;
}
