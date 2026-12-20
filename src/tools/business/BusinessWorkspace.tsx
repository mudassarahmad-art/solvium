
import { useEffect, useRef } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import { ArrowLeft, ArrowRight } from "lucide-react";

import { getTool } from "../../data/tools";
import { useWorkspace } from "../../hooks/useWorkspace";

import QrStudio from "./QrStudio";
import InvoiceStudio from "./InvoiceStudio";
import PaymentStudio from "./PaymentStudio";

import "./business.css";

const businessTools = [
  "qr-generator",
  "invoice-generator",
  "freelance-calculator",
] as const;

type BusinessId = typeof businessTools[number];

function isBusinessTool(id: string): id is BusinessId {
  return businessTools.some((item) => item === id);
}

export default function BusinessWorkspace() {
  const { toolId = "" } = useParams();

  if (!isBusinessTool(toolId)) {
    return (
      <main className="container page">
        <h1>Business tool not found</h1>
        <Link to="/explore">Explore tools</Link>
      </main>
    );
  }

  return <Studio key={toolId} id={toolId} />;
}

function Studio({ id }: { id: BusinessId }) {
  const { openTool, complete } = useWorkspace();

  const tool = getTool(id);

  const opened = useRef(false);

  useEffect(() => {
    if (!opened.current) {
      opened.current = true;
      openTool(id);
    }
  }, [id, openTool]);

  return (
    <main className={"container page bs-lab bs-" + id}>
      <Link className="bs-back" to="/explore">
        <ArrowLeft size={17} />
        Explore tools
      </Link>

      <header className="bs-header">
        <span className="bs-label">
          SOLVIUM / BUSINESS STUDIO
        </span>

        <h1>{tool?.name}</h1>

        <p>{tool?.description}</p>
      </header>

      {id === "qr-generator" && (
        <QrStudio onComplete={() => complete(id)} />
      )}

      {id === "invoice-generator" && (
        <InvoiceStudio onComplete={() => complete(id)} />
      )}

      {id === "freelance-calculator" && (
        <PaymentStudio onComplete={() => complete(id)} />
      )}

      <section className="bs-panel bs-related">
        <h2>Explore Business Studio</h2>

        <div className="bs-actions">
          {businessTools
            .filter((item) => item !== id)
            .map((item) => (
              <Link
                key={item}
                className="bs-secondary"
                to={"/tools/" + item}
              >
                {getTool(item)?.name}
                <ArrowRight size={16} />
              </Link>
            ))}
        </div>
      </section>

      <p className="bs-muted">
        Calculations and QR generation run in your browser.
        Information entered here is not saved by this tool
        after leaving the page.
      </p>
    </main>
  );
}
