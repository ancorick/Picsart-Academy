// The map with a room or a person looked at, its cards and the small map, no other panel. ?test: window.__office as on
// the site; window.__focus: commands, focus, cardSlots, store.
import "../src/app/plainColours";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { start } from "../src/app/start";
import { setPage } from "../src/config/backend";
import { OfficeCanvas } from "../src/scene/OfficeCanvas";
import { RoomOutline } from "../src/scene/focus/outline";
import { Minimap } from "../src/ui/map/Minimap";
import { RoomCards } from "../src/ui/map/RoomCards";
import { makeTurn, setTurn } from "../src/view/camera/projection";
import { cardSlots } from "../src/view/cards";
import { commands } from "../src/view/commands";
import { focus, focusBox } from "../src/view/focus";
import { panelRect, screen } from "../src/view/screen";
import { theOffice } from "../src/view/session";
import { office, setOffice } from "../src/view/store";

setPage(window);
start();
setOffice({ boot: "gone" });
const tools = { commands, focus, focusBox, cardSlots, office, setOffice, screen, panelRect, theOffice, RoomOutline, makeTurn, setTurn };
declare global {
  interface Window { __focus: typeof tools }
}
window.__focus = tools;
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <OfficeCanvas />
    <RoomCards />
    <Minimap />
  </StrictMode>,
);
