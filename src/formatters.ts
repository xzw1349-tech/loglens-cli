import type { AnalysisReport, LogLevel } from "./types.js";

const DISPLAY_LEVELS: LogLevel[] = ["fatal", "error", "warn", "info", "debug", "trace", "unknown"];

export function formatReport(report: AnalysisReport, format: "text" | "markdown" | "json", color = true): string {
  if (format === "json") {
    return JSON.stringify(report, null, 2);
  }
  if (format === "markdown") {
    return formatMarkdown(report);
  }
  return formatText(report, color);
}

export function formatText(report: AnalysisReport, color = true): string {
  const levelSummary = DISPLAY_LEVELS.filter((level) => report.levelCounts[level] > 0)
    .map((level) => `${level}=${report.levelCounts[level]}`)
    .join(" ");
  const services = Object.entries(report.serviceCounts)
    .slice(0, 5)
    .map(([service, count]) => `${service}(${count})`)
    .join(", ");
  const lines = [
    colorize("LogLens report", "bold", color),
    `Lines: ${report.totalLines}`,
    report.timeRange ? `Time range: ${report.timeRange.start} -> ${report.timeRange.end}` : undefined,
    `Levels: ${levelSummary || "none"}`,
    `Top services: ${services || "none"}`
  ].filter(Boolean) as string[];

  lines.push("Repeated errors:");
  if (report.errorClusters.length === 0) {
    lines.push("- none");
  } else {
    lines.push(...report.errorClusters.map((cluster) => `- ${cluster.message} [${cluster.count}] lines ${cluster.firstLine}-${cluster.lastLine}`));
  }

  lines.push("Slow events:");
  if (report.slowEvents.length === 0) {
    lines.push("- none");
  } else {
    lines.push(...report.slowEvents.map((event) => `- line ${event.lineNumber} ${event.service ?? "unknown"} ${event.durationMs}ms ${event.message}`));
  }

  return lines.join("\n");
}

export function formatMarkdown(report: AnalysisReport): string {
  const levels = DISPLAY_LEVELS.filter((level) => report.levelCounts[level] > 0)
    .map((level) => `- \`${level}\`: ${report.levelCounts[level]}`)
    .join("\n");
  const services = Object.entries(report.serviceCounts)
    .slice(0, 10)
    .map(([service, count]) => `- \`${service}\`: ${count}`)
    .join("\n");
  const errors = report.errorClusters.map((cluster) => `- ${cluster.message} (${cluster.count}x, lines ${cluster.firstLine}-${cluster.lastLine})`).join("\n");
  const slow = report.slowEvents.map((event) => `- line ${event.lineNumber}: ${event.durationMs}ms ${event.service ?? "unknown"} - ${event.message}`).join("\n");

  return [
    "# LogLens Report",
    "",
    `- Lines: ${report.totalLines}`,
    report.timeRange ? `- Time range: ${report.timeRange.start} -> ${report.timeRange.end}` : undefined,
    "",
    "## Levels",
    levels || "- none",
    "",
    "## Services",
    services || "- none",
    "",
    "## Repeated Errors",
    errors || "- none",
    "",
    "## Slow Events",
    slow || "- none"
  ]
    .filter((line) => line !== undefined)
    .join("\n");
}

function colorize(value: string, style: "bold", enabled: boolean): string {
  if (!enabled || style !== "bold") {
    return value;
  }
  return `\u001b[1m${value}\u001b[0m`;
}
