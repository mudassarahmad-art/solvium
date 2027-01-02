import { useEffect, useRef, useState } from "react";
import "./supportLink.css";

const patreon = "https://www.patreon.com/Solvium/gift";
const accountName = "Mudassar Ahmad";
const iban = "PK76MSHQ0000089120125483";

export default function SupportLink() {
  const [copied, setCopied] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function close(event: Event) {
      const outside = event.type === "pointerdown" && !menu.current?.contains(event.target as Node);
      const escape = event instanceof KeyboardEvent && event.key === "Escape";
      if (menu.current && (outside || escape)) menu.current.open = false;
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details className="support" ref={menu}>
      <summary aria-label="Support Solvium">☕ <span>Support</span></summary>
      <div className="support-panel">
        <a href={patreon} target="_blank" rel="noopener noreferrer">Support on Patreon</a>
        <p>Bank IBAN ({accountName})</p>
        <p>{iban}</p>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(iban).then(() => setCopied(true));
          }}
        >
          {copied ? "Copied" : "Copy IBAN"}
        </button>
        <p>Optional. All tools stay free.</p>
      </div>
    </details>
  );
}
