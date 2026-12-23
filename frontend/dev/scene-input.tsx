// The page as it is, its insides open to a tool that drives it with a real mouse and real fingers: window.__try.
import "../src/app/plainColours";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { start } from "../src/app/start";
import { App } from "../src/app/App";
import { cam, camera } from "../src/scene/camera/mapCamera";
import { pointer } from "../src/scene/input/hover";
import { floorAt, itemAt, personAt } from "../src/scene/input/pick";
import { plateHits } from "../src/scene/labels/hits";
import { both } from "../src/view/both";
import { cardSlots } from "../src/view/cards";
import { commands } from "../src/view/commands";
import { live, useEditor } from "../src/view/editor";
import { focusedPerson, focusedRoom } from "../src/view/focus";
import { bodies } from "../src/view/sampled";
import { project } from "../src/view/screen";
import { theOffice } from "../src/view/session";
import { office, setOffice } from "../src/view/store";

start();
setOffice({ boot: "gone" });
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App map />
  </StrictMode>,
);
Object.assign(window, {
  __try: { plateHits, cardSlots, cam, camera, pointer, both, commands, office, setOffice, project, bodies, theOffice, focusedPerson, focusedRoom, personAt, floorAt, itemAt, useEditor, live },
});
