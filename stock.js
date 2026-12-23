// The stock rules for the shop.
// These functions only take values in and give values back. They never touch
// the page or the saved data, which makes them easy to test.

export const STOCK_IN = 'Stock in';
export const SALE = 'Sale';
export const CORRECTION = 'Correction';

// Is this product fine, running low, or finished?
export function stockStatus(product) {
  if (product.qty === 0) return 'out';
  if (product.qty <= product.reorderAt) return 'low';
  return 'ok';
}

// How much does the stock go up or down?
// For a correction, the user types the number they counted on the shelf,
// so the change is the difference from what the app thought was there.
export function stockChange(currentQty, type, quantity) {
  if (type === STOCK_IN) return quantity;
  if (type === SALE) return -quantity;
  if (type === CORRECTION) return quantity - currentQty;
  throw new Error(`Unknown movement type: ${type}`);
}

// Returns true if this change would make the stock less than zero.
// Zero itself is allowed.
export function wouldGoBelowZero(currentQty, change) {
  return currentQty + change < 0;
}

// Returns a message if the movement is not allowed, or '' if it is fine.
export function checkMovement(product, type, quantity) {
  if (!Number.isInteger(quantity) || quantity < 0) {
    return 'Enter a whole number, such as 1, 2 or 3.';
  }
  if (quantity === 0 && type !== CORRECTION) {
    return 'Quantity must be at least 1.';
  }

  const change = stockChange(product.qty, type, quantity);
  if (change === 0) {
    return 'The count already matches, so there is nothing to correct.';
  }
  if (wouldGoBelowZero(product.qty, change)) {
    return `Only ${product.qty} in stock.`;
  }
  return '';
}

// Makes the updated product and the history entry for one movement.
// The original product is left unchanged, so if saving fails later,
// the app can keep showing the old, correct number.
export function applyMovement(product, type, quantity, note, date) {
  const problem = checkMovement(product, type, quantity);
  if (problem) throw new Error(problem);

  const change = stockChange(product.qty, type, quantity);
  const newQty = product.qty + change;

  return {
    product: { ...product, qty: newQty },
    movement: {
      productId: product.id,
      // The name is kept here so the history still reads well if the
      // product is deleted later.
      productName: `${product.name}, ${product.model}`,
      type,
      change,
      balance: newQty,
      note,
      date,
    },
  };
}

// Returns a message if the product cannot be saved, or '' if it is fine.
// When editing, the product is allowed to keep its own SKU.
export function checkProduct(product, allProducts) {
  if (!product.name.trim()) return 'Enter a product name.';
  if (!product.model.trim()) return 'Enter a model or variant.';
  if (!product.category.trim()) return 'Enter a category.';
  if (!Number.isInteger(product.reorderAt) || product.reorderAt < 0) {
    return 'The reorder level must be a whole number, 0 or more.';
  }
  if (!(product.cost >= 0) || !(product.price >= 0)) {
    return 'Cost and price must be 0 or more.';
  }

  const sku = product.sku.trim().toLowerCase();
  const sameSku = allProducts.find(
    (other) => other.id !== product.id && other.sku.trim().toLowerCase() === sku
  );
  if (sku && sameSku) {
    return `SKU already used by ${sameSku.name} (${sameSku.model}).`;
  }
  return '';
}
