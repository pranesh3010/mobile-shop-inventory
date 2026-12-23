// A tiny test runner, so the tests need nothing installed.
// test() runs one check and adds a green or red line to the page.

const list = document.getElementById('results');
const summary = document.getElementById('summary');
let passed = 0;
let failed = 0;

export function equal(actual, expected) {
  if (actual !== expected) {
    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

export function notEqual(actual, unwanted) {
  if (actual === unwanted) {
    throw new Error(`Did not expect ${JSON.stringify(unwanted)}`);
  }
}

export function test(name, check) {
  const line = document.createElement('li');
  try {
    check();
    passed = passed + 1;
    line.className = 'pass';
    line.textContent = `PASS  ${name}`;
  } catch (error) {
    failed = failed + 1;
    line.className = 'fail';
    line.textContent = `FAIL  ${name}: ${error.message}`;
  }
  list.append(line);
  summary.textContent = `${passed} passed, ${failed} failed`;
}
