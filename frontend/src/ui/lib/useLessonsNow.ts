import { useMemo } from "react";
import type { FloorNo } from "../../config/types";
import { floorOfRooms, lessonsNow, type LessonsNow } from "../../sim/lessonsNow";
import { sessionNow } from "../../view/session";
import { useOffice } from "../../view/store";

/**
 * The lessons of the day shown in the map's rooms; null: the schedule has not come yet. Anew only when the schedule, the
 * moment, the minute, the numbers or a floor changes. first: whose a room's name on both floors is.
 */
export function useLessonsNow(first: FloorNo = 1): LessonsNow | null {
  const schedule = useOffice((s) => s.schedule),
    moment = useOffice((s) => s.moment),
    minute = useOffice((s) => s.minute),
    numbers = useOffice((s) => s.numbers),
    floorRev = useOffice((s) => s.floorRev);
  const floorOf = useMemo(() => {
    void floorRev; // (the session's floors change in place: this says when)
    const session = sessionNow();
    return session && floorOfRooms(session.floors, first);
  }, [floorRev, first]);
  return useMemo(() => {
    void minute; // (the page's clock: it says when "now" is to be asked again)
    return floorOf && lessonsNow(schedule, moment, new Date(), floorOf, numbers);
  }, [schedule, moment, minute, numbers, floorOf]);
}
