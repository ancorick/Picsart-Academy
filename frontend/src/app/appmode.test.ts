import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { appTags } from "./appmode";

describe("the head's tags of the app", () => {
  const tags = appTags("http://h/office/");

  it("points at files there are", () => {
    const files = tags.flatMap((t) => t.attrs["href"] ?? []);
    expect(files.length).toBe(4);
    for (const f of files) {
      expect(f.startsWith("http://h/office/")).toBe(true);
      expect(existsSync(`public/${f.slice("http://h/office/".length)}`), f).toBe(true);
    }
  });
  it("colours the bars as the manifest does", () => {
    const manifest = JSON.parse(readFileSync("public/manifest.json", "utf8")) as { theme_color: string };
    expect(tags.find((t) => t.attrs["name"] === "theme-color")?.attrs["content"]).toBe(manifest.theme_color);
  });
  it("tells the two icons apart, so that a page with one of them gets the other", () => {
    const icons = tags.filter((t) => t.attrs["rel"] === "icon").map((t) => t.is);
    expect(icons).toEqual(['link[rel="icon"][type="image/png"]', 'link[rel="icon"][type="image/svg+xml"]']);
  });
});
