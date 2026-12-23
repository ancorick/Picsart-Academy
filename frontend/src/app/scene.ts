// The map's chunk: three.js and everything drawn with it. Asked for by app/App.tsx, never imported by a name.
// The first line is first for a reason: colours are plain sRGB numbers, and that has to be said before any module of the
// scene makes one.
import "./plainColours";
export { OfficeCanvas } from "../scene/OfficeCanvas";
