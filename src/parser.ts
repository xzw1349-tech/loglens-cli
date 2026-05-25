import type { LogLevel, ParsedLogLine } from "./types.js";

const LEVELS = new Set<LogLevel>(["trace", "debug", "info", "warn", "error", "fatal"]);
const ISO_DATE_PATTERN = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/;

export function parseLogLine(raw: string, lineNumber: number): ParsedLogLine {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    const parsed = parseJsonLog(trimmed, lineNumber);
    if (parsed) {
      return parsed;
    }
  }

  const logfmt = parseLogfmtLog(trimmed, lineNumber);
  if (logfmt) {
    return logfmt;
  }

  return parsePlainLog(trimmed, lineNumber);
}

export function normalizeLevel(value: unknown): LogLevel {
  if (typeof value !== "string") {
    return "unknown";
  }
  const normalized = value.toLowerCase();
  if (normalized === "warning") {
    return "warn";
  }
  if (normalized === "err") {
    return "error";
  }
  return LEVELS.has(normalized as LogLevel) ? (normalized as LogLevel) : "unknown";
}

function parseJsonLog(raw: string, lineNumber: number): ParsedLogLine | null {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const fields = normalizeFields(parsed);
    const message = stringField(parsed, ["message", "msg", "event"]) ?? raw;
    const timestamp = stringField(parsed, ["timestamp", "time", "@timestamp", "ts"]);
    const service = stringField(parsed, ["service", "service_name", "app", "component"]);
    const level = normalizeLevel(parsed.level ?? parsed.severity);
    const durationMs = durationField(parsed);

    return {
      lineNumber,
      raw,
      format: "json",
      level,
      message,
      fields,
      ...(timestamp ? { timestamp } : {}),
      ...(service ? { service } : {}),
      ...(durationMs !== undefined ? { durationMs } : {})
    };
  } catch {
    return null;
  }
}

function parseLogfmtLog(raw: string, lineNumber: number): ParsedLogLine | null {
  const pairs = [...raw.matchAll(/(?:^|\s)([A-Za-z_][\w.-]*)=("[^"]*"|\S+)/g)];
  if (pairs.length < 2) {
    return null;
  }

  const fields: Record<string, string | number | boolean | null> = {};
  for (const pair of pairs) {
    const key = pair[1];
    const rawValue = pair[2];
    if (!key || !rawValue) {
      continue;
    }
    fields[key] = coerceValue(rawValue.replace(/^"|"$/g, ""));
  }

  const message = stringValue(fields.msg) ?? stringValue(fields.message) ?? raw;
  const timestamp = stringValue(fields.time) ?? stringValue(fields.timestamp) ?? raw.match(ISO_DATE_PATTERN)?.[0];
  const service = stringValue(fields.service) ?? stringValue(fields.app);
  const durationMs = parseDuration(fields.duration_ms ?? fields.latency_ms ?? fields.duration);

  return {
    lineNumber,
    raw,
    format: "logfmt",
    level: normalizeLevel(fields.level),
    message,
    fields,
    ...(timestamp ? { timestamp } : {}),
    ...(service ? { service } : {}),
    ...(durationMs !== undefined ? { durationMs } : {})
  };
}

function parsePlainLog(raw: string, lineNumber: number): ParsedLogLine {
  const timestamp = raw.match(ISO_DATE_PATTERN)?.[0];
  const withoutTimestamp = raw.replace(ISO_DATE_PATTERN, "").trim();
  const levelMatch = withoutTimestamp.match(/\b(trace|debug|info|warn|warning|error|err|fatal)\b/i);
  const durationMs = parseDuration(raw.match(/\b(?:duration|latency|took)[=: ](\d+(?:\.\d+)?)(ms|s)?\b/i)?.[0]);
  const afterLevel = levelMatch ? withoutTimestamp.slice((levelMatch.index ?? 0) + levelMatch[0].length).trim() : withoutTimestamp;
  const serviceAndMessage = afterLevel.match(/^([A-Za-z][\w.-]+)\s+(.+)$/);
  const service = serviceAndMessage?.[1];
  const message = serviceAndMessage?.[2] ?? afterLevel;

  return {
    lineNumber,
    raw,
    format: "plain",
    level: normalizeLevel(levelMatch?.[1]),
    message: message || raw,
    fields: {},
    ...(timestamp ? { timestamp } : {}),
    ...(service ? { service } : {}),
    ...(durationMs !== undefined ? { durationMs } : {})
  };
}

function normalizeFields(fields: Record<string, unknown>): Record<string, string | number | boolean | null> {
  return Object.fromEntries(
    Object.entries(fields).filter((entry): entry is [string, string | number | boolean | null] => {
      const value = entry[1];
      return ["string", "number", "boolean"].includes(typeof value) || value === null;
    })
  );
}

function stringField(fields: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = fields[key];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return undefined;
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function durationField(fields: Record<string, unknown>): number | undefined {
  return parseDuration(fields.duration_ms ?? fields.latency_ms ?? fields.duration ?? fields.elapsed_ms);
}

function parseDuration(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value !== "string") {
    return undefined;
  }

  const match = value.match(/(\d+(?:\.\d+)?)(ms|s)?/i);
  if (!match?.[1]) {
    return undefined;
  }
  const amount = Number.parseFloat(match[1]);
  if (!Number.isFinite(amount)) {
    return undefined;
  }
  return match[2]?.toLowerCase() === "s" ? amount * 1000 : amount;
}

function coerceValue(value: string): string | number | boolean | null {
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  if (value === "null") {
    return null;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) && value.trim() !== "" ? numeric : value;
}
