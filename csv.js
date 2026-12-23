// Turns the products into a CSV file that opens in Excel or Google Sheets.

function cell(value) {
  let text = String(value);
  // Text starting with these characters could run as a formula in Excel,
  // so a quote mark in front keeps it as plain text.
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function productsToCsv(products) {
  const heading = ['Product', 'Brand', 'Model', 'SKU', 'Category', 'In stock', 'Reorder at', 'Cost', 'Price'];
  const rows = products.map((p) => [
    p.name, p.brand, p.model, p.sku, p.category, p.qty, p.reorderAt, p.cost, p.price,
  ]);
  return [heading, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}
