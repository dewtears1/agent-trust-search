# Check the payment terms before an x402 client signs

The official x402 clients run a hook before they create a payment. This hook sends the resource URL, the recipient that
is about to be paid and your price cap to Agent Trust Search. It stops the payment unless the answer is `go` and the terms
your client is about to sign are the ones the service judged. For x402 v2.

**Python**

```bash
pip install x402
```

```python
from x402 import x402Client
from hook import agent_trust_check

client = x402Client()
client.on_before_payment_creation(agent_trust_check(max_price_usd=0.05))
```

**TypeScript**

```bash
npm install @x402/core
```

```ts
import { x402Client } from "@x402/core/client";
import { agentTrustCheck } from "./hook.ts";

const client = new x402Client();
client.onBeforePaymentCreation(agentTrustCheck({ maxPriceUsd: 0.05 }));
```

## What stops a payment

| situation | result |
|---|---|
| verdict `stop`: price above your cap or above the listing, another recipient than listed or than you were asked to pay, unreadable terms, repeated failed checks | aborted, with the reasons |
| verdict `caution`: something could not be confirmed, for example the URL is not listed | aborted, unless you pass `allow_caution=True` / `allowCaution: true` |
| the client is about to use another scheme than `exact` | aborted: elsewhere the signed sum can be more than the price of one call, for example a deposit for many calls |
| your client was shown another amount, recipient, network, asset or scheme than the service | aborted: a seller can show two callers two prices |
| your client chose another offer of the same 402 than the one the service judged | aborted: the service compares one offer with your cap and the listing, the first USDC offer on Base, and only lists the others |
| the check times out, fails, or its free allowance is used up | aborted (fail closed) |
| verdict `go` | the client goes on; its own spend controls still apply |

The check takes from a fraction of a second to several seconds, because the service asks the target live. For repeated
small calls to a service you already know, keep an allowlist and check it now and then instead of before every call.

The hook does not read or write x402 `extensions`. It sees no key and no signature. It does not test the quality of what
you buy.

What leaves your machine: the resource URL as the 402 names it, with its query string, the recipient, your cap and the
method. The service then requests that URL itself, without paying. Keep credentials and personal data out of the URL of a
paid request, or do not use the hook for such a request.

## Try it without a wallet

`demo.py` and `demo.ts` fetch a real 402 answer, run the hook twice (with a cap of $0.05 and with a cap that is too low)
and stop where a real client would sign.

```bash
python demo.py <x402 URL>
node demo.ts <x402 URL>
```
