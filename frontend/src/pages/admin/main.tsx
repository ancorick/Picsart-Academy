// "Управление": the office's management page. The people, the groups' numbers and students, the attendance, the accounts
// (an admin), one's own groups (a teacher). Stands alone: nothing of the map gets here.
import "./page";
import { createRoot } from "react-dom/client";
import { AdminPage } from "./AdminPage";
import { start } from "./session";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<AdminPage />);
  void start();
}
