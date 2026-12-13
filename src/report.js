import { formatAge, hoursSince } from "./format.js";
import { isOverdueFor } from "./week.js";
import {
  DEFAULT_STATUS_LABEL,
  HIGH_PRIORITY_AGE_HOURS,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITY,
  PRIORITY_RANK,
  STATUS_LABEL,
  STATUS_RANK,
} from "./policy.js";

function statusLabel(status) {
  return Object.hasOwn(STATUS_LABEL, status)
    ? STATUS_LABEL[status]
    : DEFAULT_STATUS_LABEL;
}

function isHighPriority(impact, ageHours) {
  return impact === "high" || ageHours >= HIGH_PRIORITY_AGE_HOURS;
}

function isMediumPriority(impact, ageHours) {
  return impact === "medium" || ageHours >= MEDIUM_PRIORITY_AGE_HOURS;
}

function requestAge(request, nowText) {
  const ageHours = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }
  return ageHours;
}

function countRequests(requests, nowText) {
  const counts = {
    total: requests.length,
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
    overdue: 0,
  };

  for (const request of requests) {
    if (Object.hasOwn(STATUS_RANK, request.status)) {
      counts[request.status] += 1;
    }
    if (isOverdueFor(request.createdAt, nowText, request.status)) {
      counts.overdue += 1;
    }
  }

  return counts;
}

function assignPriority(impact, ageHours) {
  if (isHighPriority(impact, ageHours)) {
    return PRIORITY.HIGH;
  }
  if (isMediumPriority(impact, ageHours)) {
    return PRIORITY.MEDIUM;
  }
  return PRIORITY.LOW;
}

function toReportRow(request, nowText) {
  const ageHours = requestAge(request, nowText);
  const priority = assignPriority(request.impact, ageHours);
  return {
    id: request.id,
    priority,
    priorityRank: PRIORITY_RANK[priority],
    age: ageHours,
    status: request.status,
    title: request.title,
  };
}

function compareRows(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function formatSummary(counts) {
  return [
    "MAINTENANCE REPORT",
    `Total: ${counts.total}`,
    `Open: ${counts.open}`,
    `In progress: ${counts["in-progress"]}`,
    `Blocked: ${counts.blocked}`,
    `Review: ${counts.review}`,
    `Done: ${counts.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ];
}

function formatRow(row) {
  return [
    row.id,
    row.priority,
    statusLabel(row.status),
    formatAge(row.age),
    row.title,
  ].join(" | ");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const rows = requests.map((request) => toReportRow(request, nowText));
  const counts = countRequests(requests, nowText);
  rows.sort(compareRows);

  return [...formatSummary(counts), ...rows.map(formatRow)]
    .join("\n")
    .trimEnd();
}
