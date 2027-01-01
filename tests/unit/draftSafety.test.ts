import { describe, expect, it } from "vitest";
import { parseCVDraft, parseInvoiceDraft } from "../../src/tools/pro/draftSafety";

describe("draft validation", () => {
  it("rejects incomplete drafts", () => {
    expect(() => parseCVDraft({ summary: "only" })).toThrow();
    expect(() => parseInvoiceDraft({ items: [] })).toThrow();
    expect(() => parseCVDraft(null)).toThrow();
  });
});
