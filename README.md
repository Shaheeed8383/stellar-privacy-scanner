# Stellar Leak Check

[Try the demo](https://stellar-privacy-scanner.vercel.app/) · Formerly Stellar Privacy Scanner · MIT

Trace synthetic payment fields through your own test outputs. The demo plants a fictional bank identifier and a payment memo in a checkout flow. One appears in analytics under a generic key, the other in a Base64 string. Select **Try cleaned events** to see the same check pass without sensitive fields. The app runs in your browser and sends no scan requests.

## Use your own test

1. Generate a run. Copy the fake fields from the instruction panel into your **mock** customer and payment test. These labels are deliberately fake and may fail production validation.
2. Keep that run ID. Import only the sanitized test output that should exclude those fields. Choose JSON / HAR or Text log. If useful, enter one exact hostname for your own app.
3. Run the scan. Compare the first reported location for each rule with what that destination needs. Change logging or analytics upstream and rerun. Reports omit input values and unknown field names.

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
