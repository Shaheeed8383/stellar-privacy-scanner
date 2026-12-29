# Stellar Leak Check for MCP clients

Use this optional local server to review **fictional** payment examples in an AI editor. It accepts inline data over standard input/output. It has no file access tools, URL fetcher, wallet connection or write operations. It does not install itself in your editor. The MCP client or language model can still transmit or retain prompts, arguments and results. Keep real customer records and credentials out of chat.

## Setup

Clone this repository or extract the full source archive. From the repository root, use Node 22.12+ or 24.

```sh
npm ci
npm ci --prefix mcp --ignore-scripts
npm test --prefix mcp
```

To register with Codex CLI from that folder:

```sh
codex mcp add stellar-leak-check -- node "$PWD/mcp/server.mjs"
```

For an editor supporting local stdio servers, merge this entry into its configuration and replace the example path with the absolute path to the file.

```json
{
  "mcpServers": {
    "stellar-leak-check": {
      "command": "node",
      "args": ["/absolute/path/to/stellar-privacy-scanner/mcp/server.mjs"]
    }
  }
}
```

Reload the client. Ask it to use **demo_payment** with **withdrawal**. Expect three records, two flagged and zero findings on the reduced copy. No app or account is required for the demo.

## Tool reference

| Tool | Input | Response |
| --- | --- | --- |
| demo_payment | flow = withdrawal, onboarding or transfer | A comparison of synthetic records |
| check_events | data = string, format = json, jsonl or text, optional id | Counts and up to 25 findings. HAR requests use json. |
| compare_events | data = JSON event string, optional id | Counts, findings and reduction summary |

Examples: “Run the onboarding demo and explain why an encoded name is still identifiable.” “Use compare_events with this fictional JSON and tell me what fields would be dropped: `{"event":"invoice_paid","amount":42,"currency":"USDC"}`.”

Limit each call to 100 records and 100,000 characters. IDs are 12 lowercase hex digits from the fixture generator. There is no background monitoring or automatic code change. For checks enforced on each pull request, use the GitHub Action.

Version 0.5 returns a prioritized `nextSteps` list plus per-finding guidance. Try “Run demo_payment for withdrawal. Explain which data the payment still needs, what to remove from analytics and how to verify the change.” The comparison is simulated. Verify the actual fix with a fresh fictional export.
