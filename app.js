// Connects the page to the rules: shows the data, and saves what the user does.

import { STOCK_IN, CORRECTION, stockStatus, checkMovement, applyMovement, checkProduct } from './stock.js';
import { REPAIR_STATUSES, cleanPhone, checkRepair } from './repairs.js';
import { reorderList, fitBudget, reorderReason } from './reorder.js';
import { KEY, saveData, loadData, keepDamagedCopy, makeBackup, readBackup } from './storage.js';
import { makeSampleData } from './sample-data.js';
import { productsToCsv } from './csv.js';
import { shrinkPhoto } from './photo.js';
import { askAi } from './ai.js';
import { AI_URL } from './config.js';
import { byId, make, rupees, showDate, todayText, showMessage, download } from './ui.js';

const HISTORY_LIMIT = 100;

// ---------- Data ----------

let data = startingData();

function startingData() {
  const saved = loadData(localStorage);
  if (saved.data) return saved.data;
  if (saved.problem) {
    const kept = keepDamagedCopy(localStorage);
    showMessage(
      `Your saved data could not be read. ${kept ? 'A copy was kept. ' : ''}Restore your last backup from the Home page.`,
      true
    );
    return { products: [], movements: [], repairs: [] };
  }
  return { ...makeSampleData(new Date()), isSample: true };
}

// Every change goes through here. The new data is saved first and shown only
// if saving worked, so the screen and the saved data always agree.
function update(changes) {
  const newData = { ...data, ...changes };
  if (!saveData(localStorage, newData)) {
    showMessage('Not saved: this browser has no space left. Remove some photos and try again.', true);
    return false;
  }
  data = newData;
  showEverything();
  return true;
}

// ---------- Showing the data ----------

function showEverything() {
  showHome();
  showCategories();
  showStock();
  showReorder();
  showRepairs();
  showHistory();
}

// Fills a list, or shows a sentence when there is nothing in it.
function fillList(id, rows, emptyText) {
  byId(id).replaceChildren(...(rows.length ? rows : [make('li', { className: 'empty' }, emptyText)]));
}

function info(title, ...lines) {
  return make('div', { className: 'info' }, make('strong', {}, title), ...lines.map((line) => make('span', {}, line)));
}

function matches(search, ...texts) {
  return texts.join(' ').toLowerCase().includes(search.trim().toLowerCase());
}

function statusBadge(product) {
  const status = stockStatus(product);
  if (status === 'ok') return '';
  return make('span', { className: `badge ${status}` }, status === 'out' ? 'Out of stock' : 'Low');
}

function count(number, unit) {
  return make('div', { className: 'count' }, String(number), make('small', {}, unit));
}

function showHome() {
  const units = data.products.reduce((total, product) => total + product.qty, 0);
  const value = data.products.reduce((total, product) => total + product.qty * product.cost, 0);
  byId('summary').textContent = `${data.products.length} products, ${units} items in stock, worth ${rupees(value)} at cost.`;
  byId('sample-note').hidden = !data.isSample;

  const low = data.products
    .filter((product) => stockStatus(product) !== 'ok')
    .sort((a, b) => a.qty - b.qty);
  fillList('low-list', low.map((product) => make('li', {},
    info(product.name, product.model),
    statusBadge(product),
    count(product.qty, 'left')
  )), 'Everything is above its reorder level.');

  const ready = data.repairs.filter((repair) => repair.status === 'Ready');
  fillList('ready-list', ready.map((repair) => make('li', {},
    info(repair.customer, repair.phoneModel),
    make('a', { href: `tel:${repair.customerPhone}` }, `Call ${repair.customerPhone}`)
  )), 'No repairs are waiting to be collected.');
}

function showCategories() {
  const names = [...new Set(data.products.map((product) => product.category))].sort();
  const select = byId('stock-category');
  const chosen = select.value;
  select.replaceChildren(new Option('All categories', ''), ...names.map((name) => new Option(name)));
  select.value = names.includes(chosen) ? chosen : '';
  byId('category-names').replaceChildren(...names.map((name) => new Option(name)));
}

function showStock() {
  const search = byId('stock-search').value;
  const category = byId('stock-category').value;
  const status = byId('stock-status').value;

  const found = data.products.filter((product) =>
    matches(search, product.name, product.brand, product.model, product.sku) &&
    (!category || product.category === category) &&
    (!status || stockStatus(product) === status)
  );
  fillList('stock-list', found.map((product) => make('li', {},
    product.photo ? make('img', { src: product.photo, alt: '' }) : '',
    info(
      product.name,
      [product.brand, product.model].filter(Boolean).join(', '),
      `Sells at ${rupees(product.price)}, costs ${rupees(product.cost)}`
    ),
    statusBadge(product),
    count(product.qty, 'in stock'),
    make('div', { className: 'actions' },
      make('button', { onclick: () => openMove('Sale', product.id) }, 'Change stock'),
      make('button', { onclick: () => openProduct(product) }, 'Edit'))
  )), data.products.length ? 'No products match.' : 'No products yet. Add your first one.');
}

// The reorder list, marked against the budget if one was typed.
function currentReorderList() {
  const list = reorderList(data.products, data.movements, new Date());
  const budget = readNumber(byId('budget'));
  return budget >= 0 ? fitBudget(list, budget) : list;
}

function showReorder() {
  const list = currentReorderList();
  fillList('reorder-list', list.map((item) => make('li', {},
    info(`${item.name}, ${item.model}`, reorderReason(item)),
    item.inBudget === false ? make('span', { className: 'badge low' }, 'Over budget') : '',
    make('div', { className: 'count' }, `Order ${item.order}`, make('small', {}, rupees(item.orderCost)))
  )), 'Nothing needs ordering this week.');

  const buying = list.filter((item) => item.inBudget !== false);
  const total = buying.reduce((sum, item) => sum + item.orderCost, 0);
  byId('reorder-total').textContent = list.length
    ? `Order ${buying.length} of ${list.length} products for about ${rupees(total)}.` : '';
  byId('ask-button').disabled = list.length === 0 || !AI_URL;
  // An old answer may no longer fit the new list.
  byId('answer').hidden = true;
}

function showRepairs() {
  const search = byId('repair-search').value;
  const status = byId('repair-status').value;

  const found = data.repairs
    .filter((repair) =>
      matches(search, repair.customer, repair.customerPhone, repair.phoneModel, repair.imei, repair.issue) &&
      (!status || repair.status === status))
    .sort((a, b) => b.receivedOn.localeCompare(a.receivedOn));

  fillList('repair-list', found.map((repair) => {
    const select = make('select', { ariaLabel: `Status for ${repair.customer}` },
      ...REPAIR_STATUSES.map((name) => new Option(name)));
    select.value = repair.status;
    select.onchange = () => {
      if (!replaceRepair({ ...repair, status: select.value })) select.value = repair.status;
    };
    return make('li', {},
      info(
        repair.customer,
        `${repair.phoneModel}: ${repair.issue}`,
        `Received ${showDate(repair.receivedOn)}${repair.imei ? `, IMEI ${repair.imei}` : ''}`,
        make('a', { href: `tel:${repair.customerPhone}` }, repair.customerPhone)
      ),
      make('div', { className: 'actions' }, select, make('button', { onclick: () => openRepair(repair) }, 'Edit'))
    );
  }), data.repairs.length ? 'No repairs match.' : 'No repairs yet.');
}

function showHistory() {
  const search = byId('history-search').value;
  const type = byId('history-type').value;

  const found = data.movements
    .filter((move) => matches(search, move.productName, move.note) && (!type || move.type === type))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  fillList('history-list', found.slice(0, HISTORY_LIMIT).map((move) => make('li', {},
    info(move.productName, `${move.type} on ${showDate(move.date)}${move.note ? `. ${move.note}` : ''}`),
    count(move.change > 0 ? `+${move.change}` : move.change, `${move.balance} after`)
  )), 'No stock changes found.');
  byId('history-more').textContent = found.length > HISTORY_LIMIT
    ? `Showing the latest ${HISTORY_LIMIT} of ${found.length}. Search to find older ones.` : '';
}

// ---------- Menu ----------

function openPage(name) {
  for (const page of document.querySelectorAll('.page')) page.hidden = page.id !== name;
  for (const button of byId('menu').children) {
    if (button.dataset.page === name) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
}

// ---------- Forms ----------

function showError(form, text) {
  form.querySelector('.error').textContent = text;
}

// An empty number box should be an error, not a zero.
function readNumber(input) {
  return input.value.trim() === '' ? NaN : Number(input.value);
}

// Stock changes

const moveForm = byId('move-form');

function openMove(type, productId) {
  if (data.products.length === 0) {
    showMessage('Add a product first.', true);
    return;
  }
  moveForm.reset();
  showError(moveForm, '');
  moveForm.productId.replaceChildren(
    ...data.products.map((product) => new Option(`${product.name}, ${product.model}`, product.id)));
  if (productId) moveForm.productId.value = productId;
  moveForm.type.value = type;
  showMovePreview();
  byId('move-dialog').showModal();
  moveForm.quantity.focus();
}

function readMove() {
  const product = data.products.find((item) => item.id === moveForm.productId.value);
  return { product, type: moveForm.type.value, quantity: readNumber(moveForm.quantity) };
}

function showMovePreview() {
  const { product, type, quantity } = readMove();
  byId('quantity-label').textContent = type === CORRECTION ? 'How many did you count?' : 'How many?';
  const valid = checkMovement(product, type, quantity) === '';
  const after = valid ? ` After this: ${applyMovement(product, type, quantity, '', '').product.qty}.` : '';
  byId('move-preview').textContent = `In stock now: ${product.qty}.${after}`;
}

function saveMove(event) {
  event.preventDefault();
  const { product, type, quantity } = readMove();
  const problem = checkMovement(product, type, quantity);
  if (problem) return showError(moveForm, problem);

  const result = applyMovement(product, type, quantity, moveForm.note.value.trim(), new Date().toISOString());
  const saved = update({
    products: data.products.map((item) => (item.id === product.id ? result.product : item)),
    movements: [...data.movements, result.movement],
  });
  if (saved) {
    byId('move-dialog').close();
    showMessage(`Saved. ${product.name}: ${result.product.qty} in stock.`);
  }
}

// Products

const productForm = byId('product-form');
let editingProduct = null; // null while adding a new product
let photo = '';

function openProduct(product) {
  editingProduct = product;
  productForm.reset();
  showError(productForm, '');
  byId('product-title').textContent = product ? 'Edit product' : 'Add product';
  byId('opening-field').hidden = Boolean(product); // later changes go through "Change stock"
  byId('delete-product').hidden = !product;

  const values = product || { qty: 0, reorderAt: 3, cost: 0, price: 0 };
  for (const name of ['name', 'model', 'brand', 'sku', 'category', 'qty', 'reorderAt', 'cost', 'price']) {
    productForm.elements[name].value = values[name] ?? '';
  }
  showPhoto(product ? product.photo : '');
  byId('product-dialog').showModal();
}

function showPhoto(newPhoto) {
  photo = newPhoto;
  const preview = byId('photo-preview');
  preview.hidden = !photo;
  if (photo) preview.querySelector('img').src = photo;
}

async function choosePhoto() {
  const file = productForm.photoFile.files[0];
  if (!file) return;
  try {
    showPhoto(await shrinkPhoto(file));
    showError(productForm, '');
  } catch (error) {
    productForm.photoFile.value = '';
    showError(productForm, 'That photo could not be opened. Try a JPG or PNG.');
  }
}

function saveProduct(event) {
  event.preventDefault();
  const text = (name) => productForm.elements[name].value.trim();
  const product = {
    id: editingProduct ? editingProduct.id : crypto.randomUUID(),
    name: text('name'),
    brand: text('brand'),
    model: text('model'),
    sku: text('sku'),
    category: text('category'),
    qty: editingProduct ? editingProduct.qty : 0,
    reorderAt: readNumber(productForm.reorderAt),
    cost: readNumber(productForm.cost),
    price: readNumber(productForm.price),
    photo,
  };
  const problem = checkProduct(product, data.products);
  if (problem) return showError(productForm, problem);

  let changes;
  if (editingProduct) {
    changes = { products: data.products.map((item) => (item.id === product.id ? product : item)) };
  } else {
    const opening = readNumber(productForm.qty);
    if (opening === 0) {
      changes = { products: [...data.products, product] };
    } else {
      const openingProblem = checkMovement(product, STOCK_IN, opening);
      if (openingProblem) return showError(productForm, openingProblem);
      const result = applyMovement(product, STOCK_IN, opening, 'Opening stock', new Date().toISOString());
      changes = {
        products: [...data.products, result.product],
        movements: [...data.movements, result.movement],
      };
    }
  }
  if (update(changes)) {
    byId('product-dialog').close();
    showMessage(`${product.name} saved.`);
  }
}

function deleteProduct() {
  const { id, name, model } = editingProduct;
  if (!confirm(`Delete ${name}, ${model}? Its history will be kept.`)) return;
  if (update({ products: data.products.filter((item) => item.id !== id) })) {
    byId('product-dialog').close();
    showMessage(`${name} deleted.`);
  }
}

// Repairs

const repairForm = byId('repair-form');
let editingRepair = null; // null while adding a new repair

function openRepair(repair) {
  editingRepair = repair;
  repairForm.reset();
  showError(repairForm, '');
  byId('repair-title').textContent = repair ? 'Edit repair' : 'Add repair';
  byId('delete-repair').hidden = !repair;

  const values = repair || { receivedOn: todayText() };
  for (const name of ['customer', 'customerPhone', 'phoneModel', 'issue', 'imei', 'receivedOn']) {
    repairForm.elements[name].value = values[name] ?? '';
  }
  byId('repair-dialog').showModal();
}

function replaceRepair(repair) {
  return update({ repairs: data.repairs.map((item) => (item.id === repair.id ? repair : item)) });
}

function saveRepair(event) {
  event.preventDefault();
  const text = (name) => repairForm.elements[name].value.trim();
  const repair = {
    id: editingRepair ? editingRepair.id : crypto.randomUUID(),
    customer: text('customer'),
    customerPhone: cleanPhone(text('customerPhone')),
    phoneModel: text('phoneModel'),
    issue: text('issue'),
    imei: text('imei'),
    receivedOn: text('receivedOn'),
    status: editingRepair ? editingRepair.status : 'Received',
  };
  const problem = checkRepair(repair);
  if (problem) return showError(repairForm, problem);

  const saved = editingRepair ? replaceRepair(repair) : update({ repairs: [...data.repairs, repair] });
  if (saved) {
    byId('repair-dialog').close();
    showMessage(`Repair for ${repair.customer} saved.`);
  }
}

function deleteRepair() {
  if (!confirm(`Delete the repair for ${editingRepair.customer}?`)) return;
  if (update({ repairs: data.repairs.filter((item) => item.id !== editingRepair.id) })) {
    byId('repair-dialog').close();
    showMessage('Repair deleted.');
  }
}

// ---------- AI ----------

async function ask(event) {
  event.preventDefault();
  const list = currentReorderList();
  const button = byId('ask-button');
  button.disabled = true;
  button.textContent = 'Asking...';

  const { answer, problem } = await askAi(AI_URL, byId('question').value, list);

  button.disabled = false;
  button.textContent = 'Ask';
  const note = answer ? make('small', {}, 'Written by AI. Check it against the list above before ordering.') : '';
  byId('answer').replaceChildren(answer || problem, note);
  byId('answer').hidden = false;
}

// ---------- Backup ----------

async function restoreBackup() {
  const input = byId('restore-file');
  const file = input.files[0];
  input.value = ''; // so the same file can be chosen again
  if (!file) return;

  const backup = readBackup(await file.text());
  if (backup.problem) return showMessage(backup.problem, true);
  const { products, repairs } = backup.data;
  const question = `Replace everything in the app with this backup? It has ${products.length} products and ${repairs.length} repairs.`;
  if (!confirm(question)) return;
  if (update({ isSample: false, ...backup.data })) showMessage('Backup restored.');
}

function startEmpty() {
  if (!confirm('Clear everything in the app and start empty?')) return;
  if (update({ products: [], movements: [], repairs: [], isSample: false })) openPage('stock');
}

// ---------- Connecting the buttons ----------

for (const button of byId('menu').children) button.onclick = () => openPage(button.dataset.page);
for (const button of document.querySelectorAll('[data-move]')) button.onclick = () => openMove(button.dataset.move);
for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => button.closest('dialog').close();

byId('stock-search').oninput = showStock;
byId('stock-category').onchange = showStock;
byId('stock-status').onchange = showStock;
byId('budget').oninput = showReorder;
byId('repair-search').oninput = showRepairs;
byId('repair-status').onchange = showRepairs;
byId('history-search').oninput = showHistory;
byId('history-type').onchange = showHistory;

moveForm.oninput = showMovePreview;
moveForm.onsubmit = saveMove;
byId('add-product').onclick = () => openProduct(null);
productForm.photoFile.onchange = choosePhoto;
byId('remove-photo').onclick = () => { productForm.photoFile.value = ''; showPhoto(''); };
productForm.onsubmit = saveProduct;
byId('delete-product').onclick = deleteProduct;
byId('add-repair').onclick = () => openRepair(null);
repairForm.onsubmit = saveRepair;
byId('delete-repair').onclick = deleteRepair;
byId('ask-form').onsubmit = ask;

byId('backup').onclick = () => download(`shop-backup-${todayText()}.json`, makeBackup(data), 'application/json');
byId('restore').onclick = () => byId('restore-file').click();
byId('restore-file').onchange = restoreBackup;
byId('export-csv').onclick = () => download(`shop-stock-${todayText()}.csv`, '\ufeff' + productsToCsv(data.products), 'text/csv');
byId('start-empty').onclick = startEmpty;

// If the app is open in two tabs, a change in one shows up in the other.
window.addEventListener('storage', (event) => {
  const saved = event.key === KEY ? loadData(localStorage).data : null;
  if (saved) {
    data = saved;
    showEverything();
  }
});

byId('repair-status').replaceChildren(new Option('All statuses', ''), ...REPAIR_STATUSES.map((name) => new Option(name)));
if (!AI_URL) byId('ai-hint').textContent = 'The AI helper is not connected yet. The list above works without it.';
openPage('home');
showEverything();
