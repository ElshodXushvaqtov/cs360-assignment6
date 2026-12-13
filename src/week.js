import { elapsedHours } from "./dates.js";
import { OVERDUE_AGE_HOURS } from "./policy.js";

function isClosed(status) {
  return status === "done";
}

export function isOverdueFor(createdAt, nowText, status) {
  if (isClosed(status)) {
    return false;
  }

  // NaN (invalid date) compares false, so invalid dates are never overdue.
  return elapsedHours(createdAt, nowText) >= OVERDUE_AGE_HOURS;
}
