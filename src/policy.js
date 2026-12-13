// Business rules for the maintenance report, kept in one place.

/** A request this old (in hours) is HIGH priority regardless of impact. */
export const HIGH_PRIORITY_AGE_HOURS = 72;

/** A request this old (in hours) is at least MEDIUM priority. */
export const MEDIUM_PRIORITY_AGE_HOURS = 24;

/** An unfinished request this old (in hours) counts as overdue. */
export const OVERDUE_AGE_HOURS = 24;

export const PRIORITY = Object.freeze({
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
});

/** Higher rank sorts first in the report. */
export const PRIORITY_RANK = Object.freeze({
  [PRIORITY.HIGH]: 3,
  [PRIORITY.MEDIUM]: 2,
  [PRIORITY.LOW]: 1,
});

/** Workflow order; lower rank sorts first among equal priority and age. */
export const STATUS_RANK = Object.freeze({
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
});

export const STATUS_LABEL = Object.freeze({
  open: "Open",
  "in-progress": "In progress",
  blocked: "Blocked",
  review: "Review",
  done: "Done",
});

export const DEFAULT_STATUS_LABEL = STATUS_LABEL.open;
