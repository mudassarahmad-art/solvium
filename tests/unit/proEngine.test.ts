import { describe, expect, it } from "vitest";
import {
  amountToCents,
  calculateInvoice,
  formatMoney,
  lineTotal,
  moveEntry,
  validEmail,
  validWebLink,
} from "../../src/tools/pro/proEngine";

describe("proEngine", () => {
  it("converts amounts to whole cents", () => {
    expect(amountToCents(19.99)).toBe(1999);
    expect(amountToCents(0.05)).toBe(5);
    expect(amountToCents(100)).toBe(10000);
  });

  it("rejects invalid amounts", () => {
    expect(() => amountToCents(-5)).toThrow();
    expect(() => amountToCents(Number.NaN)).toThrow();
    expect(() => amountToCents(1.005)).toThrow();
  });

  it("calculates line totals", () => {
    expect(lineTotal({ description: "A", quantity: 2, price: 50 })).toBe(10000);
    expect(lineTotal({ description: "B", quantity: 1.5, price: 10.01 })).toBe(1502);
  });

  it("rejects zero or negative quantities", () => {
    expect(() => lineTotal({ description: "A", quantity: 0, price: 50 })).toThrow();
    expect(() => lineTotal({ description: "A", quantity: -2, price: 50 })).toThrow();
  });

  it("applies the discount before tax", () => {
    const totals = calculateInvoice(
      [
        { description: "Item 1", quantity: 2, price: 100 },
        { description: "Item 2", quantity: 1, price: 50 },
      ],
      10,
      5,
    );
    expect(totals).toEqual({
      subtotal: 25000,
      discount: 2500,
      taxable: 22500,
      tax: 1125,
      total: 23625,
    });
  });

  it("rejects an empty invoice and invalid percentages", () => {
    const item = { description: "A", quantity: 1, price: 10 };
    expect(() => calculateInvoice([], 0, 0)).toThrow();
    expect(() => calculateInvoice([item], 101, 0)).toThrow();
    expect(() => calculateInvoice([item], 0, -1)).toThrow();
  });

  it("formats cents as money", () => {
    expect(formatMoney(125050, "USD")).toBe("$1,250.50");
    expect(formatMoney(500000, "PKR")).toContain("5,000.00");
  });

  it("validates emails", () => {
    expect(validEmail("student@university.edu.pk")).toBe(true);
    expect(validEmail("plainaddress")).toBe(false);
    expect(validEmail("@missingusername.com")).toBe(false);
  });

  it("validates optional web links", () => {
    expect(validWebLink("")).toBe(true);
    expect(validWebLink("https://github.com/user")).toBe(true);
    expect(validWebLink("javascript:alert(1)")).toBe(false);
    expect(validWebLink("github.com/user")).toBe(false);
    expect(validWebLink("https://user:pass@example.com")).toBe(false);
  });

  it("reorders entries safely", () => {
    const values = ["A", "B", "C"];
    expect(moveEntry(values, 0, 1)).toEqual(["B", "A", "C"]);
    expect(moveEntry(values, 2, -1)).toEqual(["A", "C", "B"]);
    expect(moveEntry(values, 0, -1)).toEqual(values);
    expect(moveEntry(values, 2, 1)).toEqual(values);
  });
});