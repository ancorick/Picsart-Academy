import "./page";
import "@fontsource/golos-text/400.css";
import "@fontsource/golos-text/600.css";
import "@fontsource/golos-text/700.css";
import { createRoot } from "react-dom/client";
import { SchedulesPage } from "./SchedulesPage";

const root = document.getElementById("root");
// (style.css is linked in the page itself, so that it is never seen without)
if (root) createRoot(root).render(<SchedulesPage asked={new URLSearchParams(location.search).get("date")} />);
