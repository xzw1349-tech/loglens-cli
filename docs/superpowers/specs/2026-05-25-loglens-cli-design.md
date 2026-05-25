# LogLens CLI - Design

## Goal

Build a practical developer CLI that makes local logs easier to scan and share. The project should look like a useful personal tool, not a bounty or application automation utility.

## Scope

- Read log content from a file or stdin.
- Parse JSON, logfmt, and plain text records.
- Normalize level, timestamp, service, message, and duration fields.
- Produce text, Markdown, and JSON summaries.
- Include test coverage for parsers, analysis, and formatters.

## Architecture

- `parser`: converts raw lines into normalized records.
- `analyzer`: aggregates records into counts, clusters, and slow events.
- `formatters`: renders reports.
- `cli`: argument parsing and IO.

## Non-Goals

- No daemon.
- No external telemetry upload.
- No paid service integration.
- No real-time production monitoring claims.

## Verification

- `npm test`
- `npm run typecheck`
- `npm run build`
