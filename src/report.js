import { formatAge, hoursSince } from "./format.js";
import { isOverdueFor } from "./week.js";

const statusRank = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

function statusLabel(st) {
  if (st === "in-progress") {
    return "In progress";
  }
  if (st === "blocked") {
    return "Blocked";
  }
  if (st === "review") {
    return "Review";
  }
  if (st === "done") {
    return "Done";
  }
  return "Open";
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
    if (Object.hasOwn(statusRank, item.status)) {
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
    x = "HIGH";
  } else if (age >= 72) {
    x = "HIGH";
  } else if (impact === "medium" || age >= 24) {
    x = "MEDIUM";
  } else {
    x = "LOW";
  }
  return x;
}

function toReportRow(item, nowText) {
  const age = requestAge(item, nowText);
  const x = assignPriority(item.impact, age);
  return {
    id: item.id,
    priority: x,
    priorityRank: x === "HIGH" ? 3 : x === "MEDIUM" ? 2 : 1,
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
  return statusRank[left.status] - statusRank[right.status];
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
