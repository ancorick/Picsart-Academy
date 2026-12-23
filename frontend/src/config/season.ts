// The New Year's look: snow falling onto the office's floor, from the 1st of December to the 15th of January.

/** `false` turns it off for good. For one visit: ?snow=1 / ?snow=0 in the address. */
export const NEW_YEAR: boolean = true;

/** By the visitor's own calendar, not Yerevan's; both days included. */
export function inSeason(date: Date): boolean {
  const month = date.getMonth() + 1,
    day = date.getDate();
  return month === 12 || (month === 1 && day <= 15);
}
/**
 * Does it snow? Asked once, as the page opens. `asked`: the value of ?snow= (null: not given; anything but "0" and "1"
 * counts as not given); `calm`: the visitor asked for less motion. The order of the questions is part of the answer:
 * the low quality has no snow whatever is asked, and ?snow=1 goes over the season, NEW_YEAR and less motion.
 */
export function snowWanted(asked: string | null, calm: boolean, quality: "high" | "medium" | "low", today: Date): boolean {
  if (asked === "0" || quality === "low") return false;
  if (asked === "1") return true;
  return NEW_YEAR && inSeason(today) && !calm;
}
