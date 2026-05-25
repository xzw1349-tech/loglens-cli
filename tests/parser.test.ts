import { describe, expect, it } from "vitest";

import { normalizeLevel, parseLogLine } from "../src/parser.js";

describe("parseLogLine", () => {
  it("parses JSON logs", () => {
    const line = JSON.stringify({
      timestamp: "2026-05-25T09:00:00.000Z",
      level: "error",
      service: "api",
      message: "database timeout",
      duration_ms: 1200
    });

    expect(parseLogLine(line, 1)).toMatchObject({
      format: "json",
      level: "error",
      service: "api",
      message: "database timeout",
      durationMs: 1200
    });
  });

  it("parses logfmt logs", () => {
    const parsed = parseLogLine('time=2026-05-25T09:00:00.000Z level=warn service=worker msg="retry scheduled" duration=210ms', 2);

    expect(parsed).toMatchObject({
      format: "logfmt",
      level: "warn",
      service: "worker",
      message: "retry scheduled",
      durationMs: 210
    });
  });

  it("parses plain text logs", () => {
    const parsed = parseLogLine("2026-05-25T09:00:00.000Z ERROR worker failed to process job duration=2s", 3);

    expect(parsed.level).toBe("error");
    expect(parsed.service).toBe("worker");
    expect(parsed.message).toBe("failed to process job duration=2s");
    expect(parsed.durationMs).toBe(2000);
  });
});

describe("normalizeLevel", () => {
  it("normalizes common level variants", () => {
    expect(normalizeLevel("WARNING")).toBe("warn");
    expect(normalizeLevel("ERR")).toBe("error");
    expect(normalizeLevel("INFO")).toBe("info");
  });
});
