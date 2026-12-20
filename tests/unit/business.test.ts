
import {
  describe,
  expect,
  it,
} from "vitest";

import QRCode from "qrcode";

import {
  calculatePayment,
  contrastRatio,
  invoiceTotals,
  qrPayload,
  safeWebsite,
} from "../../src/tools/business/businessEngine";

describe("Business Studio invoice calculations", () => {
  it("calculates discount before tax", () => {
    const result = invoiceTotals(
      [
        {
          id: "1",
          description: "Design",
          quantity: 2,
          price: 500,
        },
      ],
      10,
      5
    );

    expect(result.subtotal).toBe(1000);
    expect(result.discountAmount).toBe(100);
    expect(result.taxAmount).toBe(45);
    expect(result.total).toBe(945);
  });

  it("rounds line totals to cents", () => {
    const result = invoiceTotals(
      [
        {
          id: "1",
          description: "Service",
          quantity: 3,
          price: 0.1,
        },
      ],
      0,
      0
    );

    expect(result.total).toBe(0.3);
  });

  it("rejects invalid discounts", () => {
    expect(() => invoiceTotals([], 101, 0)).toThrow();
  });

  it("rejects negative prices", () => {
    expect(() => invoiceTotals(
      [
        {
          id: "1",
          description: "Test",
          quantity: 1,
          price: -10,
        },
      ],
      0,
      0
    )).toThrow();
  });
});

describe("Freelance earnings calculator", () => {
  it("calculates a fixed-price project", () => {
    const result = calculatePayment({
      mode: "fixed",
      amount: 500,
      rate: 0,
      hours: 10,
      platform: 10,
      withdrawal: 5,
      expenses: 0,
      exchange: 280,
    });

    expect(result.gross).toBe(500);
    expect(result.fee).toBe(50);
    expect(result.net).toBe(445);
    expect(result.converted).toBe(124600);
    expect(result.effective).toBe(44.5);
  });

  it("calculates hourly work", () => {
    const result = calculatePayment({
      mode: "hourly",
      amount: 0,
      rate: 25,
      hours: 8,
      platform: 10,
      withdrawal: 0,
      expenses: 10,
      exchange: 1,
    });

    expect(result.gross).toBe(200);
    expect(result.net).toBe(170);
  });

  it("rejects zero exchange rates", () => {
    expect(() => calculatePayment({
      mode: "fixed",
      amount: 100,
      rate: 0,
      hours: 0,
      platform: 0,
      withdrawal: 0,
      expenses: 0,
      exchange: 0,
    })).toThrow();
  });
});

describe("QR Portal Creator", () => {
  it("normalizes website URLs", () => {
    expect(safeWebsite("example.com")).toBe(
      "https://example.com/"
    );
  });

  it("rejects unsafe URL protocols", () => {
    expect(() => safeWebsite("javascript:alert(1)")).toThrow();
  });

  it("calculates black and white contrast", () => {
    expect(
      contrastRatio("#000000", "#ffffff").ratio
    ).toBeCloseTo(21);
  });

  it("escapes Wi-Fi separators", () => {
    const value = qrPayload({
      mode: "wifi",
      value: "Office;Network",
      password: "example",
      security: "WPA",
      hidden: false,
      name: "",
      phone: "",
      contactEmail: "",
      subject: "",
      message: "",
    });

    expect(value).toContain("Office\\;Network");
  });

  it("generates an SVG QR code", async () => {
    const svg = await QRCode.toString(
      "https://example.com",
      { type: "svg" }
    );

    expect(svg).toContain("<svg");
    expect(svg).toContain("<path");
  });
});
