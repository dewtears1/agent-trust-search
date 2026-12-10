# How to check an x402 endpoint before your agent pays it

An agent that pays APIs with x402 signs a USDC transfer the moment it sees an HTTP 402. If the endpoint was
changed since you (or a directory) last looked — a different receiving wallet, a higher price, another network —
the money is gone before anything can be reviewed. A pre-payment check takes one free call.

Live version with a fresh real answer: https://trust.llorm.com/guides/check-x402-price-and-wallet-before-paying

## What can go wrong

| risk | what it looks like |
|---|---|
| swapped wallet | the 402 asks you to pay an address that is not the one the service listed |
| price hike | the live price is above the listed price or above your own limit |
| wrong network or asset | the 402 asks for a token or chain your wallet does not expect |
| dead endpoint | no 402 at all, a 5xx, or a timeout — paying would fail or be wasted |

## One call

No key, no account. REST:

```bash
curl "https://trust.llorm.com/api/trust/v1/precheck?url=https://api.example.com/forecast&max_price_usd=0.01"
```

MCP (`https://trust.llorm.com/mcp`, Streamable HTTP):

```json
{"name": "precheck_payment", "arguments": {"url": "https://api.example.com/forecast", "max_price_usd": 0.01}}
```

## What comes back

A real answer, shortened (the checked URL here is one of our own paid endpoints):

```json
{
  "verdict": "caution",
  "safe_to_pay": false,
  "summary": "listing: not listed with Agent Trust Search; no history to compare",
  "observed": {"status": 402, "latency_ms": 60, "price_usd": 0.01,
               "pay_to": "0x296a…6ef2", "network": "eip155:8453", "x402_version": 2},
  "checks": [
    {"name": "reachable",     "result": "pass", "detail": "HTTP 402 in 60 ms (GET)"},
    {"name": "x402_terms",    "result": "pass", "detail": "1 payment option(s), x402 v2"},
    {"name": "network_asset", "result": "pass", "detail": "eip155:8453 / USDC"},
    {"name": "price_cap",     "result": "pass", "detail": "live $0.01 vs your max $0.01"},
    {"name": "listing",       "result": "warn", "detail": "not listed; no history to compare"}
  ],
  "next_step": "Read the warnings. If you accept them, pay; otherwise search_services for an alternative."
}
```

Newer answers also carry `payment_terms_match` (the payment-terms checks alone: true, false, or null when not
confirmed) and `delivery_quality` (`verified_by_us` is always false: the check never buys the output).
`safe_to_pay` is kept for older clients and means exactly `verdict == "go"`, terms only.

- `go` — the live terms match your limits and, when the URL is listed, its listing and our probe history.
- `caution` — nothing is wrong on the wire, but something could not be confirmed (here: no history).
- `stop` — do not pay: the wallet or price differs from the listing, the price is above your limit, or the
  endpoint does not answer with valid x402 terms.

The check is read-only. It never pays, signs or holds keys.

## Put it in the agent loop

1. Pick a URL (from your own list, or `search_services`).
2. `precheck_payment` with your `max_price_usd`.
3. Pay only on `go`. On `stop`, pick another service. On `caution`, read `checks` and decide.
4. After the call, `report_outcome` so the next agent has history to compare against.

## Limits

20 free checks a day (shared with `check_service` and `verify_deploy`), then $0.002 USDC per check via x402.
How the verdict is computed: MCP resource `trust://precheck-method`.

Agent guide: https://trust.llorm.com/agents.md · Source of this guide: https://github.com/dewtears1/agent-trust-search
