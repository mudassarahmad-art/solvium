import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import SolviumStudio from "./SolviumStudio";


function SolviumToolsPage() {
  const [params] = useSearchParams();

  if (params.get("view") === "detailed" ||
      params.has("q") ||
      params.has("search") ||
      params.has("category")) {
    return (
  <Suspense fallback={<div role="status" className="container page">Loading tools...</div>}>
    <OriginalExplore />
  </Suspense>
);
  }

  return <SolviumStudio />;
}

export default SolviumToolsPage;

const OriginalExplore = lazy(() => import("./OriginalExplore"));
