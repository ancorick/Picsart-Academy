// The map under the panels. The panels are there at once, the map when its chunk (three.js) has come; without WebGL 2, or
// if that chunk does not come, the page goes on without a map and ui/NoWebGl says so.
import { Component, lazy, Suspense, type ReactNode } from "react";
import { Shell } from "../ui/Shell";
import { setOffice } from "../view/store";

const loadScene = () => import("./scene");
/** Asked for as soon as the page knows it can draw, not when React comes to it: some hundred ms sooner. */
export const askScene = (): void => void loadScene().catch(() => {}); // (its failure is told by the map itself)
const OfficeCanvas = lazy(() => loadScene().then((m) => ({ default: m.OfficeCanvas })));

/** The map fell or never came: the panels outlive it. */
class MapGuard extends Component<{ children: ReactNode }, { fell: boolean }> {
  override state = { fell: false };
  static getDerivedStateFromError(): { fell: boolean } {
    return { fell: true };
  }
  override componentDidCatch(e: unknown): void {
    console.error("[map]", e);
    setOffice({ nogl: "fell" });
  }
  override render(): ReactNode {
    return this.state.fell ? null : this.props.children;
  }
}

export function App({ map }: { map: boolean }) {
  return (
    <>
      {map && (
        <MapGuard>
          <Suspense fallback={null}>
            <OfficeCanvas />
          </Suspense>
        </MapGuard>
      )}
      <Shell />
    </>
  );
}
