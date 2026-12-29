# Stellar Leak Check for MCP clients

**[Install MCP in Cursor or VS Code](https://stellar-privacy-scanner.vercel.app/mcp)** · Open on desktop and confirm in the editor. Codex, Claude Desktop and manual configurations are available on the same page.

- **Full local tools** run via npx with Node 22.12+ or 24. The link downloads project commit `21d8a5b8f31258f2f0237d528f9b788020f2f577` from GitHub. The first launch needs network access for the package and its dependencies. Your AI provider may retain prompts. Use synthetic inputs only.
- **Hosted demo** uses the [Streamable HTTP endpoint](https://stellar-privacy-scanner.vercel.app/api/mcp) with POST. Only `demo_payment` is exposed. A scenario name selects a fixed example generated at build time. No real input data is needed. A browser GET to the endpoint returns 405 by design.
- After installation ask the assistant to run the withdrawal demo. Expect two flagged records and zero findings on the reduced copy. The website test checks the public endpoint independently of the editor.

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
