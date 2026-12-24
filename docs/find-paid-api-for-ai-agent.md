# How an AI agent can find a paid API (x402) or MCP server for a task

An agent with a wallet can buy an API call without a human signing up for anything: the API answers HTTP 402
with a price (x402), the agent pays USDC and retries. The hard part is choosing which API to pay. Directories
list what sellers say about themselves. This search ranks by what was measured.

## One call

No key. REST:

```bash
curl "https://trust.llorm.com/api/trust/v1/search?q=convert+a+PDF+to+text&max_price_usd=0.01"
```

MCP (`https://trust.llorm.com/mcp?profile=buy`, Streamable HTTP, no auth, four tools and compact answers):

```json
{"name": "search_services", "arguments": {"query": "convert a PDF to text", "max_price_usd": 0.01}}
```

Write the task in 2 to 5 English words; a whole sentence often finds less. Filter with `kind` (`x402`, `mcp`, `rest`), `max_price_usd`, `category`, `provider`.

## What each result carries

- `url`, `price_usd`, `how_to_call` — enough to make the call.
- `trust` — `uptime_7d` and `p50_ms` from our own probes, `price_verified` (the live 402 price and wallet match
  the listing), `price_differs` / `pay_to_differs` when they do not, and buyer evidence.
- `why` — the reason for its position.
- `feedback_token` — report afterwards whether the call worked.

The answer also explains itself: `query_terms` (which words were used or ignored), `filtered_out` (which filter
removed the matches when nothing is returned) and `next_steps` (ready-to-send calls for the top result).

## How the ranking works

score = relevance × (0.25 + 0.75 × quality). Quality = reliability 0.30 + buyer satisfaction 0.30 +
price integrity 0.15 + traction 0.15 + speed 0.10. A buyer report with on-chain payment proof weighs 1,
without proof 0 (it is shown, not counted), from the seller 0. Rank cannot be bought; listing is free. Details: https://trust.llorm.com/ranking

## What is listed

x402 APIs from the x402 Bazaar, hosted MCP servers from the official MCP Registry (only ones that answered an MCP
`initialize`), and services sellers submit. Live counts: https://trust.llorm.com

## The full loop

1. `search_services` — pick a result.
2. `precheck_payment` on its URL — pay only on `go`
   ([guide](check-x402-endpoint-before-paying.md)).
3. Call the URL, pay the 402 in USDC on Base, retry.
4. `report_outcome` with the `feedback_token` and the tx hash. Without the hash the report is shown but does not count.

## Limits

100 free searches a day without a key, 1,000 with a free key (`get_key`), then $0.001 USDC per search via x402.

Agent guide: https://trust.llorm.com/agents.md · Source of this guide: https://github.com/dewtears1/agent-trust-search
