# Choose one Agent Trust Search connection

Check your existing tools first. Reuse an installed connection when it already meets the task.
The [directory setup guide](https://trust.llorm.com/connect) lists the remote, no-login options.

| Need | Choose one connection | Boundaries |
|---|---|---|
| Look up recorded checks and compare services | For ChatGPT use `https://trust.llorm.com/mcp/directory/chatgpt`. For Claude use `https://trust.llorm.com/mcp/directory/claude`. For other clients use `https://trust.llorm.com/mcp/directory/connector`. | Five catalog tools. No sign-in, provider execution or transaction. |
| Check terms before a call | `https://trust.llorm.com/mcp?profile=buy` | Compact search, evidence, precheck and outcome reporting. Precheck contacts the endpoint. Reporting can write data. |
| Use the full developer service | `https://trust.llorm.com/mcp` | Includes live checks and write tools. Restrict client permissions to the task. |

Use Streamable HTTP for remote connections. A returned price does not grant spending authority.
Keep secrets, private addresses and original customer records out of every query.
Start by asking for up to three MCP servers for PDF text extraction, their IDs and measured uptime.
Use the results only for discovery. Check task fit and the number of observations before choosing.

## Install from reviewed source

Use a trusted checkout of [the public repository](https://github.com/dewtears1/agent-trust-search).
Inspect manifests and instructions first. Install only the client you use.

| Client | How to connect | How to verify |
|---|---|---|
| Codex | From the checkout root run `codex plugin marketplace add "$PWD"` then `codex plugin add agent-trust-search@llorm`. | `codex plugin list --marketplace llorm --json` should show installed and enabled. This is the full developer plugin. |
| Claude Code | `/plugin marketplace add dewtears1/agent-trust-search` then `/plugin install choose-reliable-services@llorm`. | Open the installed plugin and check the five directory names below. Use `agent-trust-search@llorm` instead only for the full connection. |
| Cursor | In MCP settings add one server under `mcpServers` using the JSON below. The full plugin manifest lives in `.cursor-plugin/`. | Confirm the URL and listed tools before enabling access. Do not overwrite other server entries. |
| Gemini CLI | `gemini extensions install https://github.com/dewtears1/agent-trust-search` | Inspect `gemini extensions list` and `/mcp`. The extension limits tools through `includeTools` in `gemini-extension.json`. |
| stdio | From the checkout use `node bin/agent-trust-search.mjs --url https://trust.llorm.com/mcp/directory/connector` as the server command. Use an absolute file path in a client. | For the directory, verify the five names. Never assume the full offline fallback list is a live handshake. |

```json
{"mcpServers":{"agent-trust-search":{"url":"https://trust.llorm.com/mcp/directory/connector"}}}
```

Expected directory names: `search_services`, `compare_services`, `get_service`, `get_service_status`, `find_alternatives`.
If you see live checks or write tools, stop and check the profile. Source installation and official store publication are separate.

## Local tests without a provider or registry

From the checkout root run `npm --offline test` with Node 24 and Python 3.9 or later.
The test suite packs the local npm bridge, installs the archive in a temporary folder and
checks the offline tool names. It tests the [Python](python/check_before_call.py) and
[TypeScript](typescript/check-before-call.ts) examples against a local simulated server.
Both examples use standard libraries. Run the [two-case comparison](python/review_decisions.md)
to measure archived decisions without sending the records anywhere.

The live examples in the [examples index](README.md) contact the service. For authorized
automated checks mark each REST call with `via=automation` or pass `{"via":"automation"}` in
the MCP parameters' `_meta`. Avoid sending unmarked test traffic.
