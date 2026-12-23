// The page's entry. The loading card is in the HTML and stands over everything meanwhile (ui/boot.ts takes it away).
import "./page"; // (first: where the services are, before any module asks)
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { start } from "./start";

const root = document.getElementById("root");
if (root) {
  const { map } = start();
  createRoot(root).render(
    <StrictMode>
      <App map={map} />
    </StrictMode>,
  );
}
