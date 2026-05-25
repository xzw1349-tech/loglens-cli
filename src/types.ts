export type LogLevel = "trace" | "debug" | "info" | "warn" | "error" | "fatal" | "unknown";

export interface ParsedLogLine {
  lineNumber: number;
  raw: string;
  format: "json" | "logfmt" | "plain";
  timestamp?: string;
  level: LogLevel;
  service?: string;
  message: string;
  durationMs?: number;
  fields: Record<string, string | number | boolean | null>;
}

export interface ErrorCluster {
  fingerprint: string;
  message: string;
  count: number;
  firstLine: number;
  lastLine: number;
}

export interface SlowEvent {
  lineNumber: number;
  service?: string;
  durationMs: number;
  message: string;
}

export interface AnalysisReport {
  totalLines: number;
  parsedLines: number;
  timeRange?: { start: string; end: string };
  levelCounts: Record<LogLevel, number>;
  serviceCounts: Record<string, number>;
  topMessages: Array<{ message: string; count: number }>;
  errorClusters: ErrorCluster[];
  slowEvents: SlowEvent[];
}

export interface AnalyzeOptions {
  top?: number;
  slowThresholdMs?: number;
}

export interface CliOptions extends AnalyzeOptions {
  file?: string;
  format: "text" | "markdown" | "json";
  color: boolean;
}
