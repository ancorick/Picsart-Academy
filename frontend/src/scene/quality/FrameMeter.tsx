// Measures the frames (view/frameStats.ts) and lets Auto choose the level by them. It measures the work on a frame, from
// its beginning to its last draw call, not only how often frames come: a screen's own rate says nothing of a device.
import { addAfterEffect, addEffect, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { bothShown, both } from "../../view/both";
import { frameStats } from "../../view/frameStats";
import { isAuto, setAutoQuality } from "../../view/quality";
import { screen } from "../../view/screen";
import { adminOpen, office } from "../../view/store";
import { keeper } from "../picture/FrameKeeper";
import { autoBreak, autoStep, createAutoState } from "./auto";
import { GpuTimer } from "./gpuTimer";

/** Auto goes by averages of so long, not by single frames */
const WINDOW_MS = 500,
  /** longer from frame to frame: the page was hidden or stood still, that is no slow frame */
  GAP_MS = 250,
  /** the first moments are not the map's usual pace: from when the loading card goes */
  FIRST_MS = 3500;

/** Frames that say nothing of the usual ones: the map turns, changes its floor, shows both, is edited. */
const unusual = (): boolean =>
  office().boot === "on" || adminOpen(office()) || screen.a !== screen.aTo || bothShown(both) || keeper.going;

/** restores: how many times the lost context came back; its timer is made anew then. */
export function FrameMeter({ restores }: { restores: number }): null {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const gpu = GpuTimer.create(gl.getContext());
    let auto = createAutoState(),
      wasAuto = false,
      frameStart = 0,
      openAt = -1,
      windowMs = 0,
      intervals = 0,
      cpuSum = 0,
      cpuFrames = 0,
      /** a frame of this window was not a usual one */
      odd = false;

    const newWindow = (): void => {
      windowMs = intervals = cpuSum = cpuFrames = 0;
      odd = false;
      if (gpu) gpu.sumMs = gpu.count = 0;
    };
    const closeWindow = (): void => {
      const gpuMs = gpu && gpu.count > 0 ? gpu.sumMs / gpu.count : null,
        intervalMs = windowMs / intervals,
        cpuMs = cpuSum / cpuFrames,
        workMs = Math.max(cpuMs, gpuMs ?? 0);
      frameStats.fps = 1000 / intervalMs;
      frameStats.intervalMs = intervalMs;
      frameStats.cpuMs = cpuMs;
      frameStats.gpuMs = gpuMs;
      frameStats.workMs = workMs;
      if (isAuto() !== wasAuto) {
        wasAuto = !wasAuto;
        auto = createAutoState();
      }
      if (odd) autoBreak(auto);
      else if (wasAuto) setAutoQuality(autoStep(auto, office().quality, { workMs, intervalMs, gpuTimed: gpuMs !== null }, windowMs));
      newWindow();
    };

    const stopBefore = addEffect(() => {
      const now = performance.now(),
        interval = now - frameStart;
      frameStart = now;
      if (interval > GAP_MS) {
        newWindow();
        autoBreak(auto);
      } else {
        windowMs += interval;
        intervals++;
      }
      if (openAt < 0 && office().boot !== "on") openAt = now;
      odd ||= unusual() || now - openAt < FIRST_MS;
      gpu?.begin();
    });
    const stopAfter = addAfterEffect(() => {
      gpu?.end();
      cpuSum += performance.now() - frameStart;
      cpuFrames++;
      frameStats.totalFrames++;
      if (windowMs >= WINDOW_MS) closeWindow();
    });
    return () => {
      stopBefore();
      stopAfter();
      gpu?.dispose();
    };
  }, [gl, restores]);
  return null;
}
