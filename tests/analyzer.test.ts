import { describe, expect, it } from "vitest";

import { analyzeText } from "../src/analyzer.js";

describe("analyzeText", () => {
  it("aggregates levels, services, repeated errors, and slow events", () => {
    const report = analyzeText(
      [
        'time=2026-05-25T09:00:00.000Z level=error service=api msg="database timeout" duration_ms=1200',
        '{"timestamp":"2026-05-25T09:00:01.000Z","level":"error","service":"api","message":"database timeout","duration_ms":1800}',
        "2026-05-25T09:00:02.000Z INFO web rendered duration=44ms"
      ].join("\n")
    );

    expect(report.totalLines).toBe(3);
    expect(report.levelCounts.error).toBe(2);
    expect(report.serviceCounts.api).toBe(2);
    expect(report.errorClusters[0]).toMatchObject({ count: 2, message: "database timeout" });
    expect(report.slowEvents).toHaveLength(2);
  });
});
