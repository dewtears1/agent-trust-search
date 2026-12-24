"""An x402 client hook that checks the payment terms with Agent Trust Search before anything is signed.

    pip install x402
    from hook import agent_trust_check
    client.on_before_payment_creation(agent_trust_check(max_price_usd=0.05))

Fails closed: 'stop', 'caution', a timeout and an unreachable service all abort the payment. So do terms that differ
from the ones the service saw, because a seller can show two callers two prices.
Pass allow_caution=True to let 'caution' through.
"""
import asyncio
import json
import os
import urllib.parse
import urllib.request

from x402 import AbortResult

PRECHECK = os.environ.get("AGENT_TRUST_BASE", "https://trust.llorm.com") + "/api/trust/v1/precheck"


def _precheck(url: str, pay_to: str, max_price_usd: float, method: str, timeout: float) -> dict:
    query = urllib.parse.urlencode({"url": url, "expect_pay_to": pay_to, "max_price_usd": max_price_usd,
                                    "method": method})
    request = urllib.request.Request(f"{PRECHECK}?{query}", headers={"User-Agent": "agent-trust-x402-hook/1.0"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.load(response)


def _same(a: str, b: str) -> bool:
    return a.lower() == b.lower() if a.startswith("0x") else a == b      # Solana addresses are case-sensitive


def _seen_by_the_service(selected, answer: dict) -> bool:
    """True if the terms about to be signed are among the terms the service read from the same URL (USDC, 6 decimals)."""
    return any(option.get("scheme") == selected.scheme and option.get("network") == selected.network
               and _same(option.get("asset") or "", selected.asset) and _same(option.get("pay_to") or "", selected.pay_to)
               and option.get("price_usd") is not None
               and round(option["price_usd"] * 1_000_000) == int(selected.amount)
               for option in (answer.get("observed") or {}).get("payment_options") or [])


def agent_trust_check(max_price_usd: float, method: str = "GET", allow_caution: bool = False, timeout: float = 12.0):
    """Build a hook for x402Client.on_before_payment_creation. `method` is the method of the paid request."""

    async def before_payment(context):
        resource, selected = context.payment_required.resource, context.selected_requirements
        if resource is None:
            return AbortResult(reason="agent_trust: the 402 names no resource URL")
        if selected.scheme != "exact":      # elsewhere the signed sum can be more than the price of one call, e.g. a deposit
            return AbortResult(reason=f"agent_trust: scheme {selected.scheme} is not covered by this check")
        try:
            answer = await asyncio.to_thread(_precheck, resource.url, selected.pay_to, max_price_usd, method, timeout)
            verdict, seen = answer["verdict"], _seen_by_the_service(selected, answer)
        except Exception as error:
            return AbortResult(reason=f"agent_trust: check unavailable ({type(error).__name__})")
        if verdict != "go" and not (verdict == "caution" and allow_caution):
            return AbortResult(reason=f"agent_trust: {verdict}: {', '.join(answer.get('reasons', [])) or 'see summary'}")
        if not seen:
            return AbortResult(reason="agent_trust: these terms differ from the ones the service saw")
        return None     # your own spending limits still apply

    return before_payment
