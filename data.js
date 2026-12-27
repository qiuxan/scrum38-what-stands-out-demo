// Synthetic transactions. Nothing here comes from a real account.
const SUBS = {
  Salary: ['Income', 'Income'],
  'Loan / Mortgage Repayment': ['Loan / Mortgage', 'Essential'],
  Coles: ['Grocery', 'Essential'], Woolworths: ['Grocery', 'Essential'], Aldi: ['Grocery', 'Essential'],
  Electricity: ['Utility', 'Essential'], Internet: ['Utility', 'Essential'],
  'Petrol / Fuel': ['Transport', 'Essential'], 'Public Transport': ['Transport', 'Essential'],
  'Car Insurance': ['Insurance', 'Essential'], Pharmacy: ['Health', 'Essential'],
  'Takeaway & Delivery': ['Eat Out', 'Non-essential'], 'Dine-in': ['Eat Out', 'Non-essential'],
  'Clothing & Accessories': ['Shopping', 'Non-essential'], 'Home & Tech': ['Shopping', 'Non-essential'],
  'Media & Entertainment': ['Subscriptions', 'Non-essential'], 'Apps & Software': ['Subscriptions', 'Non-essential'],
  Gifts: ['Gifts / Social', 'Non-essential'], 'Social / Party': ['Gifts / Social', 'Non-essential'],
  'Internal Transfer': ['Transfers & Payments', 'Excluded'],
};
const TX = [];
const add = (month, rows) => rows.forEach(([day, description, amount, sub]) =>
  TX.push({ id: TX.length + 1, date: `${month}-${String(day).padStart(2, '0')}`, description, cents: Math.round(amount * 100), sub: sub ?? null }));
const shops = (month, description, sub, days, amounts) => add(month, days.map((d, i) => [d, description, -amounts[i], sub]));
const monthly = (month, last) => add(month, [
  [15, 'EXAMPLE EMPLOYER PAY', 9200, 'Salary'], [3, 'HOME LOAN REPAYMENT', -3200, 'Loan / Mortgage Repayment'],
  [6, 'INTERNET PLAN', -79, 'Internet'], [8, 'CAR INSURANCE MONTHLY', -112.4, 'Car Insurance'],
  [5, 'NETFLIX', -18.99, 'Media & Entertainment'], [11, 'SPOTIFY', -13.99, 'Media & Entertainment'],
  [12, 'CLOUD STORAGE PLAN', -4.49, 'Apps & Software'], [16, 'TRANSFER TO SAVINGS', -1000, 'Internal Transfer'],
].filter(r => r[0] <= last));

monthly('2026-10', 31);
shops('2026-10', 'COLES 0421', 'Coles', [2, 6, 9, 14, 18, 22, 26, 30], [68.2, 74.5, 59.9, 81.35, 62.75, 70.1, 77.4, 65.8]);
shops('2026-10', 'WOOLWORTHS 1138', 'Woolworths', [4, 8, 12, 16, 21, 25, 29], [58.3, 66.1, 61.45, 70.2, 54.95, 63.75, 59.25]);
shops('2026-10', 'ALDI STORES', 'Aldi', [10, 19, 28], [44.1, 51.3, 45.6]);
add('2026-10', [
  [20, 'ELECTRICITY BILL', -168.3, 'Electricity'], [7, 'FUEL STATION', -71.2, 'Petrol / Fuel'], [23, 'FUEL STATION', -66.8, 'Petrol / Fuel'],
  [13, 'TRANSIT TOP UP', -40, 'Public Transport'], [17, 'PHARMACY', -34.6, 'Pharmacy'],
  [3, 'NOODLE BAR', -46.5, 'Dine-in'], [9, 'FOOD DELIVERY', -52.8, 'Takeaway & Delivery'], [11, 'PIZZA PLACE', -61.9, 'Takeaway & Delivery'],
  [17, 'CORNER BISTRO', -138.4, 'Dine-in'], [24, 'FOOD DELIVERY', -48.7, 'Takeaway & Delivery'], [27, 'THAI KITCHEN', -83.2, 'Dine-in'], [31, 'FOOD DELIVERY', -57.6, 'Takeaway & Delivery'],
  [14, 'DEPARTMENT STORE', -189, 'Clothing & Accessories'], [25, 'HARDWARE STORE', -146.5, 'Home & Tech'],
  [18, 'FLORIST', -85, 'Gifts'], [22, 'SQ *MKT STALL', -36],
]);

monthly('2026-11', 30);
shops('2026-11', 'COLES 0421', 'Coles', [2, 5, 7, 10, 13, 16, 19, 22, 25, 28], [92.4, 64.15, 110.3, 71.85, 58.2, 95.6, 83.75, 102.1, 49.95, 71.7]);
shops('2026-11', 'WOOLWORTHS 1138', 'Woolworths', [4, 9, 14, 18, 23, 27], [61.2, 72.4, 55.1, 68.9, 70.25, 62.15]);
shops('2026-11', 'ALDI STORES', 'Aldi', [12, 26], [46.9, 49.1]);
add('2026-11', [
  [17, 'COLES 0421 REFUND', 18.5, 'Coles'],
  [6, 'FUEL STATION', -74.6, 'Petrol / Fuel'], [21, 'FUEL STATION', -69.9, 'Petrol / Fuel'], [13, 'TRANSIT TOP UP', -40, 'Public Transport'],
  [19, 'PHARMACY', -41.25, 'Pharmacy'], [20, 'ELECTRICITY BILL', -181.7, 'Electricity'],
  [7, 'NOODLE BAR', -44, 'Dine-in'], [14, 'FOOD DELIVERY', -49.6, 'Takeaway & Delivery'], [20, 'THAI KITCHEN', -79.4, 'Dine-in'], [27, 'PIZZA PLACE', -58.9, 'Takeaway & Delivery'],
  [15, 'ELECTRONICS STORE', -329, 'Home & Tech'], [24, 'DEPARTMENT STORE', -96.5, 'Clothing & Accessories'],
  [8, 'GIFT SHOP', -120, 'Gifts'], [21, 'FUNCTION VENUE', -240, 'Social / Party'], [28, 'FLORIST', -50, 'Gifts'],
  [10, 'SQ *HARBOUR 88', -64.5], [18, 'PAYMENT REF 20931', -140], [25, 'SQ *MKT STALL', -28], [29, 'CARD PURCHASE 7741', -53.5],
]);

monthly('2026-12', 20);
shops('2026-12', 'COLES 0421', 'Coles', [2, 6, 10, 14, 19], [88.3, 79.15, 96.4, 70.25, 105.9]);
shops('2026-12', 'WOOLWORTHS 1138', 'Woolworths', [4, 8, 12, 16, 18], [57.8, 66.3, 71.1, 60.4, 64.9]);
shops('2026-12', 'ALDI STORES', 'Aldi', [11], [52.35]);
add('2026-12', [
  [7, 'FUEL STATION', -72.1, 'Petrol / Fuel'], [15, 'TRANSIT TOP UP', -40, 'Public Transport'], [9, 'PHARMACY', -28.9, 'Pharmacy'],
  [5, 'CORNER BISTRO', -126.8, 'Dine-in'], [12, 'FOOD DELIVERY', -54.2, 'Takeaway & Delivery'], [18, 'THAI KITCHEN', -91.5, 'Dine-in'],
  [13, 'DEPARTMENT STORE', -164, 'Clothing & Accessories'], [11, 'GIFT SHOP', -210, 'Gifts'], [17, 'TOY SHOP', -135, 'Gifts'],
  [16, 'SQ *HARBOUR 88', -42], [19, 'CARD PURCHASE 8120', -87.4],
]);
