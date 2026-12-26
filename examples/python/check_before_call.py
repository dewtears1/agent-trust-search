"""Find a service for a task, then check its payment terms before anything is paid.

Standard library only, Python 3.9+. No key, no wallet. Nothing here signs or sends a payment.

    python check_before_call.py "web search" 0.05
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE = os.environ.get("AGENT_TRUST_BASE", "https://trust.llorm.com") + "/api/trust/v1"


def get(path: str, **params) -> dict:
    query = urllib.parse.urlencode({k: v for k, v in params.items() if v is not None})
    request = urllib.request.Request(f"{BASE}{path}?{query}", headers={"User-Agent": "agent-trust-search-example/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def find(task: str, max_price_usd: float) -> list:
    """Paid x402 APIs for a task whose live price is within the budget, without the ones on payment hold."""
    results = get("/search", q=task, kind="x402", max_price_usd=max_price_usd, budget="strict", limit=5)["results"]
    return [r for r in results
            if not r["trust"].get("do_not_pay") and r["trust"].get("automatic_payment") != "hold"]


def may_pay(url: str, max_price_usd: float, expect_pay_to: str = "") -> tuple:
    """(True, answer) only for the verdict 'go'. Every failure of the check itself means: do not pay."""
    try:
        answer = get("/precheck", url=url, max_price_usd=max_price_usd, expect_pay_to=expect_pay_to or None)
    except (urllib.error.URLError, TimeoutError, ValueError) as error:
        return False, {"verdict": "unavailable", "summary": str(error)}
    if not isinstance(answer, dict) or answer.get("verdict") not in ("go", "caution", "stop"):
        return False, {"verdict": "unavailable", "summary": "Missing or invalid verdict."}
    return answer["verdict"] == "go", answer


if __name__ == "__main__":
    task = sys.argv[1] if len(sys.argv) > 1 else "web search"
    budget = float(sys.argv[2]) if len(sys.argv) > 2 else 0.05
    candidates = find(task, budget)
    if not candidates:
        sys.exit(f"No service within ${budget} for: {task}")
    for service in candidates[:2]:
        ok, answer = may_pay(service["url"], budget)
        print(f"{answer['verdict']:8} {service['name']}  {service['url']}")
        print(f"         {answer.get('summary', '')}")
        if ok:
            print("         The terms match. Whether to pay is still your decision.")
            break
        if answer["verdict"] == "caution":
            print("         Something could not be confirmed. Do not pay automatically: read the reasons or ask a person.")
        else:       # 'stop', or the check itself failed
            print("         Do not pay this one.")
