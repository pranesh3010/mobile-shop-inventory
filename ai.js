// Asks the AI helper a question about the reorder list.
// Only product names, stock numbers and costs are sent. Customer details,
// notes and photos never leave this device.

const FIELDS = ['name', 'model', 'qty', 'reorderAt', 'sold', 'daysLeft', 'order', 'orderCost', 'inBudget'];

export function whatTheAiSees(items) {
  return items.slice(0, 40).map((item) =>
    Object.fromEntries(FIELDS.map((field) => [field, item[field]]))
  );
}

// Returns { answer, problem }. One of the two is always ''.
export async function askAi(url, question, items) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, items: whatTheAiSees(items) }),
      signal: AbortSignal.timeout(30000),
    });
    const result = await response.json();
    if (!response.ok) return { answer: '', problem: result.problem || 'The AI could not answer.' };
    return { answer: result.answer, problem: '' };
  } catch (error) {
    return { answer: '', problem: 'Could not reach the AI. The list above still works.' };
  }
}
