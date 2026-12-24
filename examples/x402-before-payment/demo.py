"""Shows the hook allowing and aborting a payment. No wallet, no key, no payment: the scheme below signs nothing.

    pip install x402
    python demo.py https://some-x402-api.example/route
"""
import asyncio
import base64
import json
import sys
import urllib.error
import urllib.request

from x402 import x402Client
from x402.schemas import PaymentAbortedError, PaymentRequired

from hook import agent_trust_check


class NoSigning:
    """Stands in for a real payment scheme and stops before a signature would be made."""
    scheme = "exact"

    def create_payment_payload(self, requirements, *args, **kwargs):
        return {"unsigned": True}


def read_402(url: str) -> PaymentRequired:
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "x402-demo/1.0"}), timeout=20) as r:
            sys.exit(f"{url} answered HTTP {r.status}, not 402")
    except urllib.error.HTTPError as error:
        if error.code != 402:
            sys.exit(f"{url} answered HTTP {error.code}, not 402")
        header = error.headers.get("PAYMENT-REQUIRED")
        return PaymentRequired.model_validate(json.loads(base64.b64decode(header) if header else error.read()))


async def main(url: str) -> None:
    required = read_402(url)
    for label, cap in (("cap $0.05", 0.05), ("cap $0.000001", 0.000001)):
        client = x402Client()
        client.register("eip155:*", NoSigning())
        # Demo only: the stand-in scheme declares no assets, and this demo signs nothing. A real client must keep its
        # spend controls on; the hook does not replace them.
        client.set_spend_controls(False)
        client.on_before_payment_creation(agent_trust_check(max_price_usd=cap))
        try:
            await client.create_payment_payload(required)
            print(f"{label}: the check passed; a real client would sign now")
        except PaymentAbortedError as error:
            print(f"{label}: {error}")


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1]))
