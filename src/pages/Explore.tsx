import { useSearchParams } from "react-router-dom";
import SolviumStudio from "./SolviumStudio";
import OriginalExplore from "./OriginalExplore";

function SolviumToolsPage() {
  const [params] = useSearchParams();

  if (params.get("view") === "detailed" ||
      params.has("q") ||
      params.has("search") ||
      params.has("category")) {
    return <OriginalExplore />;
  }

  return <SolviumStudio />;
}

export default SolviumToolsPage;
