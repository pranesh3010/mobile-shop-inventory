// Saving, loading and backup.
// The app's data is one object: { products, movements, repairs }.
// "storage" is the browser's localStorage. It is passed in as a value so the
// tests can use a pretend one and never touch the shop's real data.

export const KEY = 'jayam_inventory_v2';

// Returns true if the data was saved, or false if the browser refused,
// for example because its storage is full.
export function saveData(storage, data) {
  try {
    storage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    return false;
  }
}

// Returns the saved data and a problem message ('' if all is well).
// data is null when nothing has been saved yet or it cannot be read.
export function loadData(storage) {
  const text = storage.getItem(KEY);
  if (text === null) return { data: null, problem: '' };
  return readBackup(text);
}

// Saved data that cannot be read is copied here before the app starts fresh,
// so it is never silently lost.
export function keepDamagedCopy(storage) {
  try {
    storage.setItem(`${KEY}_damaged`, storage.getItem(KEY));
    return true;
  } catch (error) {
    return false;
  }
}

// Turns the data into text for a backup file.
export function makeBackup(data) {
  return JSON.stringify(data, null, 2);
}

// Reads the text of a backup file and checks it before the app uses it,
// so a wrong or damaged file cannot replace good data.
export function readBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { data: null, problem: 'This file is damaged or is not a backup.' };
  }

  const hasLists =
    data !== null &&
    Array.isArray(data.products) &&
    Array.isArray(data.movements) &&
    Array.isArray(data.repairs);
  if (!hasLists) {
    return { data: null, problem: 'This file is not a backup from this app.' };
  }
  if (!data.products.every(isGoodProduct)) {
    return { data: null, problem: 'A product in this file has missing or wrong details.' };
  }
  if (!data.movements.every(isGoodMovement) || !data.repairs.every(isGoodRepair)) {
    return { data: null, problem: 'The history or repairs in this file are damaged.' };
  }
  return { data, problem: '' };
}

function hasText(item, keys) {
  return item !== null && typeof item === 'object' && keys.every((key) => typeof item[key] === 'string');
}

function isGoodDate(text) {
  return !Number.isNaN(new Date(text).getTime());
}

function isGoodProduct(product) {
  return (
    hasText(product, ['id', 'name', 'brand', 'model', 'sku', 'category', 'photo']) &&
    (product.photo === '' || product.photo.startsWith('data:image/')) &&
    Number.isInteger(product.qty) && product.qty >= 0 &&
    Number.isInteger(product.reorderAt) && product.reorderAt >= 0 &&
    Number.isFinite(product.cost) && Number.isFinite(product.price)
  );
}

function isGoodMovement(movement) {
  return (
    hasText(movement, ['productId', 'productName', 'type', 'note', 'date']) &&
    isGoodDate(movement.date) &&
    Number.isInteger(movement.change) &&
    Number.isInteger(movement.balance)
  );
}

function isGoodRepair(repair) {
  return (
    hasText(repair, ['id', 'customer', 'customerPhone', 'phoneModel', 'imei', 'issue', 'receivedOn', 'status']) &&
    isGoodDate(repair.receivedOn)
  );
}
