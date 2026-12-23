// The wardrobe by itself, opened by the settings' row or by ?wardrobe. There is no building: Save keeps the profile
// (shown at the bottom) and sets nobody on a map. The whole page with the map: dev/app.html.
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { listenForPanels, providePanels } from "../src/ui/panels";
import { Settings } from "../src/ui/Settings";
import { Wardrobe } from "../src/ui/wardrobe/Wardrobe";
import { startProfile } from "../src/view/profile";
import { setOffice, useOffice } from "../src/view/store";

function Page() {
  useEffect(() => {
    const stops = [providePanels(), listenForPanels()];
    return () => stops.forEach((stop) => stop());
  }, []);
  const profile = useOffice((s) => s.profile);
  return (
    <>
      <Settings />
      <Wardrobe />
      <pre style={{ position: "fixed", right: 16, bottom: 8, color: "#fff" }}>{JSON.stringify(profile, null, 1)}</pre>
    </>
  );
}
startProfile();
setOffice({ boot: "gone" });
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
