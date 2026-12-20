
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

import {
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from "lucide-react";

import {
  currencies,
  invoiceTotals,
  money,
  roundMoney,
  todayLocal,
} from "./businessEngine";

import type {
  Currency,
  InvoiceItem,
} from "./businessEngine";

function newItem(): InvoiceItem {
  return {
    id: crypto.randomUUID(),
    description: "",
    quantity: 1,
    price: 0,
  };
}

function defaultForm() {
  return {
    type: "Invoice",
    number: "",
    business: "",
    businessDetails: "",
    client: "",
    clientDetails: "",
    issued: todayLocal(),
    due: "",
    currency: "PKR" as Currency,
    discount: 0,
    tax: 0,
    notes: "",
  };
}

export default function InvoiceStudio({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [form, setForm] = useState(defaultForm);
  const [items, setItems] = useState<InvoiceItem[]>(
    () => [newItem()]
  );

  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  const output = useRef<HTMLDivElement>(null);

  let totals: ReturnType<typeof invoiceTotals> | null = null;
  let calculationError = "";

  try {
    totals = invoiceTotals(
      items,
      form.discount,
      form.tax
    );
  } catch (failure) {
    calculationError = failure instanceof Error
      ? failure.message
      : "Check your invoice amounts.";
  }

  useEffect(() => {
    if (ready) {
      output.current?.scrollIntoView({
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [ready]);

  function invalidate() {
    setError("");
    setReady(false);
  }

  function update(change: Partial<typeof form>) {
    invalidate();

    setForm((current) => ({
      ...current,
      ...change,
    }));
  }

  function updateItem(
    id: string,
    change: Partial<InvoiceItem>
  ) {
    invalidate();

    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, ...change }
          : item
      )
    );
  }

  function reset() {
    invalidate();
    setForm(defaultForm());
    setItems([newItem()]);
  }

  function prepare() {
    if (!form.business.trim() || !form.client.trim()) {
      setError("Enter your business and client names.");
      return;
    }

    if (!form.number.trim()) {
      setError("Enter a document number.");
      return;
    }

    if (!form.issued) {
      setError("Choose an issue date.");
      return;
    }

    if (form.due && form.due < form.issued) {
      setError("The ending date cannot precede the issue date.");
      return;
    }

    if (items.some((item) => !item.description.trim())) {
      setError("Add descriptions to every line item.");
      return;
    }

    if (!totals) {
      setError(calculationError);
      return;
    }

    setError("");

    if (!ready) {
      setReady(true);
      onComplete();
    }
  }

  const documentPreview = (
    <article className="bs-paper">
      <header className="bs-paper-header">
        <div>
          <h2>{form.business || "Your business"}</h2>

          <p>{form.businessDetails}</p>
        </div>

        <div>
          <h2>{form.type.toUpperCase()}</h2>

          <p>{form.number || "Document number"}</p>
        </div>
      </header>

      <div className="bs-paper-details">
        <div>
          <small>
            {form.type === "Invoice"
              ? "BILL TO"
              : "PREPARED FOR"}
          </small>

          <strong>{form.client || "Client name"}</strong>

          <p>{form.clientDetails}</p>
        </div>

        <div>
          <p>Issued: {form.issued || "—"}</p>

          {form.due && (
            <p>
              {form.type === "Invoice"
                ? "Due: "
                : "Valid until: "}
              {form.due}
            </p>
          )}

          <p>Currency: {form.currency}</p>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th>Qty</th>
            <th>Price</th>
            <th>Amount</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.description || "—"}</td>
              <td>{Number.isFinite(item.quantity)
                ? item.quantity
                : "—"}</td>

              <td>
                {Number.isFinite(item.price)
                  ? money(item.price, form.currency)
                  : "—"}
              </td>

              <td>
                {totals
                  ? money(
                      roundMoney(item.quantity * item.price),
                      form.currency
                    )
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {totals && (
        <div className="bs-paper-totals">
          <p>
            <span>Subtotal</span>
            <strong>{money(totals.subtotal, form.currency)}</strong>
          </p>

          <p>
            <span>Discount ({form.discount}%)</span>
            <strong>
              − {money(totals.discountAmount, form.currency)}
            </strong>
          </p>

          <p>
            <span>Tax ({form.tax}%)</span>
            <strong>{money(totals.taxAmount, form.currency)}</strong>
          </p>

          <p className="bs-grand">
            <span>Total</span>
            <strong>{money(totals.total, form.currency)}</strong>
          </p>
        </div>
      )}

      {form.notes && (
        <footer>
          <strong>Notes & terms</strong>
          <p>{form.notes}</p>
        </footer>
      )}
    </article>
  );

  return (
    <>
      <div className="bs-layout">
        <section className="bs-panel">
          <span className="bs-label">01 / DOCUMENT DETAILS</span>

          <h2>Build your document</h2>

          <div className="bs-form">
            <div className="bs-two">
              <label>
                Document type

                <select
                  value={form.type}
                  onChange={(event) =>
                    update({ type: event.target.value })
                  }
                >
                  <option>Invoice</option>
                  <option>Quotation</option>
                </select>
              </label>

              <label>
                Currency

                <select
                  value={form.currency}
                  onChange={(event) =>
                    update({
                      currency: event.target.value as Currency,
                    })
                  }
                >
                  {currencies.map((currency) => (
                    <option key={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Document number

              <input
                placeholder="INV-001"
                maxLength={60}
                value={form.number}
                onChange={(event) =>
                  update({ number: event.target.value })
                }
              />
            </label>

            <label>
              Business or freelancer name

              <input
                value={form.business}
                maxLength={150}
                onChange={(event) =>
                  update({ business: event.target.value })
                }
              />
            </label>

            <label>
              Business address and contact details

              <textarea
                rows={3}
                maxLength={800}
                value={form.businessDetails}
                onChange={(event) =>
                  update({
                    businessDetails: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Client name

              <input
                value={form.client}
                maxLength={150}
                onChange={(event) =>
                  update({ client: event.target.value })
                }
              />
            </label>

            <label>
              Client address and contact details

              <textarea
                rows={3}
                maxLength={800}
                value={form.clientDetails}
                onChange={(event) =>
                  update({
                    clientDetails: event.target.value,
                  })
                }
              />
            </label>

            <div className="bs-two">
              <label>
                Issue date

                <input
                  type="date"
                  value={form.issued}
                  onChange={(event) =>
                    update({ issued: event.target.value })
                  }
                />
              </label>

              <label>
                {form.type === "Invoice"
                  ? "Due date"
                  : "Valid until"}

                <input
                  type="date"
                  min={form.issued}
                  value={form.due}
                  onChange={(event) =>
                    update({ due: event.target.value })
                  }
                />
              </label>
            </div>

            <h2>Products & services</h2>

            {items.map((item, index) => (
              <div className="bs-item" key={item.id}>
                <div className="bs-item-head">
                  <strong>Item {index + 1}</strong>

                  <button
                    type="button"
                    className="bs-secondary"
                    aria-label={"Remove item " + (index + 1)}
                    disabled={items.length === 1}
                    onClick={() => {
                      invalidate();

                      setItems(items.filter(
                        (entry) => entry.id !== item.id
                      ));
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <label>
                  Description

                  <input
                    value={item.description}
                    maxLength={300}
                    onChange={(event) =>
                      updateItem(item.id, {
                        description: event.target.value,
                      })
                    }
                  />
                </label>

                <div className="bs-two">
                  <label>
                    Quantity

                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      value={
                        Number.isFinite(item.quantity)
                          ? item.quantity
                          : ""
                      }
                      onChange={(event) =>
                        updateItem(item.id, {
                          quantity: event.target.valueAsNumber,
                        })
                      }
                    />
                  </label>

                  <label>
                    Unit price

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={
                        Number.isFinite(item.price)
                          ? item.price
                          : ""
                      }
                      onChange={(event) =>
                        updateItem(item.id, {
                          price: event.target.valueAsNumber,
                        })
                      }
                    />
                  </label>
                </div>
              </div>
            ))}

            <button
              type="button"
              className="bs-secondary"
              disabled={items.length >= 100}
              onClick={() => {
                invalidate();

                setItems((current) => [
                  ...current,
                  newItem(),
                ]);
              }}
            >
              <Plus size={17} />
              Add another item
            </button>

            <div className="bs-two">
              <label>
                Discount %

                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={
                    Number.isFinite(form.discount)
                      ? form.discount
                      : ""
                  }
                  onChange={(event) =>
                    update({
                      discount: event.target.valueAsNumber,
                    })
                  }
                />
              </label>

              <label>
                Tax %

                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={
                    Number.isFinite(form.tax)
                      ? form.tax
                      : ""
                  }
                  onChange={(event) =>
                    update({
                      tax: event.target.valueAsNumber,
                    })
                  }
                />
              </label>
            </div>

            <p className="bs-muted">
              Discount is applied before tax. Changing currency
              changes the currency label, not the entered amounts.
            </p>

            <label>
              Payment instructions and terms

              <textarea
                rows={4}
                maxLength={2000}
                value={form.notes}
                onChange={(event) =>
                  update({ notes: event.target.value })
                }
              />
            </label>

            {(error || calculationError) && (
              <p className="bs-error" role="alert">
                {error || calculationError}
              </p>
            )}

            <div className="bs-actions">
              <button
                type="button"
                className="bs-primary"
                onClick={prepare}
              >
                <Printer size={18} />
                Generate {form.type}
              </button>

              <button
                type="button"
                className="bs-secondary"
                onClick={reset}
              >
                <RotateCcw size={16} />
                Reset
              </button>
            </div>
          </div>
        </section>

        <section className="bs-panel">
          <span className="bs-label">02 / DIGITAL PRINTER</span>

          <div className="bs-printer">
            <div className="bs-printer-light" />
            <div className="bs-printer-slot" />
          </div>

          <div
            ref={output}
            className={ready ? "bs-printing" : ""}
          >
            {documentPreview}
          </div>

          {ready && (
            <button
              type="button"
              className="bs-primary bs-wide"
              onClick={() => window.print()}
            >
              <Printer size={19} />
              Print or Save as PDF
            </button>
          )}

          <p className="bs-muted">
            {ready
              ? "Choose Save as PDF in your browser's print dialog. Disable browser headers and footers for a clean result."
              : "Live preview. Complete your information and generate the document to enable printing."}
          </p>

          <p className="bs-muted">
            Check the amounts, tax treatment and local invoice
            requirements before using this document.
          </p>
        </section>
      </div>

      {ready && createPortal(
        <div className="bs-print-only">
          {documentPreview}
        </div>,
        document.body
      )}
    </>
  );
}
