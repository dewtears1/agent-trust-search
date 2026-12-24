# How to check an x402 endpoint before your agent pays

Written 2026-12-24. The current version is at https://trust.llorm.com/guides/check-x402-price-and-wallet-before-paying

Ask the endpoint for its price without paying, then compare four things before you sign: the amount with your limit, the
receiving wallet with the one you expect, the network and token with what your wallet uses, and all of them with what the
same endpoint answered earlier. If one differs, do not pay. The request below compares the live price with your limit and the
listing, compares the live wallet with the listing and the one we saw last, and says whether the payment is USDC on Base. It is
free for 20 checks a day, needs no key or account, and never pays. Add `expect_pay_to` for a wallet you already know.

```bash
curl "https://trust.llorm.com/api/trust/v1/precheck?url=https%3A%2F%2Fpennyregwatch.com%2Fv1%2Fsearch&max_price_usd=0.004"
```

We ran exactly this request on 2026-12-24 at 00:40 UTC. The answer, shortened (two of its nine checks are shown, all nine
passed):

```json
{
  "verdict": "go",
  "observed": {"price_usd": 0.004, "pay_to": "0x5deaebaf98034cc0d9abe3757a440b121c42ef0a",
               "network": "eip155:8453", "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"},
  "checks": [{"name": "price_cap", "result": "pass"}, {"name": "pay_to_vs_history", "result": "pass"}],
  "not_checked": ["whether a paid call returns a correct or useful result",
                  "what happens when a paid call fails (refund or not)",
                  "who operates the endpoint (domain ownership not verified)"]
}
```

A `go` means the terms match. It does not mean the answer you buy will be good. No check made before paying can show that.

## What the verdict tells you to do

| Verdict | What it means | What to do |
|---|---|---|
| `go` | Every comparison passed | Pay if the price is worth it to you. Start with one small call |
| `caution` | Something could not be confirmed, for example the address is not in our listings | Do not pay automatically. Read `checks`, confirm the wallet on the seller's own site |
| `stop` | A check failed: price above your limit or above the listing, another wallet than listed, expected or last seen, a 402 without readable terms, no answer, repeated outages | Do not pay. Look for another provider |

Two real `stop` answers from the same morning:

- **Price.** An endpoint listed at 0.001 USD asked for 0.01 USD. With `max_price_usd=0.001` the check answered `stop` and
  named both reasons: `price_above_max` and `price_above_listing` (2026-12-24, 00:41 UTC).
- **Wallet.** The search API above, checked with a different expected wallet in `expect_pay_to`, answered `stop` with
  `pay_to_not_expected` (2026-12-24, 00:41 UTC).

## How often something is wrong

These are our own checks. Each figure has its own base, because we can only compare what a listing states.

| What we compared | Result | Read on |
|---|---|---|
| Listed price against the live price | 140 of 2,992 listings differed (4.7%) | 2026-12-24 |
| Listed wallet against the live wallet | 126 of 2,990 listings differed (4.2%) | 2026-12-24 |
| Live price changed within seven days | 774 listings, of about 32,200 x402 listings | 17 to 24 Dec 2026 |
| Live wallet changed within seven days | 49 listings, same base | 17 to 24 Dec 2026 |
| We paid, and got an error or an empty answer | 3 of 148 confirmed payments (2.0%) | 13 to 19 Dec 2026 |
| We paid, and the answer was not shaped as the seller declared | 29 of the 70 answers we could compare (41%) | 13 to 19 Dec 2026 |

A difference is not proof of fraud. Prices are cut as well as raised, and some sellers use a new wallet for each request.
The first four rows come from our [weekly report](https://trust.llorm.com/report)
(`GET /api/trust/v1/report`, read 2026-12-24, 00:38 UTC), the last two from our
[paid tests](https://trust.llorm.com/paid-checks) (`GET /api/trust/v1/paid-checks?limit=300`, read 00:39 UTC). Those tests
are one call per API, made by us.

## Check it yourself, without us

1. Send the request you plan to pay for, with no payment. A working endpoint answers `402 Payment Required`.
2. Read the `PAYMENT-REQUIRED` response header. In x402 version 2 it holds the terms as base64-encoded JSON
   ([specification](https://github.com/x402-foundation/x402/blob/main/specs/transports-v2/http.md)). Older version 1
   endpoints put the terms in the response body.
3. In each entry of `accepts`, read `amount`, `payTo`, `network` and `asset`. USDC has six decimals, so an `amount` of
   `4000` is 0.004 USD.
4. Compare `payTo` with an address the seller publishes somewhere other than the 402 answer itself.
5. Do it again when you sign. If the second answer differs from the first, start over.

```bash
curl -sD - -o /dev/null "<the exact address you will pay>" | grep -i '^payment-required:'
```

Step 4 is the one you cannot automate from the answer alone, because a dishonest server writes its own `payTo`. See
[how to verify an x402 payTo address](https://trust.llorm.com/guides/verify-x402-payto-address).

## Rules worth giving an autonomous agent

- **Set the limit close to the expected price.** A general ceiling is not a price check. The Cloud Security Alliance
  describes a testnet case in which a client signed for ten times the listed price because the amount stayed under the
  library's one-dollar default ([research note, 26 October 2026](https://labs.cloudsecurityalliance.org/research/csa-research-note-x402-agent-payment-sdk-flaws-20261026-csa/)).
- **Compare amount, recipient, network and token in the moment of signing**, not only when you discover the service. The
  same note recommends a check of this kind before each signature.
- **Never retry a payment whose outcome is unknown.** First find out on chain whether it went through.
- **Treat a failed check as a no.** If the check itself times out or cannot be read, do not pay automatically.

Researchers have described five classes of attack on x402, among them replayed payments and listings built to steer agents
to a chosen server ([Li, Wang and Wang, May 2026](https://arxiv.org/html/2605.11781v1)). Comparing the terms helps against
wrong prices and wallets. It does not help against the others.

## Known limits of this check

- **Leave your own query parameters out of `url` when you want the comparison with the listing.** On 2026-12-24 an address
  ending in `?query=x402` answered `caution` with "not listed", while the same address without it answered `go`.
- An endpoint we do not list gets `caution` at best, because there is no history to compare. We list 32,214 x402 endpoints
  (2026-12-24). A missing listing says nothing bad about the seller.
- The network check vouches for USDC on Base only. Other networks and tokens are shown and marked.
- We do not check who owns a domain unless the seller has proved it. The answer says so in `not_checked`.

## For agents

Call this before every first payment to an address, and again when the 402 you are about to sign differs from `observed`.

```
GET https://trust.llorm.com/api/trust/v1/precheck?url=<address, percent-encoded>&max_price_usd=<your limit>&method=<GET or POST>
```

- Add `expect_pay_to=<wallet>` if you know which wallet should be paid.
- Pay only on `"verdict": "go"`. Read `observed.price_usd` and `observed.pay_to` and compare them with the 402 you sign.
- On `stop`: `GET https://trust.llorm.com/api/trust/v1/search?q=<task>&kind=x402&max_price_usd=<limit>` lists other providers.
- Over MCP: server `https://trust.llorm.com/mcp?profile=buy`, tool `precheck_payment`, arguments `{"url": "...", "max_price_usd": 0.004}`.
- After 20 free checks in 24 hours a check costs 0.002 USD. The answer's `quota` says how many are left.

---

By [LLORM](https://llorm.com). Listing is free and rank cannot be bought: https://trust.llorm.com/ranking
