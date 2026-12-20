const dayStart = value => new Date(value.getFullYear(), value.getMonth(), value.getDate());

export function salesSummary(sales, now = new Date()) {
  const today = dayStart(now);
  const week = new Date(today); week.setDate(week.getDate() - 6);
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const summarize = rows => rows.reduce((total, sale) => ({
    orders: total.orders + 1,
    pieces: total.pieces + Number(sale.quantity || 0),
    revenue: total.revenue + Number(sale.quantity || 0) * Number(sale.unit_price || 0),
  }), { orders: 0, pieces: 0, revenue: 0 });
  const inRange = (sale, start) => new Date(sale.sold_at).getTime() >= start.getTime() && new Date(sale.sold_at).getTime() <= now.getTime();
  return { today: summarize(sales.filter(sale => inRange(sale, today))), last7Days: summarize(sales.filter(sale => inRange(sale, week))), month: summarize(sales.filter(sale => inRange(sale, month))) };
}

export function bestSellers(sales, limit = 5) {
  const totals = new Map();
  for (const sale of sales) {
    const key = sale.product_id || sale.product_name;
    const row = totals.get(key) || { product_id: sale.product_id, product_name: sale.product_name, pieces: 0, revenue: 0 };
    row.pieces += Number(sale.quantity || 0);
    row.revenue += Number(sale.quantity || 0) * Number(sale.unit_price || 0);
    totals.set(key, row);
  }
  return [...totals.values()].sort((a, b) => b.pieces - a.pieces || b.revenue - a.revenue).slice(0, limit);
}

export function csvReport(headers, rows) {
  const cell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  return [headers, ...rows].map(row => row.map(cell).join(',')).join('\r\n');
}
