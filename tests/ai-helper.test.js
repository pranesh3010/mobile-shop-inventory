// Tests the server code with a pretend AI model, so no real AI is called.
import { test, equal } from './runner.js';
import helper from '../worker/ai-helper.js';

const SITE = 'http://localhost:8123';
const good = { question: 'What first?', items: [{ name: 'Cable', order: 5 }] };
const workingAi = { AI: { run: async (model, input) => ({ response: ` Got: ${input.messages[1].content} ` }) } };
const brokenAi = { AI: { run: async () => { throw new Error('Daily limit reached'); } } };

function send(body, { site = SITE, method = 'POST', env = workingAi } = {}) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return helper.fetch({ method, headers: new Headers({ Origin: site }), text: async () => text }, env);
}

const answered = await send(good);
const answer = (await answered.json()).answer;
test('the helper gives the AI the list and the question', () => {
  equal(answered.status, 200);
  equal(answer.includes('"name":"Cable"') && answer.includes('What first?'), true);
});

const otherSite = await send(good, { site: 'https://example.com' });
test('other websites are refused', () => equal(otherSite.status, 403));

const badInputs = await Promise.all([
  send('not json'), send('null'), send({ question: '', items: good.items }),
  send({ question: 'Hi', items: [] }), send({ ...good, question: 'a'.repeat(301) }),
]);
test('wrong questions and lists are refused', () => {
  for (const response of badInputs) equal(response.status, 400);
});

const tooLong = await send('a'.repeat(20001));
test('a very long request is refused', () => equal(tooLong.status, 413));

const failed = await send(good, { env: brokenAi });
test('an AI failure gives a clear message', () => equal(failed.status, 503));

const check = await send('', { method: 'OPTIONS' });
test('the browser permission check is answered', () => {
  equal(check.status, 204);
  equal(check.headers.get('Access-Control-Allow-Origin'), SITE);
});
