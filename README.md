# Stellar Leak Check

**[Install MCP in Cursor or VS Code](https://stellar-privacy-scanner.vercel.app/mcp)** · Open on desktop and confirm in the editor. Codex, Claude Desktop and manual configurations are available on the same page.

- **Full local tools** run via npx with Node 22.12+ or 24. The link downloads project commit `21d8a5b8f31258f2f0237d528f9b788020f2f577` from GitHub. The first launch needs network access for the package and its dependencies. Your AI provider may retain prompts. Use synthetic inputs only.
- **Hosted demo** uses the [Streamable HTTP endpoint](https://stellar-privacy-scanner.vercel.app/api/mcp) with POST. Only `demo_payment` is exposed. A scenario name selects a fixed example generated at build time. No real input data is needed. A browser GET to the endpoint returns 405 by design.
- After installation ask the assistant to run the withdrawal demo. Expect two flagged records and zero findings on the reduced copy. The website test checks the public endpoint independently of the editor.

[Try the demo](https://stellar-privacy-scanner.vercel.app/) · Formerly Stellar Privacy Scanner · MIT

Trace synthetic payment fields through your own test outputs. The demo plants a fictional bank identifier and a payment memo in a checkout flow. One appears in analytics under a generic key, the other in a Base64 string. Select **Create & check a cleaner copy** to rescan a reduced copy. The app runs in your browser and sends no scan requests.

## Use your own test

1. Choose **My data**. Optionally generate synthetic fields in Advanced settings. Copy the fake fields from the instruction panel into your **mock** customer and payment test. These labels are deliberately fake and may fail production validation.
2. Keep that run ID. Import only the sanitized test output that should exclude those fields. Expand Advanced settings to choose JSON / HAR or Text log. If useful, enter one exact hostname for your own app.
3. Run the scan. Compare the first reported location for each rule with what that destination needs. Change logging or analytics upstream and rerun. Reports omit input values and unknown field names.

## JavaScript and TypeScript SDK

[Download the SDK archive](https://stellar-privacy-scanner.vercel.app/stellar-leak-check-0.5.0.tgz) or build it from this checkout with `npm pack`. Install with `npm install ./stellar-leak-check-0.5.0.tgz`. This is a local package, not a registry release.

```js
const { checkPrivacy, reducedCopy, assertPrivate } = require('stellar-leak-check');
const events = [{event:'payment_completed', currency:'USDC', memo:'demo'}];
console.log(checkPrivacy(events).findings);
const copy = reducedCopy(events);
assertPrivate(copy.data); // Throws on findings, with a value-free error.report.
```

Use plain JSON event objects. For strings, checkPrivacy detects JSON, JSON Lines or text logs. Specify format explicitly in automated tests to reject unexpected formats. Scan files and fixtures only with permission. The smaller copy can lose important fields. Review it before changing analytics. It never edits the source.

## Local build and CLI

Use Node 22.12+ or Node 24. Run these commands in a checkout.

    npm ci
    npm test
    npm run build
    node scan.js --generate
    node mock.js leaky > /tmp/events.json
    node scan.js /tmp/events.json 012345abcdef
    node mock.js clean > /tmp/events.json
    node scan.js /tmp/events.json 012345abcdef

Open index.html for the standalone browser build. The mock uses a fixed run ID to make results reproducible. The first check exits 1, the second 0. Invalid input exits 2. The included GitHub workflow checks both. For a fresh run use the generated fields in your test, then run `node scan.js FILE RUN_ID OWN_HOST` (last two arguments optional). Use .txt or .log for text. All findings fail the check, including heuristic hits. No live traffic is captured.

## Reproduce the regression comparison

    node benchmark.js
    git show a93ef78:scan.js > /tmp/legacy.cjs
    node benchmark.js /tmp/legacy.cjs

In a full clone, compare against the original scanner. Four markers × four representations × four wrappers give 64 positive examples. Nine benign strings × four wrappers give 36 controls. Any flagged positive counts as a hit for both versions. The original flagged 8 positives. This version identified the correct planted field for all 64. Both flagged zero controls. These are narrow regression examples built for the supported formats, not an estimate of real-world accuracy.

## Scope and limitations

- JSON objects, event arrays, outgoing HAR requests, one nonempty log line per record. Max 2 million characters, 5,000 records, 60 nesting levels. UI file cap 2 MB and first 100 findings shown. Unknown field names use one-based positions. Array indexes start at zero.
- Exact values, URL escapes, standalone standard Base64 and lowercase hex representations. No decoding of whole encoded envelopes, XDR, tokens or binary traffic. No real SEP authentication or deposit flow. No account generation.
- Selected SEP-9 field names plus heuristic checks. The Stellar SDK checks G, M, C and S checksums. Invalid shapes can remain pattern warnings. A valid checksum establishes neither account existence nor ownership.
- Host labels distinguish a configured hostname, three named Stellar endpoints and other or unclassified hosts. They never suppress results. A match may be expected. No matches cannot certify privacy.
- Test only with synthetic inputs. Never upload real customer records, credentials or production traces. The generator and mock print synthetic data. The scanner reports only categories, locations and advice. Do not commit personal test files.

The source is MIT licensed. Dependencies retain their own licenses. Independent project, unaffiliated with the Stellar Development Foundation.

## Version 0.5 · Compare and automate

Choose Withdrawal, Onboarding or Transfer. These are simulated analytics records, with no SEP authentication or actual payments. **Create & check a cleaner copy** builds a separate JSON array with recognized event names and selected currency, network and status values. Unrecognized names become “activity”. It deliberately discards other information, so review the data loss before adopting the example. No input is modified. Comparison is available for JSON and JSON Lines events only.

Critical means a possible secret. High means an exact synthetic match, a customer identifier or a selected SEP field. Review covers the remaining heuristics. Priorities help sort a report. They are not compliance scores or evidence that a real security incident occurred.

Use `node scan.js --sarif events.json 012345abcdef` for SARIF 2.1.0 output. Logical locations point to test records, without source filenames or raw values. SARIF viewers that require physical source locations may not display these findings.

### Run the composite action on Linux

After checking out your code, add this step to a GitHub workflow. Replace the example file with an export from your own test. Use the ID that generated the markers or omit run-id for pattern checks. Pin a reviewed commit for production.

```yaml
- uses: Shaheeed8383/stellar-privacy-scanner@main
  id: privacy
  with:
    file: clean.json
    run-id: '012345abcdef'
    own-host: checkout.example.org
```

The action installs locked dependencies in a temporary folder, checks one local workspace file and exposes a temporary SARIF file path as `steps.privacy.outputs.report`. A subsequent step with `if: always()` can read the report if present. No report is uploaded automatically. Invalid input and potential disclosures both fail the step.

## Optional local MCP server

[Setup and examples](mcp/README.md). Ask a compatible assistant to run the withdrawal demo, review synthetic event records, or compare a reduced copy. The server has no file-reading tools and runs over stdio. Never submit real secrets or customer data to an AI client.

## What to do after a scan

1. Read **What to do next**. Possible secrets take priority. Expand **Why this matters and how to fix it** to see what to change and how to retest. Keep required fields in the authorized payment flow.
2. Update your analytics or log builder. A reduced preview alone does not change your application.
3. Run the same fictional flow and choose **Check a fresh export** in My data. This compares counts and categories against the open report using the same marker ID and hostname. Only the original report remains in the editor. Import the new file separately for its detailed findings.

A missing category can reflect missing test coverage. Confirm all expected events were recorded. If real credentials were exposed, follow the appropriate incident response process even if later scans are clean.

SDK and JSON reports include `nextSteps` and `findings[].guidance` with `why`, `change` and `verify`. These instructions come from fixed rules. They never quote input values.
