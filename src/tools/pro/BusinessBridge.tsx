import OriginalWorkspace from "../business/BusinessWorkspace";
import StudioBridge from "./StudioBridge";

export default function BusinessBridge() {
  return (
    <StudioBridge>
      <OriginalWorkspace />
    </StudioBridge>
  );
}
