
export type InvoiceItem = {
  description: string;
  quantity: number;
  price: number;
};

export type InvoiceTotals = {
  subtotal: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
};

export const currencies = [
  "PKR", "USD", "EUR", "GBP", "AED", "SAR", "CAD", "AUD", "INR", "BDT"
] as const;

export const templates = ["Executive", "Graduate", "Precision"] as const;
export const invoiceTemplates = ["Classic", "Modern", "Minimal"] as const;

export function validPercentage(value: number) {
  return Number.isFinite(value) && value >= 0 && value <= 100;
}

export function amountToCents(value: number) {
  if (!Number.isFinite(value) || value < 0 || value > 100_000_000) {
    throw new Error("Amounts must be between 0 and 100,000,000.");
  }
  const cents = Math.round((value + Number.EPSILON) * 100);
  if (Math.abs(value * 100 - cents) > 0.00001) {
    throw new Error("Use no more than two decimal places.");
  }
  return cents;
}

export function lineTotal(item: InvoiceItem) {
  if (
    !Number.isFinite(item.quantity) ||
    item.quantity <= 0 ||
    item.quantity > 10000 ||
    Math.abs(item.quantity * 100 - Math.round(item.quantity * 100)) > 0.00001
  ) {
    throw new Error("Quantity must be greater than zero and up to 10,000 with up to two decimal places.");
  }
  const price = amountToCents(item.price);
  const quantity = Math.round(item.quantity * 100);
  const cents = Number((BigInt(price) * BigInt(quantity) + 50n) / 100n);
  if (!Number.isSafeInteger(cents)) {
    throw new Error("Line total is too large.");
  }
  return cents;
}

function percentageOf(cents: number, percent: number) {
  if (!validPercentage(percent) || Math.abs(percent * 100 - Math.round(percent * 100)) > 0.00001) {
    throw new Error("Percentages must be between 0 and 100 with up to two decimal places.");
  }
  const basisPoints = Math.round(percent * 100);
  const result = Number((BigInt(cents) * BigInt(basisPoints) + 5000n) / 10000n);
  if (!Number.isSafeInteger(result)) {
    throw new Error("Calculated amount is too large.");
  }
  return result;
}

export function calculateInvoice(
  items: InvoiceItem[],
  discountRate: number,
  taxRate: number
): InvoiceTotals {
  if (!items.length || items.length > 100) {
    throw new Error("Invoices must contain between 1 and 100 items.");
  }
  const subtotal = items.reduce((sum, item) => sum + lineTotal(item), 0);
  if (!Number.isSafeInteger(subtotal) || subtotal > 100_000_000_000_000) {
    throw new Error("This invoice exceeds the supported total.");
  }
  const discount = percentageOf(subtotal, discountRate);
  const taxable = subtotal - discount;
  const tax = percentageOf(taxable, taxRate);
  return {
    subtotal,
    discount,
    taxable,
    tax,
    total: taxable + tax,
  };
}

export function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function validWebLink(value: string) {
  if (!value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !!url.hostname &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function localDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

export function moveEntry<T>(values: T[], index: number, direction: number) {
  const next = [...values];
  const target = index + direction;
  if (index < 0 || target < 0 || index >= next.length || target >= next.length) {
    return next;
  }
  const [entry] = next.splice(index, 1);
  if (entry !== undefined) {
    next.splice(target, 0, entry);
  }
  return next;
}

export function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
