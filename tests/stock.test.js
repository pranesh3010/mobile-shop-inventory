import { test, equal, notEqual } from './runner.js';
import {
  STOCK_IN, SALE, CORRECTION,
  stockStatus, wouldGoBelowZero, checkMovement, applyMovement, checkProduct,
} from '../stock.js';

const screenGuard = {
  id: 'p1', name: 'Screen guard', model: 'Vivo Y16', sku: 'SG-VY16',
  category: 'Screen guards', qty: 4, reorderAt: 6,
  cost: 28, price: 99,
};

test('status is out, low or ok', () => {
  equal(stockStatus({ qty: 0, reorderAt: 5 }), 'out');
  equal(stockStatus({ qty: 5, reorderAt: 5 }), 'low');
  equal(stockStatus({ qty: 6, reorderAt: 5 }), 'ok');
});

test('stock in adds and a sale subtracts', () => {
  equal(applyMovement(screenGuard, STOCK_IN, 10, '', 'today').product.qty, 14);
  equal(applyMovement(screenGuard, SALE, 3, '', 'today').product.qty, 1);
});

test('a correction sets stock to the number counted', () => {
  const result = applyMovement(screenGuard, CORRECTION, 7, 'Recounted', 'today');
  equal(result.product.qty, 7);
  equal(result.movement.change, 3);
  equal(result.movement.balance, 7);
});

test('a movement does not change the original product', () => {
  applyMovement(screenGuard, SALE, 1, '', 'today');
  equal(screenGuard.qty, 4);
});

test('half, negative and zero quantities are refused', () => {
  notEqual(checkMovement(screenGuard, CORRECTION, 0.5), '');
  notEqual(checkMovement(screenGuard, SALE, -1), '');
  notEqual(checkMovement(screenGuard, SALE, 0), '');
});

test('stock cannot go below zero', () => {
  equal(wouldGoBelowZero(4, -5), true);
  equal(wouldGoBelowZero(4, -4), false);
  equal(wouldGoBelowZero(4, 2), false);
  equal(checkMovement(screenGuard, SALE, 5), 'Only 4 in stock.');
});

test('blank names and repeated SKUs are refused', () => {
  notEqual(checkProduct({ ...screenGuard, name: '   ' }, []), '');
  notEqual(checkProduct({ ...screenGuard, id: 'p2', sku: 'sg-vy16' }, [screenGuard]), '');
});

test('a product can be edited without its own SKU blocking it', () => {
  equal(checkProduct(screenGuard, [screenGuard]), '');
});
