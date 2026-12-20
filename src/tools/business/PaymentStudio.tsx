
import { useState } from "react";

import {
  Download,
  RotateCcw,
  Wallet,
} from "lucide-react";

import {
  calculatePayment,
  currencies,
  downloadBusinessFile,
  money,
} from "./businessEngine";

import type {
  Currency,
  PaymentInput,
} from "./businessEngine";

const initial: PaymentInput = {
  mode: "fixed",
  amount: 0,
  rate: 0,
  hours: 0,
  platform: 0,
  withdrawal: 0,
  expenses: 0,
  exchange: 1,
};

export default function PaymentStudio({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [input, setInput] = useState<PaymentInput>({
    ...initial,
  });

  const [currency, setCurrency] = useState<Currency>("USD");
  const [target, setTarget] = useState<Currency>("USD");

  const [error, setError] = useState("");

  const [result, setResult] = useState<
    ReturnType<typeof calculatePayment> | null
  >(null);

  function update(change: Partial<PaymentInput>) {
    setResult(null);
    setError("");

    setInput((current) => ({
      ...current,
      ...change,
    }));
  }

  function calculate() {
    try {
      const output = calculatePayment({
        ...input,
        exchange: currency === target ? 1 : input.exchange,
      });

      setResult(output);
      setError("");

      if (!result) {
        onComplete();
      }
    } catch (failure) {
      setResult(null);

      setError(
        failure instanceof Error
          ? failure.message
          : "Check your financial inputs."
      );
    }
  }

  function reset() {
    setInput({ ...initial });
    setCurrency("USD");
    setTarget("USD");
    setResult(null);
    setError("");
  }

  function downloadReport() {
    if (!result) return;

    const lines = [
      "SOLVIUM — FREELANCE EARNINGS ESTIMATE",
      "",
      "Project type: " + input.mode,
      "Gross earnings: " + money(result.gross, currency),
      "Platform fee: " + money(result.fee, currency),
      "Withdrawal fee: " + money(input.withdrawal, currency),
      "Other expenses: " + money(input.expenses, currency),
      "Total deductions: " + money(result.deductions, currency),
      "Estimated net: " + money(result.net, currency),
      "Exchange rate: " + (
        currency === target ? 1 : input.exchange
      ),
      "Converted estimate: " + money(result.converted, target),
      "Hours: " + input.hours,
      "Effective hourly earnings: " + (
        result.effective === null
          ? "Not calculated"
          : money(result.effective, currency)
      ),
      "",
      "This is an estimate using manually entered fees",
      "and exchange rates, not a confirmed payment.",
    ];

    downloadBusinessFile(
      new Blob([lines.join("\n")], {
        type: "text/plain;charset=utf-8",
      }),
      "solvium-earnings-estimate.txt"
    );
  }

  function numericField(
    label: string,
    key: Exclude<keyof PaymentInput, "mode">,
    maximum?: number
  ) {
    return (
      <label>
        {label}

        <input
          type="number"
          step="any"
          min="0"
          max={maximum}
          value={
            Number.isFinite(input[key])
              ? input[key]
              : ""
          }
          onChange={(event) =>
            update({
              [key]: event.target.valueAsNumber,
            })
          }
        />
      </label>
    );
  }

  return (
    <div className="bs-layout">
      <section className="bs-panel">
        <span className="bs-label">01 / PROJECT INPUT</span>

        <h2>Calculate your actual estimate</h2>

        <div className="bs-form">
          <div className="bs-two">
            <label>
              Project type

              <select
                value={input.mode}
                onChange={(event) =>
                  update({
                    mode: event.target.value as
                      PaymentInput["mode"],
                  })
                }
              >
                <option value="fixed">Fixed price</option>
                <option value="hourly">Hourly</option>
              </select>
            </label>

            <label>
              Project currency

              <select
                value={currency}
                onChange={(event) => {
                  const next = event.target.value as Currency;

                  setCurrency(next);

                  update({
                    exchange: next === target ? 1 : NaN,
                  });
                }}
              >
                {currencies.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>

          {input.mode === "fixed"
            ? numericField("Project amount", "amount")
            : numericField("Hourly rate", "rate")}

          {numericField(
            input.mode === "fixed"
              ? "Hours worked (0 if unknown)"
              : "Hours worked",
            "hours"
          )}

          {numericField("Platform fee (%)", "platform", 100)}

          {numericField(
            "Withdrawal fee (" + currency + ")",
            "withdrawal"
          )}

          {numericField(
            "Other expenses (" + currency + ")",
            "expenses"
          )}

          <label>
            Convert earnings to

            <select
              value={target}
              onChange={(event) => {
                const next = event.target.value as Currency;

                setTarget(next);

                update({
                  exchange: next === currency ? 1 : NaN,
                });
              }}
            >
              {currencies.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>

          {currency !== target && (
            <>
              {numericField(
                "Exchange rate: 1 " + currency + " in " + target,
                "exchange"
              )}

              <p className="bs-muted">
                Enter your current exchange rate manually.
                Solvium does not fetch live currency prices.
              </p>
            </>
          )}

          {error && (
            <p role="alert" className="bs-error">
              {error}
            </p>
          )}

          <div className="bs-actions">
            <button
              type="button"
              className="bs-primary"
              onClick={calculate}
            >
              <Wallet size={19} />
              Open earnings vault
            </button>

            <button
              type="button"
              className="bs-secondary"
              onClick={reset}
            >
              <RotateCcw size={17} />
              Reset
            </button>
          </div>
        </div>
      </section>

      <section className="bs-panel bs-output">
        <span className="bs-label">02 / FINANCIAL VAULT</span>

        <div className={
          "bs-vault " + (result ? "bs-vault-open" : "")
        }>
          <div className="bs-vault-wheel">
            <Wallet size={48} />
          </div>
        </div>

        {!result ? (
          <>
            <h2>Your vault is ready</h2>

            <p className="bs-muted">
              Enter your project information to reveal
              estimated take-home earnings.
            </p>
          </>
        ) : (
          <div className="bs-breakdown" aria-live="polite">
            <small>ESTIMATED NET EARNINGS</small>

            <h2 className="bs-net">
              {money(result.net, currency)}
            </h2>

            {target !== currency && (
              <strong>
                Approximately {money(result.converted, target)}
              </strong>
            )}

            <div className="bs-ledger">
              <p>
                <span>Gross earnings</span>
                <strong>{money(result.gross, currency)}</strong>
              </p>

              <p>
                <span>Platform fee</span>
                <strong>− {money(result.fee, currency)}</strong>
              </p>

              <p>
                <span>Withdrawal fee</span>
                <strong>
                  − {money(input.withdrawal, currency)}
                </strong>
              </p>

              <p>
                <span>Other expenses</span>
                <strong>
                  − {money(input.expenses, currency)}
                </strong>
              </p>

              <p>
                <span>Total deductions</span>
                <strong>
                  {money(result.deductions, currency)}
                </strong>
              </p>

              {result.effective !== null && (
                <p>
                  <span>Effective hourly earnings</span>
                  <strong>
                    {money(result.effective, currency)}
                  </strong>
                </p>
              )}
            </div>

            {result.gross > 0 && result.net >= 0 && (
              <>
                <div className="bs-money-bar">
                  <i
                    style={{
                      width:
                        Math.max(
                          0,
                          Math.min(
                            100,
                            result.net / result.gross * 100
                          )
                        ) + "%",
                    }}
                  />
                </div>

                <p className="bs-muted">
                  You retain approximately
                  {" "}
                  {(result.net / result.gross * 100).toFixed(1)}
                  % of gross earnings.
                </p>
              </>
            )}

            {result.net < 0 && (
              <p className="bs-warning">
                Your entered deductions exceed the project
                earnings. This project produces an estimated loss.
              </p>
            )}

            <button
              type="button"
              className="bs-primary"
              onClick={downloadReport}
            >
              <Download size={17} />
              Download earnings report
            </button>
          </div>
        )}

        <p className="bs-muted">
          Estimates depend on your inputs. Unentered taxes,
          exchange spreads, platform policies and additional
          banking charges may change your actual payment.
        </p>
      </section>
    </div>
  );
}
