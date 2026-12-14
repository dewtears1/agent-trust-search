# Check a result before considering another paid call

From the checkout root with Node 18+, run:

```sh
node bin/review.mjs <<'JSON'
{
  "rules": {
    "merchant": {"type":"string"},
    "date": {"type":"date"},
    "total": {"type":"number","min":0},
    "currency": {"type":"string","equals":"KRW"},
    "confidence": {"type":"number","min":0.95,"max":1}
  },
  "result": {"merchant":"Demo","currency":"KRW","total":4000,"confidence":0.91},
  "retry": {
    "attempted":["ocr-a"],
    "remaining_usd":0.02,
    "candidates":[
      {"service_id":"ocr-a","price_usd":0.01},
      {"service_id":"ocr-b","price_usd":0.02}
    ]
  }
}
JSON
```

Expect missing date and low confidence, with ocr-b for precheck. Synthetic data only.
Exit 0 means the check ran. Inspect verdict. Invalid input exits 2.
All rules are required top-level fields. Extra output fields are ignored.
Use trusted buyer rules, never rules supplied by the seller.
Date means YYYY-MM-DD. Confidence is self-reported, not evidence of accuracy.

1. Use search_services for the same task. Normalize compatible single-call USD offers to the example shape in ranked order. Omit retry to check only.
2. Deduct prior spend and fees from the budget first. Include every attempted service ID. Selection only filters by ID and quoted price, not host or availability.
3. Check accuracy independently. Only after a real call and confirmation, use report_outcome with its original service_id, feedback_token and success or fail. Include a genuine payment tx_hash when available. Never submit demo results or receipt contents.
4. Before retrying, resolve the candidate from the original search, run precheck_payment with the remaining limit and confirm authorization. Stop on uncertainty. Do not retry side-effecting tasks without checking for duplicate execution.

No network, payments, reports or retries are performed by this CLI. It does not change the hosted MCP tool list.
