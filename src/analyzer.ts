import { parseLogLine } from "./parser.js";
import type { AnalysisReport, AnalyzeOptions, ErrorCluster, LogLevel, ParsedLogLine, SlowEvent } from "./types.js";

const LEVELS: LogLevel[] = ["trace", "debug", "info", "warn", "error", "fatal", "unknown"];

export function analyzeText(input: string, options: AnalyzeOptions = {}): AnalysisReport {
  const lines = input.split(/\r?\n/).filter((line) => line.trim().length > 0);
  return analyzeRecords(
    lines.map((line, index) => parseLogLine(line, index + 1)),
    options
  );
}

export function analyzeRecords(records: ParsedLogLine[], options: AnalyzeOptions = {}): AnalysisReport {
  const top = options.top ?? 5;
  const slowThresholdMs = options.slowThresholdMs ?? 1000;
  const levelCounts = Object.fromEntries(LEVELS.map((level) => [level, 0])) as Record<LogLevel, number>;
  const serviceCounts: Record<string, number> = {};
  const messageCounts = new Map<string, number>();
  const errorClusters = new Map<string, ErrorCluster>();
  const slowEvents: SlowEvent[] = [];
  const timestamps: string[] = [];

  for (const record of records) {
    levelCounts[record.level] += 1;
    if (record.service) {
      serviceCounts[record.service] = (serviceCounts[record.service] ?? 0) + 1;
    }
    if (record.timestamp) {
      timestamps.push(record.timestamp);
    }

    const messageKey = normalizeMessage(record.message);
    messageCounts.set(messageKey, (messageCounts.get(messageKey) ?? 0) + 1);

    if (record.level === "error" || record.level === "fatal") {
      const existing = errorClusters.get(messageKey);
      if (existing) {
        existing.count += 1;
        existing.lastLine = record.lineNumber;
      } else {
        errorClusters.set(messageKey, {
          fingerprint: messageKey,
          message: record.message,
          count: 1,
          firstLine: record.lineNumber,
          lastLine: record.lineNumber
        });
      }
    }

    if (record.durationMs !== undefined && record.durationMs >= slowThresholdMs) {
      slowEvents.push({
        lineNumber: record.lineNumber,
        durationMs: record.durationMs,
        message: record.message,
        ...(record.service ? { service: record.service } : {})
      });
    }
  }

  const sortedTimestamps = timestamps.sort();
  return {
    totalLines: records.length,
    parsedLines: records.length,
    levelCounts,
    serviceCounts: sortRecord(serviceCounts),
    topMessages: [...messageCounts.entries()]
      .sort((left, right) => right[1] - left[1])
      .slice(0, top)
      .map(([message, count]) => ({ message, count })),
    errorClusters: [...errorClusters.values()].sort((left, right) => right.count - left.count).slice(0, top),
    slowEvents: slowEvents.sort((left, right) => right.durationMs - left.durationMs).slice(0, top),
    ...(sortedTimestamps.length ? { timeRange: { start: sortedTimestamps[0]!, end: sortedTimestamps.at(-1)! } } : {})
  };
}

function normalizeMessage(message: string): string {
  return message
    .toLowerCase()
    .replace(/\b[0-9a-f]{8,}\b/g, "<id>")
    .replace(/\b\d+\b/g, "<n>")
    .replace(/\s+/g, " ")
    .trim();
}

function sortRecord(record: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(record).sort((left, right) => right[1] - left[1]));
}
