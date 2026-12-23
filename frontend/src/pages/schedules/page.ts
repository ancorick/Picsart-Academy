// The first import of main.tsx: where the services are must be known before any other module of the page is run.
import { setPage } from "../../config/backend";

setPage(window);
