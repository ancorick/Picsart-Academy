// @ts-nocheck
// The panels and buttons in dark glass (FEATURES.nightGlass), at any hour: the page's <html> gets the class "night"
// as it starts, and the stylesheet's ".night" rules give the panes their dark glass and pale words. (It was by the
// hour once, pale by day, but the pale glass was the old look: dark it stays.)
import { FEATURES } from "../config/features";

if (FEATURES.nightGlass) document.documentElement.classList.add("night");
