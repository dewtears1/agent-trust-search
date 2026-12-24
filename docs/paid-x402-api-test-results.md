# We paid 148 x402 APIs with our own wallet. This is what came back

Written 2026-12-24. The current version is at https://trust.llorm.com/guides/paid-x402-api-test-results

Between 13 and 19 December 2026 we tried to buy a call from 154 x402 APIs, with our own wallet and the inputs each seller
documents. 148 payments were confirmed on Base. 41 of those answers had every output field the seller had declared, 29 did
not, and 3 paid calls ended in an error or an empty answer. For the other 75 an answer came back that we could not compare.
The remaining six calls failed, and we found no payment for them.

The live list, with every API by name, is at [paid checks](https://trust.llorm.com/paid-checks). This page explains the result
and lists the 41 whose answer matched. The 29 that differed, by name:
`GET https://trust.llorm.com/api/trust/v1/paid-checks?level=paid_output_differs&limit=100&format=json`.

## The result

| What happened | APIs | What we can say |
|---|---|---|
| Paid, and the declared output fields came back | 41 | The answer had the promised shape. We did not check whether the values were right |
| Paid, and the answer differed from the declared output | 29 | Fields missing, empty or of another type, or a value that did not match a computed one |
| Paid, answered, nothing usable to compare with | 9 | No usable declaration, or an answer that was binary, partial or too large |
| Paid, answered, content not examined | 66 | All made from 13 to 16 December, before we began to check content |
| Paid, then an error or an empty answer | 3 | The money moved and nothing useful came back |
| Failed, and we found no payment | 6 | All six answered with HTTP 502 or 503 |

Prices ran from 0.001 to 0.05 USD a call. The median was 0.005 USD, and the 148 paid calls cost 1.44 USD in all.

## Which kinds of API kept to their description

These are the 70 answers that either matched or differed, grouped by us from the APIs' names and addresses:

| Task | Compared | Matched | Differed |
|---|---|---|---|
| Web search | 7 | 7 | 0 |
| Weather | 7 | 6 | 1 |
| PDF to text or Markdown, OCR | 6 | 5 | 1 |
| Translation | 3 | 2 | 1 |
| Web page to Markdown or text | 18 | 3 | 15 |
| Everything else | 29 | 18 | 11 |

The page-to-Markdown group stands out. It does not follow that these services are bad. A published example can be older than
the API, and we have not looked into each case. But an agent that builds its parser from the declared fields would have failed on 15 of 18. If you
buy page conversion, make one test call and read the real answer before you write the parser.

## When the server fails, is the money gone?

Usually not in our small sample. Seven calls ended with a server error (HTTP 502 or 503). In six of them no transfer from our
wallet was found on Base. In one the transfer went through. Two more paid calls went wrong in another way: one answered 401
after the payment, one answered 200 with nothing usable in it.

Seven cases are too few for a rate. The practical rule is the same either way: after a failure look on chain first, and do not
pay again until you know.

## How we did it

- **Choice.** We chose them from our own x402 listings, those that agents are most likely to see for common tasks first. All take
  USDC on Base, document their inputs and cost at most 0.05 USD a call. This is not a random sample of the market.
- **Payment.** Usually one call each. Where we paid again, the latest call counts (180 attempts in 30 days). A payment counts
  as confirmed when a USDC transfer of that amount from our wallet to the wallet named in the 402 answer is found on Base.
- **Content.** We compare the answer with the output fields, types and examples that the seller declares in its own 402 answer.
  Where a value can be computed, we compare the value. Nothing else about correctness is claimed.
- **Independence.** We buy with our own money, sellers do not pay to be included, and the results do not change a listing's score
  or place. One result has an effect: when a call that we had signed a payment for ends in an HTTP error, we mark the listing
  `do_not_pay` until a later call succeeds.

## What this cannot tell you

- One call says little about the next one. An API that matched on 18 December can fail today.
- The right shape is not the right answer. A search API can return ten well-formed, useless results and still count as matched.
- Larger paid studies exist. Teppi reports 3,618 paid calls to 422 x402 APIs between 31 August and 28 October 2026 and found
  69 wrong answers among the 2,695 it could check, 2.6% ([its report](https://dev.to/teppixyz/a-2xx-is-not-a-delivery-6l9)).
  Its question is harder than ours: whether the value was right, not whether the fields were there. Use both.

## The 41 APIs whose answer matched

Sorted by price. Names are shortened by us; the link opens our record with uptime and the latest checks. The price history and
the transaction are in its JSON form, `GET https://trust.llorm.com/api/trust/v1/services/<id>`.

A match in one test is not a clearance to pay without looking. When this page was written, some of these listings were on hold
in our search, mostly because the seller's own declaration of price, recipient and network was missing. The record behind each
link shows the present state: `trust.automatic_payment` is `hold`, with the reasons. Do not pay such a listing automatically.

| API | Endpoint | USD a call | Paid on |
|---|---|---|---|
| [Bank of Japan macro data](https://trust.llorm.com/s/950) | `x402-boj-macro-snapshot.vercel.app/api/boj/macro-snapshot` | 0.001 | 2026-12-18 |
| [Page contents for search (cyberwarex)](https://trust.llorm.com/s/472) | `search.cyberwarex.com/contents` | 0.002 | 2026-12-19 |
| [Weather forecast](https://trust.llorm.com/s/606) | `agent-data-tools.revmesh2074.workers.dev/weather` | 0.002 | 2026-12-18 |
| [Weather forecast by city](https://trust.llorm.com/s/2290) | `agent-data-tools.revmesh2074.workers.dev/weather/forecast` | 0.002 | 2026-12-18 |
| [PDF to Markdown (agentindex)](https://trust.llorm.com/s/47850) | `x402.agentindex.world/pdf` | 0.002 | 2026-12-18 |
| [PDF to Markdown (APEX)](https://trust.llorm.com/s/52242) | `apexfaucet.xyz/api/x402/pdf-to-markdown` | 0.002 | 2026-12-19 |
| [Translation, up to 5,000 characters](https://trust.llorm.com/s/63509) | `nojunk-speech.mick8511.workers.dev/translate` | 0.002 | 2026-12-18 |
| [Tech stack detection](https://trust.llorm.com/s/1624) | `shop.lordevo.com/api/quick/tech-stack` | 0.0021 | 2026-12-18 |
| [Malaysian ringgit rates](https://trust.llorm.com/s/2666) | `shop.lordevo.com/api/quick/myr-rates` | 0.0021 | 2026-12-18 |
| [PDF to Markdown (agent402.tools)](https://trust.llorm.com/s/47785) | `agent402.tools/api/pdf-to-markdown` | 0.003 | 2026-12-18 |
| [Web search (PennyAPI)](https://trust.llorm.com/s/1194) | `pennyregwatch.com/v1/search` | 0.004 | 2026-12-18 |
| [Weather (keyronne)](https://trust.llorm.com/s/842) | `keyronne.com/api/weather` | 0.005 | 2026-12-18 |
| [DeFi TVL by chain](https://trust.llorm.com/s/889) | `defillama.use.x402atlas.com/chain-tvl` | 0.005 | 2026-12-19 |
| [DeFi options data](https://trust.llorm.com/s/1014) | `defillama.use.x402atlas.com/options-chain` | 0.005 | 2026-12-19 |
| [OCR and document parsing](https://trust.llorm.com/s/2935) | `agent.pocket.network/v1/ocr-document-parsing` | 0.005 | 2026-12-19 |
| [Contract check on several chains](https://trust.llorm.com/s/10322) | `protocols.changefeed.dev/v1/contract-check` | 0.005 | 2026-12-19 |
| [Main article text of a page](https://trust.llorm.com/s/13782) | `x240.jvnclk88.workers.dev/scrape/article` | 0.005 | 2026-12-18 |
| [Weather, 48 hours](https://trust.llorm.com/s/54861) | `fetchdelta.com/api/weather` | 0.005 | 2026-12-18 |
| [Text diff (line, word, character)](https://trust.llorm.com/s/16475) | `x402-v2-mint-text-diff.vercel.app/v1/text-diff` | 0.006 | 2026-12-19 |
| [Web search (SpecStream)](https://trust.llorm.com/s/3666) | `api.specstream.ai/v1/web-search` | 0.007 | 2026-12-19 |
| [Satellite and geographic risk](https://trust.llorm.com/s/823) | `sat.ipintel.ai/satellite-observe` | 0.0085 | 2026-12-19 |
| [Crypto market brief](https://trust.llorm.com/s/30) | `www.blockchainiq.co/api/x402/v1/brief` | 0.01 | 2026-12-19 |
| [Weather (x402tap)](https://trust.llorm.com/s/44) | `x402tap.com/api/weather` | 0.01 | 2026-12-18 |
| [Weather and air quality](https://trust.llorm.com/s/99) | `api.kadec0.xyz/v1/weather` | 0.01 | 2026-12-18 |
| [Web search (4yearcycle)](https://trust.llorm.com/s/265) | `4yearcycle.com/x402/web-search` | 0.01 | 2026-12-18 |
| [Find an MCP server for a task](https://trust.llorm.com/s/15540) | `librarymcp.vercel.app/api/find` | 0.01 | 2026-12-19 |
| [Web page to Markdown, PNG or PDF](https://trust.llorm.com/s/15638) | `x402-paywall.huntercarver24.workers.dev/render` | 0.01 | 2026-12-18 |
| [Web page to Markdown](https://trust.llorm.com/s/15711) | `x402-shop.junanchan123.workers.dev/api/extract` | 0.01 | 2026-12-18 |
| [Translation, up to 5,000 characters](https://trust.llorm.com/s/50087) | `data.killbounce.app/translate` | 0.01 | 2026-12-19 |
| [Trading access report for agents](https://trust.llorm.com/s/63608) | `canmyagenttrade.com/api/v2/access/interactive-brokers` | 0.01 | 2026-12-18 |
| [GitHub repository and user data](https://trust.llorm.com/s/1625) | `api.kadec0.xyz/v1/github` | 0.02 | 2026-12-18 |
| [DeFi TVL and protocol data](https://trust.llorm.com/s/2249) | `api.kadec0.xyz/v1/defi-tvl` | 0.02 | 2026-12-18 |
| [Token verdict](https://trust.llorm.com/s/4195) | `console.ax1.vc/api/dashboard/q-verdict/resource` | 0.02 | 2026-12-19 |
| [Send an SMS](https://trust.llorm.com/s/4396) | `gateway.spraay.app/api/v1/notify/sms` | 0.02 | 2026-12-18 |
| [Market regime read for trading agents](https://trust.llorm.com/s/11496) | `superagent-550d0830.base44.app/functions/x402MarketIntel` | 0.02 | 2026-12-19 |
| [Web search with page text](https://trust.llorm.com/s/2696) | `horizonpulse.dev/api/search` | 0.03 | 2026-12-18 |
| [Audio transcription](https://trust.llorm.com/s/4243) | `x402.forgemesh.io/transcribe` | 0.03 | 2026-12-18 |
| [Summarize a PDF](https://trust.llorm.com/s/48406) | `agent402.tools/api/pdf-summarize` | 0.03 | 2026-12-19 |
| [Web search (SERP)](https://trust.llorm.com/s/1306) | `api.kadec0.xyz/v1/serp` | 0.05 | 2026-12-18 |
| [Web search, several engines](https://trust.llorm.com/s/2632) | `api.kadec0.xyz/v1/serp-multi` | 0.05 | 2026-12-18 |
| [GPU rental price history](https://trust.llorm.com/s/59027) | `fetchdelta.com/api/gpu-series` | 0.05 | 2026-12-18 |

## For agents

```
GET https://trust.llorm.com/api/trust/v1/paid-checks?level=paid_verified&limit=100&format=json
```

- `items[].id` is the listing. `GET https://trust.llorm.com/api/trust/v1/services/<id>` gives `tested_by_us`: time, price, HTTP
  status, response time, number of declared fields found, and the transaction on Base.
- Before you pay any of them, read its record and skip it while `trust.automatic_payment` is `hold`. Then check the live
  terms: `GET /api/trust/v1/precheck?url=<address>&max_price_usd=<price above>`.
- Over MCP: server `https://trust.llorm.com/mcp`, tool `list_paid_checks`.
- These are our own tests, not buyer reports, and no reason to skip your own first small call.

## Where the numbers come from

`GET /api/trust/v1/paid-checks?limit=300`, read on 2026-12-24 at 00:39 UTC. It counts each API once, by its latest paid call in
the last 30 days. The live page will show other numbers as tests are added or age out.

---

By [LLORM](https://llorm.com). Listing is free and rank cannot be bought: https://trust.llorm.com/ranking
