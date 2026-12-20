
export const currencies = [
  "PKR",
  "USD",
  "EUR",
  "GBP",
] as const;

export type Currency = typeof currencies[number];

export type InvoiceItem = {
  id: string;
  description: string;
  quantity: number;
  price: number;
};

export function money(value: number, currency: Currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function checkNumber(
  value: number,
  label: string,
  maximum = 1000000000
) {
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    value > maximum
  ) {
    throw new Error(
      label + " must be between 0 and " + maximum + "."
    );
  }
}

export function roundMoney(value: number) {
  if (!Number.isFinite(value)) {
    throw new Error("Invalid monetary amount.");
  }

  if (Math.abs(value) > 1000000000000) {
    throw new Error("This amount exceeds the supported limit.");
  }

  return (
    Math.round(
      (value + Math.sign(value) *
        Number.EPSILON * Math.max(1, Math.abs(value))) * 100
    ) / 100
  );
}

export function invoiceTotals(
  items: InvoiceItem[],
  discount: number,
  tax: number
) {
  checkNumber(discount, "Discount", 100);
  checkNumber(tax, "Tax", 100);

  if (!items.length || items.length > 100) {
    throw new Error("Use between 1 and 100 line items.");
  }

  let subtotal = 0;

  for (const item of items) {
    checkNumber(item.quantity, "Quantity", 100000);
    checkNumber(item.price, "Unit price", 100000000);

    if (item.quantity <= 0) {
      throw new Error("Quantities must be greater than zero.");
    }

    subtotal = roundMoney(
      subtotal + roundMoney(item.quantity * item.price)
    );
  }

  const discountAmount = roundMoney(
    subtotal * discount / 100
  );

  const taxable = roundMoney(subtotal - discountAmount);

  const taxAmount = roundMoney(taxable * tax / 100);

  return {
    subtotal,
    discountAmount,
    taxAmount,
    total: roundMoney(taxable + taxAmount),
  };
}

export type PaymentInput = {
  mode: "fixed" | "hourly";
  amount: number;
  rate: number;
  hours: number;
  platform: number;
  withdrawal: number;
  expenses: number;
  exchange: number;
};

export function calculatePayment(input: PaymentInput) {
  checkNumber(input.platform, "Platform fee", 100);
  checkNumber(input.withdrawal, "Withdrawal fee");
  checkNumber(input.expenses, "Other expenses");
  checkNumber(input.exchange, "Exchange rate", 1000000);
  checkNumber(input.hours, "Hours", 100000);

  if (input.exchange <= 0) {
    throw new Error("Enter a positive exchange rate.");
  }

  if (input.mode === "hourly") {
    checkNumber(input.rate, "Hourly rate");

    if (input.rate <= 0 || input.hours <= 0) {
      throw new Error("Enter a positive rate and hours.");
    }
  } else {
    checkNumber(input.amount, "Project amount");

    if (input.amount <= 0) {
      throw new Error("Enter a positive project amount.");
    }
  }

  const gross = roundMoney(
    input.mode === "hourly"
      ? input.rate * input.hours
      : input.amount
  );

  const fee = roundMoney(gross * input.platform / 100);

  const deductions = roundMoney(
    fee + input.withdrawal + input.expenses
  );

  const net = roundMoney(gross - deductions);

  return {
    gross,
    fee,
    deductions,
    net,
    converted: roundMoney(net * input.exchange),
    effective: input.hours > 0
      ? roundMoney(net / input.hours)
      : null,
  };
}

export function safeWebsite(value: string) {
  const text = value.trim();

  if (!text) {
    throw new Error("Enter a website address.");
  }

  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(text)
    ? text
    : "https://" + text;

  let url: URL;

  try {
    url = new URL(candidate);
  } catch {
    throw new Error("Enter a valid website URL.");
  }

  if (
    !["https:", "http:"].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password
  ) {
    throw new Error("Use a valid HTTP or HTTPS address.");
  }

  return url.toString();
}

function wifiEscape(value: string) {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

function cardEscape(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export type QrInput = {
  mode: "website" | "text" | "email" | "wifi" | "contact";
  value: string;
  subject: string;
  message: string;
  password: string;
  security: "WPA" | "WEP" | "nopass";
  hidden: boolean;
  name: string;
  phone: string;
  contactEmail: string;
};

export function qrPayload(data: QrInput) {
  const value = data.value.trim();

  if (data.mode === "website") {
    return safeWebsite(value);
  }

  if (data.mode === "text") {
    if (!value) throw new Error("Enter text for your QR code.");
    return data.value;
  }

  if (data.mode === "email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      throw new Error("Enter a valid email address.");
    }

    const address = encodeURIComponent(value)
      .replace(/%40/gi, "@");

    return (
      "mailto:" + address +
      "?subject=" + encodeURIComponent(data.subject) +
      "&body=" + encodeURIComponent(data.message)
    );
  }

  if (data.mode === "wifi") {
    if (!value) {
      throw new Error("Enter your Wi-Fi network name.");
    }

    if (data.security !== "nopass" && !data.password) {
      throw new Error("Enter the Wi-Fi password.");
    }

    return (
      "WIFI:T:" + data.security +
      ";S:" + wifiEscape(data.value) +
      ";P:" + (
        data.security === "nopass"
          ? ""
          : wifiEscape(data.password)
      ) +
      ";H:" + String(data.hidden) +
      ";;"
    );
  }

  if (!data.name.trim()) {
    throw new Error("Enter the contact name.");
  }

  if (
    !data.phone.trim() &&
    !data.contactEmail.trim()
  ) {
    throw new Error("Enter a phone number or email.");
  }

  if (
    data.contactEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contactEmail)
  ) {
    throw new Error("Enter a valid contact email.");
  }

  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;" + cardEscape(data.name.trim()) + ";;;",
    "FN:" + cardEscape(data.name.trim()),
    ...(data.phone.trim()
      ? ["TEL:" + cardEscape(data.phone.trim())]
      : []),
    ...(data.contactEmail.trim()
      ? ["EMAIL:" + cardEscape(data.contactEmail.trim())]
      : []),
    "END:VCARD",
  ].join("\r\n");
}

export function contrastRatio(first: string, second: string) {
  function luminance(hex: string) {
    const colors = [1, 3, 5].map((offset) => {
      const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;

      return value <= 0.04045
        ? value / 12.92
        : Math.pow((value + 0.055) / 1.055, 2.4);
    });

    return (
      colors[0] * 0.2126 +
      colors[1] * 0.7152 +
      colors[2] * 0.0722
    );
  }

  const a = luminance(first);
  const b = luminance(second);

  return {
    ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
    inverted: a >= b,
  };
}

export function downloadBusinessFile(
  blob: Blob,
  filename: string
) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;

  document.body.appendChild(anchor);

  anchor.click();
  anchor.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60000);
}

export function todayLocal() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
