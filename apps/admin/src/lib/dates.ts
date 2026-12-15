import { TIME_ZONE } from "@maggies/core";

/** "Friday 12 December". Date-only strings are calendar days, so they are read in UTC. */
export const longDay = (date: Date | string, withWeekday = true) =>
	new Intl.DateTimeFormat("en-GB", {
		weekday: withWeekday ? "long" : undefined,
		day: "numeric",
		month: "long",
		timeZone: typeof date === "string" ? "UTC" : TIME_ZONE,
	}).format(typeof date === "string" ? new Date(`${date}T12:00:00Z`) : date);

export const monthName = (date: Date | string, timeZone = "UTC") =>
	new Intl.DateTimeFormat("en-GB", { month: "long", timeZone }).format(typeof date === "string" ? new Date(date) : date);
