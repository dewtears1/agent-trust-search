# How to verify an x402 payTo address, and how often it changes

Written 2026-12-24. The current version is at https://trust.llorm.com/guides/verify-x402-payto-address

The `payTo` wallet in an x402 answer is whatever the server wrote there. Nothing in the answer proves that it belongs to the
company you want to pay. To verify it, compare it with three things that the server cannot change in the same moment: an
address the seller publishes elsewhere, the address in a directory listing, and the address the same endpoint gave in the
past. If they agree, the wallet is at least the usual one. If they differ, stop and ask why before you sign.

One request makes the comparison with a wallet you already trust:

```bash
curl "https://trust.llorm.com/api/trust/v1/precheck?url=https%3A%2F%2Fpennyregwatch.com%2Fv1%2Fsearch&max_price_usd=0.004&expect_pay_to=0x5deaebaf98034cc0d9abe3757a440b121c42ef0a"
```

On 2026-12-24 at 01:07 UTC this answered `"verdict": "go"`: the live wallet was the expected one, the listed one and the one
from our last check. With another wallet in `expect_pay_to`, the same request answered `"stop"` with the reason
`pay_to_not_expected` (00:41 UTC). It never pays, needs no key, and 20 checks a day are free.

## How often the wallet or the price changes

We read the live 402 answer of every listed x402 endpoint several times a day and record each change. In the seven days to
2026-12-24, 00:35 UTC:

| Change | Listings | Recorded changes |
|---|---|---|
| Price | 774 | 3,408 |
| Receiving wallet | 49 | 316 |
| Either | 813 | |

On that day 32,214 x402 endpoints were listed, so about one in 40 changed its price during the week, and about one in 660 its
wallet. The changes are uneven: one endpoint alone accounts for 28 of the 316 wallet changes.

Compared with what the listing says, 126 of 2,990 comparable wallets were different (4.2%), and 140 of 2,992 comparable
prices (4.7%). Most listings state no wallet or price of their own, so nothing can be compared there.

Day by day, this many listings changed price or wallet since the day before:

| 17 Dec | 18 Dec | 19 Dec | 20 Dec | 21 Dec | 22 Dec | 23 Dec | 24 Dec |
|---|---|---|---|---|---|---|---|
| 71 | 95 | 111 | 155 | 278 | 188 | 159 | 165 |

The number of listings also grew in that time, so this is a count and not a rate. The [daily issue](https://trust.llorm.com/news)
gives the count and names at most 20 of the listings, with old and new values (20 of the 165 on 24 December).

## A changed wallet is not proof of fraud

Three patterns look alike in the 402 answer and mean different things:

1. **A new wallet for every request.** One listed endpoint of a browser service showed 50 different `payTo` wallets in the
   last 50 changes we recorded, between 11 and 23 December 2026
   ([its record](https://trust.llorm.com/api/trust/v1/services/2307/changes)). That fits deposit addresses made for a single
   payment. A fixed allowlist of wallets would block such a seller every time, and so does our check: it answers `stop`, because
   the wallet is not the one we saw last.
2. **One planned change.** A seller moves to a new wallet and keeps it. The seller's own site or changelog should say so.
3. **A takeover.** The server, its DNS or a proxy in front of it was changed by somebody else. In the 402 answer this looks
   like pattern 2.

You cannot separate 2 from 3 by looking at the answer. You need a second source: the seller's documentation, a signed
statement, or a direct question to the seller.

## If the price changed after you checked

The price can change between your check and your signature, so read the amount again in the 402 answer you sign. With the
common `exact` scheme you sign for one fixed amount, and the seller cannot collect more with that signature. Between our
issues of 23 and 24 December 2026 four endpoints of one seller went to ten times their old price, for example from 0.25 to
2.50 USD ([issue of 24 December](https://trust.llorm.com/news/2026-12-24)). A client that trusted the price of the day before and
had a limit of five dollars would have paid it.

## A standard way is being written

A draft standard, [ERC-8478](https://eips.ethereum.org/EIPS/eip-8478) (created 30 October 2026, status Draft), ties `payTo` to
an agent's entry in an on-chain identity registry. The payee is either the registered wallet or one named in a signed
delegation, and the check ends in a fixed outcome instead of a score. Until sellers adopt something like it, a missing proof
is the normal case and says nothing about the seller.

## What to do, step by step

1. Ask for the terms without paying and note `payTo`, `network` and `asset`.
2. Look for the wallet on the seller's own pages. Use an address you typed or already knew, not a link from the 402 answer.
3. Compare with the directory listing and with earlier answers. For a listed service the full record is
   `GET https://trust.llorm.com/api/trust/v1/services/<id>/changes`.
4. If the wallet is new, ask twice a few minutes apart. Two different wallets in a row point to pattern 1.
5. Sign only for the wallet you compared. If the 402 answer at signing time holds another one, start again.
6. For amounts that would hurt, wait for an answer from the seller.

An allowlist helps with sellers that keep one wallet. For sellers with changing wallets, limit the amount and the domain
instead.

## What this cannot show

- That the owner of the wallet is honest, or that you will get what you pay for. In our own
  [paid tests](https://trust.llorm.com/guides/paid-x402-api-test-results) all 148 confirmed payments reached the wallet named in
  the 402 answer, and some of the answers were still not what the seller had declared.
- Changes between two checks. We aim to ask a listed endpoint every 30 minutes if a recent search showed it, otherwise every
  six hours. A wallet that changed and changed back in between is not in our record.
- Anything before 10 December 2026, when this record began.

## For agents

```
GET https://trust.llorm.com/api/trust/v1/precheck?url=<address, percent-encoded>&expect_pay_to=<wallet you trust>&max_price_usd=<limit>
```

- `checks` holds up to three wallet comparisons: `pay_to_expected`, `pay_to_vs_listing`, `pay_to_vs_history`. Pay automatically
  only when none of them is `fail` and `verdict` is `go`.
- History of one listing: `GET https://trust.llorm.com/api/trust/v1/services/<id>/changes`. Entries with `"field": "pay_to"` are
  the wallets, newest first, with the time we first saw each. Tested on listing 2307 on 2026-12-24 at 00:41 UTC.
- The changes of a day as JSON: `GET https://trust.llorm.com/news/latest.json`, the item whose `id` ends in `payment-terms`. Its
  `count` is the number of listings, its `services` name at most 20 of them. For a listing you use, read its own `/changes`.
- Over MCP: server `https://trust.llorm.com/mcp?profile=buy`, tool `precheck_payment`, argument `expect_pay_to`.

## Where the numbers come from

`GET /api/trust/v1/report` (read 2026-12-24, 00:38 UTC): changes in seven days, comparisons with the listing.
`GET /api/trust/v1/status` (00:38 UTC): number of listed x402 endpoints. `GET /news/index.json` (00:40 UTC): the daily counts.
`GET /api/trust/v1/services/2307/changes` (00:41 UTC): the endpoint with changing wallets.

---

By [LLORM](https://llorm.com). Listing is free and rank cannot be bought: https://trust.llorm.com/ranking
