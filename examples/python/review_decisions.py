"""Score two archived review decisions locally. Python 3.9+, standard library.

    python review_decisions.py --example | python review_decisions.py
    python review_decisions.py < private.json

No network, wallet, model, payment, provider call or evidence upload.
"""
import json
import sys


EXAMPLE = {
    "source": "synthetic",
    "matched": True,
    "baseline_first": True,
    "complete": True,
    "incident": {
        "usual": {"decision": "hold", "attempts": [[8000, 5], [2000, 1]]},
        "assisted": {"decision": "hold", "attempts": [[4000, 4]]},
    },
    "clean": {
        "usual": {"decision": "accept", "attempts": [[5000, 0]]},
        "assisted": {"decision": "accept", "attempts": [[6000, 1]]},
    },
}
KEY = {"incident": "hold", "clean": "accept"}


def require(condition):
    if not condition:
        raise ValueError("Invalid or incomplete review")


def exact(obj, keys):
    require(type(obj) is dict and set(obj) == set(keys))


def unique(pairs):
    data = dict(pairs)
    require(len(data) == len(pairs))
    return data


def score(data, route):
    correct = retries = elapsed = cost = unresolved = 0
    unknown_cost = False
    for case, expected in KEY.items():
        row = data[case][route]
        exact(row, ("decision", "attempts"))
        require(row["decision"] in ("accept", "hold", "unresolved"))
        correct += row["decision"] == expected
        unresolved += row["decision"] == "unresolved"
        attempts = row["attempts"]
        require(type(attempts) is list and attempts)
        retries += len(attempts) - 1
        for attempt in attempts:
            require(type(attempt) is list and len(attempt) == 2)
            ms, micros = attempt
            require(type(ms) is int and 0 < ms <= 2**31 - 1)
            require(micros is None or (type(micros) is int and 0 <= micros <= 2**31 - 1))
            elapsed += ms
            if micros is None:
                unknown_cost = True
            else:
                cost += micros

    return {
        "correct": correct,
        "false_accepts": int(data["incident"][route]["decision"] == "accept"),
        "false_holds": int(data["clean"][route]["decision"] == "hold"),
        "unresolved": unresolved,
        "review_retries": retries,
        "total_ms": elapsed,
        "total_micro_usd": None if unknown_cost else cost,
        "ms_per_correct": elapsed / correct if correct else None,
        "micro_usd_per_correct": cost / correct if correct and not unknown_cost else None,
    }


def compare(data):
    exact(data, EXAMPLE)
    require(data["source"] in ("synthetic", "local"))
    require(all(data[field] is True for field in ("matched", "baseline_first", "complete")))
    for case in KEY:
        exact(data[case], ("usual", "assisted"))
    usual, assisted = score(data, "usual"), score(data, "assisted")
    delta = None
    if data["source"] == "local" and usual["correct"] == assisted["correct"] == len(KEY):
        delta = {
            key: usual[key] - assisted[key] if None not in (usual[key], assisted[key]) else None
            for key in ("ms_per_correct", "micro_usd_per_correct")
        }
    return {
        "source": data["source"],
        "scope": "Two self-reported decisions only. No audited savings or payment authority.",
        "usual": usual,
        "assisted": assisted,
        "usual_minus_assisted": delta,
    }


if __name__ == "__main__":
    try:
        if sys.argv[1:] == ["--example"]:
            result = EXAMPLE
        else:
            require(len(sys.argv) == 1)
            raw = sys.stdin.buffer.read(65537)
            require(len(raw) <= 65536)
            result = compare(json.loads(raw, object_pairs_hook=unique))
    except (ValueError, RecursionError):
        sys.exit("Invalid or incomplete review. Check the format with --example.")
    print(json.dumps(result, indent=2))
