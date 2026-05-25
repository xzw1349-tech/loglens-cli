# LogLens CLI

LogLens is a small command-line tool for turning messy local logs into readable incident notes.

It is meant for developers who want a quick summary before opening a heavier observability stack: counts by level, top services, repeated error patterns, slow events, and Markdown-ready reports.

## Features

- Parses JSON logs, logfmt logs, and plain text logs.
- Detects timestamps, services, levels, messages, and durations.
- Groups repeated errors into lightweight clusters.
- Outputs terminal text, Markdown, or JSON.
- Reads from a file or stdin.
- Includes deterministic unit tests and sample logs.

## Usage

```powershell
npm install
npm test
npm run build
node .\dist\cli.js .\examples\app.log
node .\dist\cli.js .\examples\app.log --format markdown --top 3
Get-Content .\examples\app.log | node .\dist\cli.js --format json
```

## Example

```text
LogLens report
Lines: 10
Levels: error=2 warn=2 info=5 debug=1
Top services: api(5), worker(2), web(2)
Repeated errors:
- database timeout [2]
Slow events:
- line 5 api 1840ms database timeout
```

## Design Notes

LogLens deliberately avoids external services and log ingestion. It works on local files and produces portable summaries that can be pasted into issue comments, runbooks, or postmortems.

## License

MIT
