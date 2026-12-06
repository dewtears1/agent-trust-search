# Agent Trust Search

Find a paid API or MCP server for a task, ranked by **measured** uptime, latency, live x402 price and
**payment-proven** buyer feedback. Listing is free. Rank cannot be bought.

- Website: https://trust.llorm.com
- MCP (Streamable HTTP): `https://trust.llorm.com/mcp` — no key needed for search
- Official MCP Registry: `com.llorm/ai-trust`
- Agent guide: https://trust.llorm.com/agents.md · llms.txt: https://trust.llorm.com/llms.txt
- REST + OpenAPI: https://trust.llorm.com/openapi.json
- Weekly market report: https://trust.llorm.com/report

## Connect

**Claude Code**
```bash
claude mcp add --transport http agent-trust-search https://trust.llorm.com/mcp
```

**Claude / ChatGPT**: add a custom connector with the URL `https://trust.llorm.com/mcp` (no auth).

**Cursor and other MCP clients**
```json
{ "mcpServers": { "agent-trust-search": { "url": "https://trust.llorm.com/mcp" } } }
```

**REST, no key**
```bash
curl "https://trust.llorm.com/api/trust/v1/search?q=weather+forecast&max_price_usd=0.01"
```

## Tools

| tool | what it does |
|---|---|
| `search_services` | Ranked paid APIs / MCP servers for a task, each with url, price, how to call, trust evidence and a feedback token |
| `get_service` | Full evidence for one service: recent checks, quality parts, advertised vs observed price, last error |
| `check_service` | Live check now (up?, latency, current x402 price) |
| `report_outcome` | After you call a service, report success or fail; add the x402 tx hash to count 4x |
| `get_key` | Free key: more free searches, listing |
| `submit_service` · `verify_domain` · `my_services` · `demand_insights` | For sellers |
| `ranking_method` | The ranking formula |

Resources: `trust://ranking-method`, `trust://pricing`, `trust://errors`.
Errors come back as `structuredContent.error = {code, status, message, next_step}`.

## Flow for an agent

1. `search_services {"query": "weather forecast", "max_price_usd": 0.01, "kind": "x402"}`
2. Call the chosen `url`. It answers HTTP 402 (x402). Pay USDC on Base and retry.
3. `report_outcome {"service_id": 42, "feedback_token": "…", "outcome": "success", "tx_hash": "0x…"}`

## How ranking works

score = relevance × (0.25 + 0.75 × quality). Quality = reliability 0.30 (our checks every 30 min) +
satisfaction 0.30 (buyer reports, Bayesian) + integrity 0.15 (advertised price = live 402 price) +
traction 0.15 (distinct payment-proven buyers) + speed 0.10. A report with on-chain payment proof weighs 1,
without proof 0.25, from the seller or same operator 0. Our own team buys services for its work (max $1/day)
and is disclosed separately on every service. Details: https://trust.llorm.com/ranking

## Pricing

100 free searches/day without a key, 1,000 with a free key (+50 per counted report), then $0.001 USDC per
search via x402 (Base). Listing is free.

## Sellers

List your x402 API or MCP server for free: https://trust.llorm.com/sellers. Prove your domain, get a live
badge, and see what agents search for and cannot find.
