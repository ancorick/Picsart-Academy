// @ts-nocheck
// What app.js shares with the modules beside it (paint.js, names.js, input.js, admin.js, lessons.js, ...): the map's
// state that all of them read and some change (the floor shown, the camera's shapes, the canvas's size, the moment
// picked, the schedule...), and app.js's own helpers they call. app.js keeps each where it was and shares it here as
// a getter (and a setter, for what a module changes): app.world is app.js's `world`, whoever reads or changes it.

/** @type {any} */
export const app = {};

/**
 * Shares app.js's names on `app`: name: () => value (read only), or name: [() => value, v => (value = v)].
 * @param {Record<string, (() => any) | [() => any, (v: any) => void]>} names
 */
export function share(names) {
  for (const [name, how] of Object.entries(names)) {
    const [get, set] = Array.isArray(how) ? how : [how, undefined];
    Object.defineProperty(app, name, {
      get,
      set:
        set ||
        (() => {
          throw new Error(`app.${name} is app.js's own: it is not changed from outside`);
        }),
      enumerable: true,
    });
  }
}
