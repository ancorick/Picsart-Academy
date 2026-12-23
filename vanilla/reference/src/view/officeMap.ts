// @ts-nocheck
// What the map (app.js) gives the scripts beside it: snow.js asks for a point of the shown floor to fall on and where
// on the screen a point over the floor is now; place.js (the links to a place, the panel of the lessons) for the
// lessons at the moment shown and for the camera to be taken to a room or a person; viewers.js (the others looking at
// the map) for the point of the floor under a point of the screen. app.js fills it in as it starts
// (setOfficeMap); until then, and if the map failed to start, it is null: those who use it look first.

/**
 * A lesson of the day shown, as the panel lists it.
 * @typedef {object} MapLesson
 * @property {string} room      the room's name on the map
 * @property {number} floor     1 or 2
 * @property {string} teacher
 * @property {string} group
 * @property {number} from      minutes of the day (Yerevan time)
 * @property {number} to
 * @property {{ expected: number | null, present: number | null } | null} [numbers]  the group's count, if kept
 */

/**
 * @typedef {object} OfficeMap
 * @property {() => ([number, number, 0 | 1 | 2] | null)} spot
 *   a random point [i, j, 0] of the shown floor's rooms; [i, j, 1]: of the first floor's part seen a storey down from
 *   the second; [i, j, 2]: of the other floor while both are shown at once (both.js); null: no floor yet
 * @property {(i: number, j: number, up?: number, where?: 0 | 1 | 2) => [number, number]} at
 *   where on the screen the point `up` pixels (the map's own) over the floor at (i, j) is now; where: as spot gave it
 * @property {(sx: number, sy: number) => ([number, number] | null)} under
 *   the point [i, j] of the shown floor under the point (sx, sy) of the screen now; null: no floor yet
 * @property {boolean} both     both floors shown at once (or parting, or coming together)
 * @property {number} floor     the floor shown: 1 or 2 (0: none yet)
 * @property {number} zoom      the camera's zoom
 * @property {() => boolean} ready                the map is up
 * @property {() => ({ at: Date, picked: boolean, minutes: number, list: MapLesson[] } | null)} lessons
 *   the day's lessons in the map's rooms at the moment shown (null: no schedule yet)
 * @property {(name: string) => boolean} goRoom     the camera to a room (false: no such room)
 * @property {(name: string) => boolean} goPerson   the camera to a person, kept in view (false: nobody by that name)
 */

/** @type {OfficeMap | null} */
export let officeMap = null;

/** @param {OfficeMap} map */
export function setOfficeMap(map) {
  officeMap = map;
}
