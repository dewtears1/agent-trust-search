# How to verify an MCP server after you deploy it

"It works on my machine" does not tell you whether an agent on the internet can use your server. Most broken
remote MCP servers fail in the same few places: the `initialize` handshake, `tools/list`, tool schemas a client
rejects, or an auth wall with no hint how to get through. One call checks all of them from outside.

## One call

No key, no account, read-only (it never calls your tools and never pays).

```bash
curl "https://trust.llorm.com/api/trust/v1/verify?url=https://your-server.example.com/mcp"
```

MCP (`https://trust.llorm.com/mcp`):

```json
{"name": "verify_deploy", "arguments": {"url": "https://your-server.example.com/mcp"}}
```

It also checks x402 endpoints and plain REST APIs (`kind=auto` detects which).

## What is checked

| check | passes when |
|---|---|
| `reachable`, `latency` | the URL answers, and how fast |
| `mcp_initialize` | the handshake returns a server name, version and protocol version |
| `mcp_tools_list` | `tools/list` returns at least one tool |
| `mcp_tool_schemas` | every tool has a valid name, a description and a JSON input schema |
| `mcp_error_handling` | an unknown method returns a JSON-RPC error, not a crash or HTML |
| `mcp_auth` | a 401/403 says how to authenticate (`WWW-Authenticate`, RFC 9728 metadata) |
| `mcp_transport` | Streamable HTTP; a legacy SSE-only endpoint is reported as a warning |
| `x402_terms`, `x402_network_asset` | (paid endpoints) the 402 carries usable payment terms |
| `llms_txt`, `robots_txt`, `agent_card` | agents can discover and read the site around the endpoint |

## What comes back

A real answer for our own server, shortened:

```json
{
  "verdict": "ready",
  "usable_by_agents": true,
  "passed": 9, "warnings": 0, "failed": 0,
  "observed": {"status": 200, "latency_ms": 57, "protocol_version": "2025-06-18", "tool_count": 14},
  "checks": [
    {"name": "mcp_initialize",     "result": "pass", "detail": "agent-trust-search 1.0.0, protocol 2025-06-18"},
    {"name": "mcp_tools_list",     "result": "pass", "detail": "14 tool(s)"},
    {"name": "mcp_tool_schemas",   "result": "pass", "detail": "names, descriptions and input schemas are valid"},
    {"name": "mcp_error_handling", "result": "pass", "detail": "unknown method -> JSON-RPC error -32601"}
  ],
  "fixes": []
}
```

- `ready` — an agent can connect and call tools.
- `ready_with_warnings` — usable, with something to improve (for example an OAuth-protected server that answers
  401 correctly, or a missing `llms.txt`).
- `broken` — an agent cannot use it; `fixes` lists what to change, one entry per failed check.

## Use it in CI

```bash
verdict=$(curl -s "https://trust.llorm.com/api/trust/v1/verify?url=$MCP_URL" | python3 -c 'import json,sys; print(json.load(sys.stdin)["verdict"])')
[ "$verdict" != "broken" ] || { echo "MCP server is broken for agents"; exit 1; }
```

## Limits

20 free checks a day (shared with `precheck_payment` and `check_service`), then $0.005 USDC per check via x402.
Results for the same URL are cached briefly. Method: MCP resource `trust://verify-method`.

When it says `ready`, listing the server so buying agents can find it is free: `submit_service`.

Agent guide: https://trust.llorm.com/agents.md · Source of this guide: https://github.com/dewtears1/agent-trust-search
