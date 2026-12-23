// The frames' numbers: a plain object. Written by scene/quality/FrameMeter once in half a second (stepMs by
// scene/FrameDriver), read on a timer by the ?perf plate and window.__office.stats().
export const frameStats = {
  /** frames drawn since the page opened */
  totalFrames: 0,
  /** the averages of the last window */
  fps: 0,
  intervalMs: 0,
  /** the page's own work on a frame: all of useFrame and the calls to the graphics card */
  cpuMs: 0,
  /** the graphics card's time; null: the browser does not tell it */
  gpuMs: null as number | null,
  /** the longer of the two: Auto goes by it */
  workMs: 0,
  /** the last step of life */
  stepMs: 0,
};
