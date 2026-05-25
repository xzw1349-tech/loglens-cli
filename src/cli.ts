#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import process from "node:process";

import { analyzeText } from "./analyzer.js";
import { formatReport } from "./formatters.js";
import type { AnalyzeOptions, CliOptions } from "./types.js";

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const input = options.file ? await readFile(options.file, "utf8") : await readStdin();
  const analyzeOptions: AnalyzeOptions = {
    ...(options.top !== undefined ? { top: options.top } : {}),
    ...(options.slowThresholdMs !== undefined ? { slowThresholdMs: options.slowThresholdMs } : {})
  };
  const report = analyzeText(input, analyzeOptions);
  console.log(formatReport(report, options.format, options.color));
}

export function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    format: "text",
    color: true,
    top: 5,
    slowThresholdMs: 1000
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg) {
      continue;
    }
    if (arg === "--format") {
      const format = args[index + 1];
      if (format !== "text" && format !== "markdown" && format !== "json") {
        throw new Error("--format must be text, markdown, or json");
      }
      options.format = format;
      index += 1;
    } else if (arg === "--top") {
      options.top = parsePositiveNumber(args[index + 1], "--top");
      index += 1;
    } else if (arg === "--slow") {
      options.slowThresholdMs = parsePositiveNumber(args[index + 1], "--slow");
      index += 1;
    } else if (arg === "--no-color") {
      options.color = false;
    } else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    } else if (!arg.startsWith("-") && !options.file) {
      options.file = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function parsePositiveNumber(value: string | undefined, flag: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${flag} must be a positive number`);
  }
  return parsed;
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

function printHelp(): void {
  console.log(`LogLens CLI

Usage:
  loglens <file> [--format text|markdown|json] [--top 5] [--slow 1000] [--no-color]
  cat app.log | loglens --format markdown
`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
