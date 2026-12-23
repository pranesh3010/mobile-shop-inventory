import { test, equal, notEqual } from './runner.js';
import { KEY, saveData, loadData, makeBackup, readBackup } from '../storage.js';
import { makeSampleData } from '../sample-data.js';

// A pretend localStorage, so the tests never touch real saved data.
function pretendStorage() {
  const saved = {};
  return {
    getItem: (key) => (key in saved ? saved[key] : null),
    setItem: (key, text) => { saved[key] = text; },
  };
}

const fullStorage = {
  getItem: () => null,
  setItem: () => { throw new Error('Storage is full'); },
};

const sample = makeSampleData(new Date());

test('saved data comes back the same', () => {
  const storage = pretendStorage();
  equal(saveData(storage, sample), true);
  equal(JSON.stringify(loadData(storage).data), JSON.stringify(sample));
});

test('a full storage is reported, not hidden', () => {
  equal(saveData(fullStorage, sample), false);
});

test('nothing saved yet is not an error', () => {
  const result = loadData(pretendStorage());
  equal(result.data, null);
  equal(result.problem, '');
});

test('damaged saved data gives a message', () => {
  const storage = pretendStorage();
  storage.setItem(KEY, '{"products": [');
  notEqual(loadData(storage).problem, '');
});

test('a backup can be restored', () => {
  const result = readBackup(makeBackup(sample));
  equal(result.problem, '');
  equal(result.data.products.length, sample.products.length);
});

test('wrong files are refused', () => {
  notEqual(readBackup('hello').problem, '');
  notEqual(readBackup('null').problem, '');
  notEqual(readBackup('{"songs": []}').problem, '');
});

test('a backup with half an item or a missing name is refused', () => {
  const half = { ...sample, products: [{ ...sample.products[0], qty: 10.5 }] };
  const noName = { ...sample, products: [{ ...sample.products[0], name: undefined }] };
  notEqual(readBackup(makeBackup(half)).problem, '');
  notEqual(readBackup(makeBackup(noName)).problem, '');
});

test('sample stock matches its own history', () => {
  for (const product of sample.products) {
    const history = sample.movements.filter((move) => move.productId === product.id);
    const total = history.reduce((sum, move) => sum + move.change, 0);
    equal(product.qty, total);
  }
});
