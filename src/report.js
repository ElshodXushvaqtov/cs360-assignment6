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

function statusLabel(st) {
  return Object.hasOwn(STATUS_LABEL, st) ? STATUS_LABEL[st] : DEFAULT_STATUS_LABEL;
}

function requestAge(item, nowText) {
  const age = hoursSince(item.createdAt, nowText);
  if (Number.isNaN(age)) {
    throw new Error(`Invalid date in request ${item.id}`);
  }
  return age;
}

function countRequests(requests, nowText) {
  const counts = {
    n: requests.length,
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
    overdue: 0,
  };

  for (const item of requests) {
    if (Object.hasOwn(STATUS_RANK, item.status)) {
      counts[item.status] += 1;
    }
    if (isOverdueFor(item.createdAt, nowText, item.status)) {
      counts.overdue += 1;
    }
  }

  return counts;
}

function assignPriority(impact, age) {
  let x;
  if (impact === "high") {
    x = PRIORITY.HIGH;
  } else if (age >= HIGH_PRIORITY_AGE_HOURS) {
    x = PRIORITY.HIGH;
  } else if (impact === "medium" || age >= MEDIUM_PRIORITY_AGE_HOURS) {
    x = PRIORITY.MEDIUM;
  } else {
    x = PRIORITY.LOW;
  }
  return x;
}

function toReportRow(item, nowText) {
  const age = requestAge(item, nowText);
  const x = assignPriority(item.impact, age);
  return {
    id: item.id,
    priority: x,
    priorityRank: PRIORITY_RANK[x],
    age,
    status: item.status,
    title: item.title,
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
    `Total: ${counts.n}`,
    `Open: ${counts.open}`,
    `In progress: ${counts["in-progress"]}`,
    `Blocked: ${counts.blocked}`,
    `Review: ${counts.review}`,
    `Done: ${counts.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ];
}

function formatRow(item) {
  return [
    item.id,
    item.priority,
    statusLabel(item.status),
    formatAge(item.age),
    item.title,
  ].join(" | ");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const d = requests.map((item) => toReportRow(item, nowText));
  const counts = countRequests(requests, nowText);
  d.sort(compareRows);

  return [...formatSummary(counts), ...d.map(formatRow)].join("\n").trimEnd();
}
