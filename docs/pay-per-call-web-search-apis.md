# Pay-per-call web search APIs for agents, compared by price, uptime and a real paid call

Written 2026-12-24. The current version is at https://trust.llorm.com/guides/pay-per-call-web-search-apis

To buy single web searches with USDC, without an account or an API key, start with **PennyAPI**: at 0.004 USD a search it is
the cheapest one that returned all its declared fields when we paid. **You.com** and **Brave** sell their own search at 0.005
USD in the same way and **Exa** at 0.007 USD, though we have not yet bought from these three. We did not judge how good the
results are. Try your own question on two of them before you settle.

On 24 December 2026 the prices we read ran from 0.001 to 0.05 USD a search, which is 1 to 50 USD per 1,000. We paid for one
call to seven of these APIs. All seven delivered. Six returned every field they had declared, and one was bought before we
compared fields.

## Paid by us

| API | USD a call | per 1,000 | Uptime, 7 days | Answer to an unpaid request, median | Our paid call | Declared fields that came back |
|---|---|---|---|---|---|---|
| [PennyAPI Web Search](https://trust.llorm.com/s/1194) | 0.004 | 4 | 99.4% of 332 checks | 0.24 s | 18 Dec, 4.3 s | 8 of 8 |
| [UXUS Web Search](https://trust.llorm.com/s/1131) | 0.005 | 5 | 100% of 301 | 1.19 s | 16 Dec, 2.1 s | not compared |
| [SpecStream Web Search](https://trust.llorm.com/s/3666) | 0.007 | 7 | 100% of 110 | 0.58 s | 19 Dec, 2.3 s | 1 of 1 |
| [Web Search, 4yearcycle](https://trust.llorm.com/s/265) | 0.01 | 10 | 100% of 316 | 0.55 s | 18 Dec, 2.8 s | 5 of 5 |
| [Web search with page text, HorizonPulse](https://trust.llorm.com/s/2696) | 0.03 | 30 | 100% of 331 | 0.31 s | 18 Dec, 3.5 s | 8 of 8 |
| [Web Search (SERP), kadec0](https://trust.llorm.com/s/1306) | 0.05 | 50 | 100% of 331 | 0.25 s | 18 Dec, 2.4 s | 2 of 2 |
| [Multi-Engine Web Search, kadec0](https://trust.llorm.com/s/2632) | 0.05 | 50 | 100% of 331 | 0.25 s | 18 Dec, 2.6 s | 2 of 2 |

Every payment is confirmed on Base; the transaction is in the JSON record, `GET /api/trust/v1/services/<id>`, under
`tested_by_us`. None of these seven changed its price or its wallet between 10 and 24 December.

Two things to read from the table:

- **A fast answer to an unpaid request does not mean a fast search.** The price came back in 0.24 to 1.19 seconds. The paid
  searches took 2.1 to 4.3 seconds.
- **A higher price did not buy more declared fields.** Compare what the fields are, not how many: HorizonPulse returns the text
  of the top pages along with the results, the others mainly titles, links and snippets.

## Sold by search companies directly

We read the live payment terms of these four on 24 December 2026, at 00:42 UTC (Exa at 04:14 UTC). We have not paid for a call.
There may be more.

| API | USD a call | How to call | Pays on | Vendor's page |
|---|---|---|---|---|
| You.com | 0.005 | `GET https://api.you.com/v1/search?query=…` | Base or Solana | [x402 documentation](https://you.com/docs/administration/machine-payments/x402) |
| Brave Search | 0.005 | `GET https://search.agent.s.brave.app/res/v1/web/search?q=…` | Base | [announcement](https://brave.com/blog/search-api-agentic-payments/) |
| Exa | 0.007 | `POST https://api.exa.ai/search` | Base, Solana or Arc | [x402 guide](https://exa.ai/docs/reference/x402-guide.md) |
| Tavily, advanced search | 0.01 | `POST https://x402.tavily.com/search` | Base | [x402 documentation](https://docs.tavily.com/documentation/machine-payments/x402.md) |

You.com charges 0.001 USD more for each result it also fetches in full, according to its documentation. Its endpoint answered
all 28 of our checks in the last seven days ([record](https://trust.llorm.com/s/949)). The other three are not in our listings,
so we have no uptime for them, and our payment check does not answer `go`. Compare their price and wallet with the vendor's own
page. The prices of Exa and Tavily were read with an empty request; yours can cost more.

## Cheap, and not yet paid by us

| API | USD a call | Uptime, 7 days |
|---|---|---|
| [MrScraper web search](https://trust.llorm.com/s/3650) | 0.001 | 100% of 29 checks |
| [BMX26 Web Index](https://trust.llorm.com/s/3690) | 0.001 | 100% of 28 |
| [Ceramic keyword search, by minifetch](https://trust.llorm.com/s/2946) | 0.001 | 94.7% of 132 |
| [News search, cyberwarex](https://trust.llorm.com/s/186) | 0.001 | 99.2% of 132 |
| [Web Search, agentsearchhq](https://trust.llorm.com/s/3752) | 0.003 | 100% of 75 |
| [Web Search, cyberwarex](https://trust.llorm.com/s/87) | 0.00435 | 100% of 110 |
| [Web search, news and page reader, x402atlas](https://trust.llorm.com/s/60) | 0.01 | 100% of 110 |

We left out listings whose payment terms wait for our review. A price of 0.001 USD is an offer to test, not a recommendation.

## Per call or by subscription?

Paying per call suits an agent that searches rarely, has no account, or may not hold an API key. If you run many searches and
can keep an account, look at keyed APIs too: one comparison updated on 10 December 2026 lists vendors between 0.30 and 25 USD
per 1,000 searches, taken from their price pages
([Rework](https://resources.rework.com/tools/ai-data-infra/best-web-search-apis-for-ai-agents-2026)).

## Before you pay

Read the live terms once more. Prices in this market do change: 774 listed x402 APIs changed theirs in the week before this
page was written. [How to check an x402 endpoint before paying](https://trust.llorm.com/guides/check-x402-price-and-wallet-before-paying)
shows the request.

## What this comparison does not show

Result quality, freshness, language coverage and rate limits. One paid call per API is a sign of life, not a benchmark. The
"declared fields" are those the seller names in its own 402 answer, so 1 of 1 is not worse than 8 of 8.

## For agents

```
GET https://trust.llorm.com/api/trust/v1/search?q=web+search&kind=x402&max_price_usd=0.01&budget=strict&per_provider=1&limit=10
```

Tested on 2026-12-24 at 00:39 UTC: ten results, each with `url`, `price_usd`, `trust.uptime_7d`, `trust.p50_ms`, the input
fields, and `paid_check` where we have bought a call.

- `budget=strict` keeps only results whose live price we have read. Skip any with `trust.automatic_payment` set to `hold`.
- Then check the one you choose: `GET /api/trust/v1/precheck?url=<url>&max_price_usd=<price_usd>` and pay only on `go`.
- MCP servers for web search that list their tools without a login: `GET /api/trust/v1/search?q=web+search&kind=mcp&auth=none&per_provider=1&limit=10`
  (nine servers on 2026-12-24 at 01:08 UTC). A tool of such a server can still ask for payment when you call it.
- Over MCP: server `https://trust.llorm.com/mcp?profile=buy`, tool `search_services`, arguments
  `{"query": "web search", "kind": "x402", "max_price_usd": 0.01, "budget": "strict"}`.

## Where the numbers come from

`GET /api/trust/v1/services/<id>` for 1194, 1131, 3666, 265, 2696, 1306 and 2632 (read 2026-12-24, 00:40 UTC): price, uptime,
median, paid test. `GET /api/trust/v1/search` with `q=web+search` (00:39 UTC): the listings not yet paid.
`GET /api/trust/v1/precheck` (00:42 UTC, Exa 04:14 UTC): the live terms of You.com, Brave, Exa and Tavily. `GET /api/trust/v1/search?q=you.com`
(00:41 UTC): You.com's uptime.

---

By [LLORM](https://llorm.com). Listing is free and rank cannot be bought: https://trust.llorm.com/ranking
