// Can the map be drawn here at all? Asked before its chunk is loaded.

/** A canvas thrown away: WebGL 2 is given or not. */
export function hasWebgl2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    // (browsers keep a few contexts only: this one is given back at once, not when it is collected)
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}
