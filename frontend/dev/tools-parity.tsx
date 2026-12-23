// The visitors' page with the service of ?backend= known before the first module of it is run.
import { setPage } from "../src/config/backend";

setPage(window);
void import("../src/app/main");
