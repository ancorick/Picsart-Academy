// The "link" buttons: a phone gives the link to the system's Share (to whatever the person sends things with), everywhere
// else it is copied.
import { FEATURES } from "../config/features";

export const canShare = (): boolean =>
  FEATURES.appMode && matchMedia("(hover: none) and (pointer: coarse)").matches && typeof navigator.share === "function";

/** cancelled: the Share was shut without sending. failed: the link is still in the address bar */
export type Shared = "shared" | "cancelled" | "copied" | "failed";

export async function shareOrCopy(url: string, title = document.title): Promise<Shared> {
  if (canShare())
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return "cancelled";
      /* the Share would not open: copied, as on a computer */
    }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
