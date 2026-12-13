import { elapsedHours } from "./dates.js";

export function hoursSince(createdAt, nowText) {
  return elapsedHours(createdAt, nowText);
}

export function formatAge(hours) {
  return `${hours}h`;
}
