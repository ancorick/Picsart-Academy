// The map as visitors get it, without the panels: the page's own start, the canvas, the loading card.
import "../src/app/plainColours";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startMinute } from "../src/app/minute";
import { start } from "../src/app/start";
import { OfficeCanvas } from "../src/scene/OfficeCanvas";
import { camera } from "../src/scene/camera/mapCamera";
import { watchBoot } from "../src/ui/boot";
import { commands } from "../src/view/commands";
import { project, screen } from "../src/view/screen";
import { sessionNow } from "../src/view/session";
import { office, setOffice } from "../src/view/store";
import { both } from "../src/view/both";
import { intro } from "../src/view/intro";
import { frameStats } from "../src/view/frameStats";
import { loading } from "../src/view/loading";

const { map } = start();
if (!office().minute) startMinute();
createRoot(document.getElementById("root")!).render(<StrictMode>{map && <OfficeCanvas />}</StrictMode>);
watchBoot(() => commands.reveal());
Object.assign(window, { __f: { commands, camera, screen, project, office, setOffice, sessionNow, both, intro, frameStats, loading } });
