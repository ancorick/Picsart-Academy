// @ts-nocheck
// The makers of shapes (office/shapes.ts, office/tables.ts) and of floors (office/floor.ts), given the scene's canvas,
// camera and pictures.
import { M, WALL_H, BACK_H } from "../office/storeys";
import { createShapes } from "../office/shapes";
import { createTables } from "../office/tables";
import { createFloorBuilder } from "../office/floor";
import { PIECE } from "../office/walls";
import { stage } from "./stage";
import { GRAIN } from "./paint";
import { exactTurn } from "./turnview";
import { img } from "./pictures";

export const { pathOf, grow, linkWalls, glassEnds, boxShape, ellipsePath, spriteShape, padlock, solidShape } =
  createShapes({
    M,
    WALL_H,
    BACK_H,
    get GRAIN() {
      return GRAIN;
    },
    cam: stage.cam,
    get ctx() {
      return stage.screen.ctx;
    },
    img: (...a) => img(...a),
    tableShape: s => tableShape(s),
    lowerMode: () => stage.lowerMode,
    exactTurn: () => exactTurn,
  });
export const { tablePieces, tableShape, shapesOf } = createTables({ M, PIECE, boxShape });
export const buildFloor = createFloorBuilder({ glassEnds, linkWalls, padlock, shapesOf, tablePieces });
