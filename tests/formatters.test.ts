import { describe, expect, it } from "vitest";

import { analyzeText } from "../src/analyzer.js";
import { formatMarkdown, formatReport, formatText } from "../src/formatters.js";

const report = analyzeText(
  [
    'time=2026-05-25T09:00:00.000Z level=error service=api msg="database timeout" duration_ms=1200',
    "2026-05-25T09:00:02.000Z INFO web rendered duration=44ms"
  ].join("\n")
);

describe("formatters", () => {
  it("renders text reports", () => {
    expect(formatText(report, false)).toContain("LogLens report");
    expect(formatText(report, false)).toContain("database timeout");
  });

  it("renders markdown reports", () => {
    expect(formatMarkdown(report)).toContain("# LogLens Report");
    expect(formatMarkdown(report)).toContain("## Repeated Errors");
  });

  it("renders JSON reports", () => {
    expect(JSON.parse(formatReport(report, "json"))).toMatchObject({ totalLines: 2 });
  });
});
