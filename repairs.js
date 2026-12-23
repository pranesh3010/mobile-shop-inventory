// Rules for phones left at the shop for repair.

export const REPAIR_STATUSES = ['Received', 'In progress', 'Ready', 'Collected'];

// Keeps only the digits, and removes +91 or a leading 0 if there is one.
export function cleanPhone(text) {
  const digits = text.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

// Returns a message if the repair cannot be saved, or '' if it is fine.
export function checkRepair(repair) {
  if (!repair.customer.trim()) return 'Enter the customer name.';
  if (!/^\d{10}$/.test(repair.customerPhone)) return 'Enter a 10-digit phone number.';
  if (!repair.phoneModel.trim()) return 'Enter the phone model.';
  if (!repair.issue.trim()) return 'Enter the problem with the phone.';
  if (!repair.receivedOn) return 'Choose the date the phone was received.';
  return '';
}
