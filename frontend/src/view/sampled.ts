// Where everybody is in THIS frame: between the sim's last two steps, worked out once a frame by FrameDriver, before
// the camera follows anybody. People, names, bubbles, the way, picking and the camera's following all read these, never
// `person.now`: else a name swims over its head.
import { POSE, type Body, type OfficeSim } from "../sim/types";
import { bodyAt } from "../sim/walk";

/** By Person.uid. Grown, never shrunk; the objects stay the same ones. */
export const bodies: Body[] = [];

const body = (): Body => ({ floor: 1, i: 0, j: 0, z: 0, s: 0, way: 0, gone: 0, pose: POSE.out });

export function sampleBodies(sim: OfficeSim, alpha: number): void {
  const people = sim.people;
  for (let k = 0; k < people.length; k++) {
    const p = people[k]!;
    while (bodies.length <= p.uid) bodies.push(body());
    bodyAt(p, alpha, bodies[p.uid]!);
  }
}
