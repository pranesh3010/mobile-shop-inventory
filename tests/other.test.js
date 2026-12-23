import { test, equal, notEqual } from './runner.js';
import { cleanPhone, checkRepair } from '../repairs.js';
import { productsToCsv } from '../csv.js';
import { whatTheAiSees } from '../ai.js';

const repair = { customer: 'Test Customer', customerPhone: '9000000000', phoneModel: 'Vivo Y16', issue: 'Display', receivedOn: '2026-12-22' };

test('phone numbers are cleaned to 10 digits', () => {
  equal(cleanPhone('+91 90000 00000'), '9000000000');
  equal(cleanPhone('090000-00000'), '9000000000');
});

test('a repair needs a phone number and a date', () => {
  equal(checkRepair(repair), '');
  notEqual(checkRepair({ ...repair, customerPhone: '12345' }), '');
  notEqual(checkRepair({ ...repair, receivedOn: '' }), '');
});

test('CSV handles quotes and formulas safely', () => {
  const product = { name: '6" case', brand: '=1+1', model: 'A, B', sku: '', category: 'Cases', qty: 1, reorderAt: 1, cost: 1, price: 2 };
  const row = productsToCsv([product]).split('\r\n')[1];
  equal(row, `"6"" case","'=1+1","A, B","","Cases","1","1","1","2"`);
});

test('only stock details are sent to the AI', () => {
  const item = { name: 'Cable', order: 2, photo: 'data:image/x', note: 'Test Customer 9000000000' };
  const text = JSON.stringify(whatTheAiSees([item]));
  equal(text.includes('Test Customer'), false);
  equal(text.includes('data:image'), false);
});
