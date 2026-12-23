// Small helpers for building the page.

export function byId(id) {
  return document.getElementById(id);
}

// Makes one HTML element. Text is always added as plain text, never as HTML,
// so a product named "<script>" is shown on screen and never run.
export function make(tag, details = {}, ...children) {
  const element = document.createElement(tag);
  Object.assign(element, details);
  element.append(...children);
  return element;
}

export function rupees(amount) {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function showDate(date) {
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Today as 2026-12-22, in the shop's own time zone.
export function todayText() {
  const now = new Date();
  const two = (number) => String(number).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

// Shows a short message at the bottom of the screen. It is a "popover", so the
// browser draws it above everything else, even an open form.
let hideTimer;
export function showMessage(text, isProblem = false) {
  const box = byId('message');
  box.textContent = text;
  box.classList.toggle('problem', isProblem);
  box.hidePopover(); // closing first moves it above a form opened since
  box.showPopover();
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { box.hidePopover(); }, isProblem ? 9000 : 3500);
}

export function download(fileName, text, type) {
  const link = make('a', { href: URL.createObjectURL(new Blob([text], { type })), download: fileName });
  link.click();
  URL.revokeObjectURL(link.href);
}
