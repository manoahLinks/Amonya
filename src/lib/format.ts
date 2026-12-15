const LAGOS = "Africa/Lagos";

/** "Sunday 28 December at 9:00 pm" in Lagos time. */
export function formatDeadline(d: Date) {
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: LAGOS, weekday: "long", day: "numeric", month: "long" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: LAGOS, hour: "numeric", minute: "2-digit", hour12: true })
    .format(d)
    .replace(" ", " ");
  return `${day} at ${time}`;
}
