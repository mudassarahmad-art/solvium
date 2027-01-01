
import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import { useLocation, useParams, Link } from "react-router-dom";
import "./proStudio.css";

const ProfessionalStudio = lazy(() => import("./ProStudio"));

export default function StudioBridge({ children }: { children: ReactNode }) {
  const { toolId } = useParams();
  const location = useLocation();

  let mode: "cv" | "invoice" | null = null;
  if (toolId === "cv-builder") mode = "cv";
  if (toolId === "invoice-generator") mode = "invoice";

  if (!mode) {
    return <>{children}</>;
  }

  const isClassic = new URLSearchParams(location.search).get("view") === "classic";

  return (
    <>
      <div className="pro-switch">
        <span>
          {!isClassic
            ? "✨ Pro Studio Active · 3 Professional Templates, Live Document Preview, Logo & Style Controls"
            : "Classic Quick Mode Active"}
        </span>

        <Link
          to={isClassic ? location.pathname : location.pathname + "?view=classic"}
          className="pro-switch-btn"
        >
          {isClassic ? "✨ Switch to Pro Studio" : "Switch to Classic Mode"}
        </Link>
      </div>

      {!isClassic ? (
        <Suspense
          fallback={
            <div className="container page" role="status" style={{ padding: "40px 0", textAlign: "center", color: "#8ea4bc" }}>
              Opening Solvium Pro Studio...
            </div>
          }
        >
          <ProfessionalStudio key={mode} mode={mode} />
        </Suspense>
      ) : (
        children
      )}
    </>
  );
}
